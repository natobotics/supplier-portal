// Shared engineer list for the tracker: GET/POST /api/engineers.
// Called only from basic-auth.ts, after it has confirmed a signed-in admin session, so this file
// never sees an anonymous request. The list lives in Supabase (schema "tracker", not exposed by the
// Data API). The only way in is two database functions that check TRACKER_DB_KEY; that key stays in
// the Netlify environment and is never sent to the browser.
//   TRACKER_SUPABASE_URL  – https://<project>.supabase.co
//   TRACKER_SUPABASE_KEY  – the project's public (anon) API key
//   TRACKER_DB_KEY        – secret checked by the database functions
// See supabase/tracker-schema.sql.

const MAX_BODY = 2_000_000; // bytes
const MAX_ROWS = 2000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

type Store = { url: string; key: string; secret: string };

function store(): Store | null {
  const url = Netlify.env.get("TRACKER_SUPABASE_URL");
  const key = Netlify.env.get("TRACKER_SUPABASE_KEY");
  const secret = Netlify.env.get("TRACKER_DB_KEY");
  return url && key && secret ? { url: url.replace(/\/+$/, ""), key, secret } : null;
}

async function rpc(s: Store, fn: string, args: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${s.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: s.key, authorization: `Bearer ${s.key}`, "content-type": "application/json" },
    body: JSON.stringify({ p_key: s.secret, ...args }),
  });
  if (!res.ok) {
    console.error(`tracker-store: ${fn} failed with ${res.status}`);
    throw new Error(`database ${res.status}`);
  }
  return res.json();
}

export async function trackerApi(req: Request): Promise<Response> {
  const s = store();
  if (!s) return json({ error: "Shared storage is not configured for this site." }, 503);

  try {
    if (req.method === "GET") {
      return json({ engineers: await rpc(s, "tracker_engineers_list", {}) });
    }

    if (req.method === "POST") {
      // Same-site JSON only: a form on another site can neither set this content type nor this origin.
      const origin = req.headers.get("origin");
      if (origin && new URL(origin).host !== new URL(req.url).host) return json({ error: "Wrong origin." }, 403);
      if (!(req.headers.get("content-type") ?? "").includes("application/json")) return json({ error: "Send JSON." }, 415);

      const text = await req.text();
      if (text.length > MAX_BODY) return json({ error: "Too much data in one save." }, 413);
      let body: { upsert?: unknown; remove?: unknown };
      try { body = JSON.parse(text); } catch { return json({ error: "That is not valid JSON." }, 400); }

      const upsert = Array.isArray(body.upsert) ? body.upsert : [];
      const remove = Array.isArray(body.remove) ? body.remove : [];
      if (upsert.length > MAX_ROWS || remove.length > MAX_ROWS) return json({ error: "Too many records in one save." }, 413);
      const okRow = (r: unknown) => !!r && typeof r === "object" && !Array.isArray(r) &&
        typeof (r as { id?: unknown }).id === "string" && (r as { id: string }).id.length > 0 && (r as { id: string }).id.length <= 80;
      if (!upsert.every(okRow) || !remove.every((x) => typeof x === "string" && x.length <= 80)) {
        return json({ error: "Each record needs a text id." }, 400);
      }

      return json({ engineers: await rpc(s, "tracker_engineers_apply", { p_upsert: upsert, p_remove: remove }) });
    }

    return json({ error: "Use GET or POST." }, 405);
  } catch {
    return json({ error: "The shared list could not be reached. Try again shortly." }, 502);
  }
}
