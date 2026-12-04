// Login gate for the whole tracker site: branded sign-in page + signed session cookie.
// Credentials come from Netlify environment variables, never from source:
//   TRACKER_USER / TRACKER_PASS  – the real ("admin") account: live data, real cluster file
//   DEMO_USER    / DEMO_PASS     – optional demo account: sample data only
// The admin account's engineer list is shared through /api/engineers (see ../edge-lib/tracker-store.ts).
// Usernames are email addresses (case-insensitive); passwords are secrets (production context).
// Sessions are HMAC-signed per account with a key derived from that account's credentials,
// so changing a password signs that account out. Without the admin pair the site fails closed (503).
// The signed-in role is stamped on the page as <html data-mode="admin|demo">, and the demo role
// is refused the real client cluster file.
import type { Config, Context } from "@netlify/edge-functions";
import { trackerApi } from "../edge-lib/tracker-store.ts";

const COOKIE = "fe_session";
const SESSION_DAYS = 7;
const PUBLIC_PATHS = new Set(["/ncons-logo.png", "/favicon.ico"]);
const ADMIN_ONLY_PATHS = new Set(["/clusters-de.json"]);

type Role = "admin" | "demo";
type Account = { role: Role; user: string; pass: string };

function accounts(): Account[] {
  const list: Account[] = [];
  const add = (role: Role, u?: string, p?: string) => { if (u && p) list.push({ role, user: u, pass: p }); };
  add("admin", Netlify.env.get("TRACKER_USER"), Netlify.env.get("TRACKER_PASS"));
  add("demo", Netlify.env.get("DEMO_USER"), Netlify.env.get("DEMO_PASS"));
  return list;
}

const enc = new TextEncoder();

function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const signingKey = (a: Account) => `fe-tracker|${a.role}|${a.user.toLowerCase()}|${a.pass}`;

async function makeSession(a: Account): Promise<string> {
  const exp = Date.now() + SESSION_DAYS * 86400_000;
  return `${a.role}.${exp}.${await hmacHex(signingKey(a), `session:${a.role}:${exp}`)}`;
}

// Returns the signed-in account, or null.
async function sessionAccount(token: string | undefined, list: Account[]): Promise<Account | null> {
  if (!token) return null;
  const [role, expStr, sig] = token.split(".");
  const exp = Number(expStr);
  const a = list.find((x) => x.role === role);
  if (!a || !exp || !sig || exp < Date.now()) return null;
  return safeEqual(sig, await hmacHex(signingKey(a), `session:${a.role}:${exp}`)) ? a : null;
}

function readCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function loginPage(opts: { error?: string; email?: string; notice?: string } = {}): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Sign in · NCONS Field Engineer Network</title>
<link rel="icon" href="/ncons-logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@500&display=swap" rel="stylesheet">
<style>
  :root { --ink:#060912; --navy:#1A2035; --grey:#5A6380; --mist:#CDD5F0; --soft:#F0F2FF; --blue:#5E68AA; --blue-d:#4C5596; --red:#C61A1C; --green:#059948; --yellow:#C7BC30; }
  * { box-sizing: border-box; }
  html, body { height: 100%; }
  body { margin: 0; font: 16px/1.6 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: var(--navy); background: var(--soft); }
  .bar { display: flex; height: 6px; } .bar i { flex: 1; } .bar i:nth-child(1){background:var(--blue)} .bar i:nth-child(2){background:var(--yellow)} .bar i:nth-child(3){background:var(--red)} .bar i:nth-child(4){background:var(--green)}
  .wrap { min-height: calc(100% - 6px); display: grid; grid-template-columns: 1.1fr 1fr; }
  .hero { background: radial-gradient(1200px 600px at -10% 110%, rgba(94,104,170,.35), transparent 60%), var(--ink); color: #fff; padding: 48px; display: flex; flex-direction: column; justify-content: space-between; gap: 48px; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand img { width: 48px; height: 48px; }
  .wordmark { font-weight: 700; letter-spacing: .08em; font-size: 20px; }
  .eyebrow { font: 500 12px/1 'Geist Mono', ui-monospace, monospace; letter-spacing: .18em; text-transform: uppercase; color: #B7BEDA; }
  .hero h1 { font-size: 48px; line-height: 1.1; letter-spacing: -.02em; font-weight: 600; margin: 16px 0 16px; max-width: 12ch; }
  .hero p { color: #C9CEE3; max-width: 44ch; margin: 0; }
  .points { list-style: none; padding: 0; margin: 32px 0 0; display: grid; gap: 12px; }
  .points li { display: flex; gap: 12px; align-items: baseline; color: #E2E5F2; }
  .points b { font: 500 12px/1 'Geist Mono', monospace; color: #8F98C9; min-width: 24px; }
  .tagline { font-size: 14px; color: #B7BEDA; } .tagline em { color: #fff; font-style: italic; }
  .panel { display: flex; align-items: center; justify-content: center; padding: 48px 24px; }
  .card { width: 100%; max-width: 400px; background: #fff; border: 1px solid var(--mist); border-radius: 12px; padding: 40px 32px; box-shadow: 0 24px 48px -24px rgba(26,32,53,.25); }
  .card h2 { font-size: 24px; font-weight: 600; letter-spacing: -.01em; margin: 8px 0 4px; }
  .card .sub { color: var(--grey); font-size: 14px; margin: 0 0 24px; }
  label { display: block; font-size: 13px; font-weight: 500; margin: 0 0 6px; }
  .field { margin-bottom: 16px; position: relative; }
  input { width: 100%; height: 44px; padding: 0 14px; font: inherit; font-size: 15px; color: var(--navy); background: #fff; border: 1px solid var(--mist); border-radius: 6px; outline: none; transition: border-color .15s, box-shadow .15s; }
  input:focus { border-color: var(--blue); box-shadow: 0 0 0 3px rgba(94,104,170,.18); }
  .toggle { position: absolute; right: 6px; bottom: 6px; height: 32px; padding: 0 10px; border: 0; background: none; color: var(--blue); font: 500 13px 'Geist', sans-serif; cursor: pointer; border-radius: 4px; }
  .toggle:hover { background: var(--soft); }
  button[type=submit] { width: 100%; height: 46px; margin-top: 8px; border: 0; border-radius: 6px; background: var(--blue); color: #fff; font: 600 15px 'Geist', sans-serif; cursor: pointer; transition: background .15s; }
  button[type=submit]:hover { background: var(--blue-d); }
  .alert { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 6px; font-size: 14px; margin-bottom: 16px; }
  .alert.err { background: #FDECEC; color: #8E1214; border: 1px solid #F5C2C3; }
  .alert.ok { background: #E6F5EC; color: #03652F; border: 1px solid #B5E0C6; }
  .alert strong { font-weight: 600; }
  .foot { margin-top: 24px; font-size: 13px; color: var(--grey); text-align: center; }
  @media (max-width: 860px) {
    .wrap { grid-template-columns: 1fr; }
    .hero { padding: 32px 24px; gap: 24px; }
    .hero h1 { font-size: 32px; }
    .points, .tagline { display: none; }
    .panel { padding: 32px 16px 48px; align-items: flex-start; }
    .card { padding: 32px 24px; }
  }
</style>
</head>
<body>
<div class="bar"><i></i><i></i><i></i><i></i></div>
<div class="wrap">
  <section class="hero">
    <div>
      <div class="brand"><img src="/ncons-logo.png" alt="NCONS logo"><span class="wordmark">NCONS</span></div>
    </div>
    <div>
      <div class="eyebrow">NCONS Managed Services</div>
      <h1>Field Engineer Network</h1>
      <p>Source, contact and onboard smart-hands engineers for on-site dispatch work.</p>
      <ul class="points">
        <li><b>01</b>Add engineers straight from a LinkedIn profile link</li>
        <li><b>02</b>Send a ready-made outreach note and track replies</li>
        <li><b>03</b>Work a 10-step onboarding checklist to dispatch-ready</li>
      </ul>
    </div>
    <div class="tagline">Build it. Support it. Scale it. <em>— Powered by intelligence.</em></div>
  </section>
  <main class="panel">
    <form class="card" method="post" action="/login" autocomplete="on">
      <div class="eyebrow" style="color:var(--grey)">Internal access</div>
      <h2>Sign in</h2>
      <p class="sub">Use your team login to open the tracker.</p>
      ${opts.error ? `<div class="alert err" role="alert"><strong>!</strong><span>${esc(opts.error)}</span></div>` : ""}
      ${opts.notice ? `<div class="alert ok" role="status"><strong>✓</strong><span>${esc(opts.notice)}</span></div>` : ""}
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" autocomplete="username" required value="${esc(opts.email ?? "")}" ${opts.email ? "" : "autofocus"}>
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required ${opts.email ? "autofocus" : ""}>
        <button type="button" class="toggle" aria-controls="password" onclick="const p=document.getElementById('password');const s=p.type==='password';p.type=s?'text':'password';this.textContent=s?'Hide':'Show'">Show</button>
      </div>
      <button type="submit">Sign in</button>
      <div class="foot">Trouble signing in? Contact the NCONS operations team.</div>
    </form>
  </main>
</div>
</body>
</html>`;
}

const html = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", ...extra } });

const cookieAttrs = "Path=/; HttpOnly; Secure; SameSite=Lax";

export default async (req: Request, context: Context) => {
  const list = accounts();
  if (!list.some((a) => a.role === "admin")) return new Response("Login is not configured for this site.", { status: 503 });

  const url = new URL(req.url);
  const path = url.pathname;

  if (path === "/logout") {
    return new Response(null, { status: 303, headers: { location: "/login?out=1", "set-cookie": `${COOKIE}=; ${cookieAttrs}; Max-Age=0` } });
  }

  if (path === "/login") {
    if (req.method === "POST") {
      const form = await req.formData().catch(() => null);
      const email = String(form?.get("email") ?? "").trim();
      const password = String(form?.get("password") ?? "");
      let match: Account | null = null;
      for (const a of list) {
        // Evaluate both comparisons for every account so timing doesn't reveal which part failed.
        const okUser = safeEqual(email.toLowerCase(), a.user.toLowerCase());
        const okPass = safeEqual(password, a.pass);
        if (okUser && okPass && !match) match = a;
      }
      if (match) {
        const token = await makeSession(match);
        return new Response(null, {
          status: 303,
          headers: { location: "/", "set-cookie": `${COOKIE}=${token}; ${cookieAttrs}; Max-Age=${SESSION_DAYS * 86400}`, "cache-control": "no-store" },
        });
      }
      await new Promise((r) => setTimeout(r, 600)); // slow down guessing
      return html(loginPage({ error: "That email and password don't match. Check both and try again.", email }), 401);
    }
    if (await sessionAccount(readCookie(req, COOKIE), list)) {
      return new Response(null, { status: 303, headers: { location: "/" } });
    }
    return html(loginPage(url.searchParams.has("out") ? { notice: "You've been signed out." } : {}));
  }

  if (PUBLIC_PATHS.has(path)) return context.next();

  // On live-data hosts (staging), NCONS Crew has its own sign-in (Supabase + row level security),
  // so /crew/ and the two fictional assets it loads skip this site login. Everything else, including
  // the client cluster data and the old tracker, stays behind it. Production is not in CREW_LIVE_HOSTS.
  const liveHosts = (Netlify.env.get("CREW_LIVE_HOSTS") || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  if (liveHosts.includes(url.host.toLowerCase()) &&
      (path === "/crew" || path.startsWith("/crew/") || path === "/clusters-demo.json" || path === "/ncons-logo.png")) {
    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.set("cache-control", "no-store");
    return out;
  }

  const who = await sessionAccount(readCookie(req, COOKIE), list);
  if (who) {
    // Shared engineer list (the tracker's database). Admin account only; the demo keeps sample data.
    if (path === "/api/engineers") {
      if (who.role !== "admin") {
        return new Response(JSON.stringify({ error: "Not available in the demo." }), {
          status: 403, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
        });
      }
      return trackerApi(req);
    }
    if (who.role !== "admin" && ADMIN_ONLY_PATHS.has(path)) {
      return new Response("Not available in the demo.", { status: 403, headers: { "cache-control": "no-store" } });
    }
    // The demo account opens the new NCONS Crew app; ?classic=1 keeps the old tracker reachable.
    // The admin account is never redirected and keeps the tracker at "/".
    if (who.role === "demo" && (path === "/" || path === "/index.html") && !url.searchParams.has("classic")) {
      return new Response(null, { status: 303, headers: { location: "/crew/", "cache-control": "no-store" } });
    }
    const upstream = await context.next();
    const type = upstream.headers.get("content-type") ?? "";
    if (type.includes("text/html")) {
      // Stamp the role on the page so the app knows whether to load live or demo data.
      const body = (await upstream.text()).replace(/<html([^>]*)>/i, `<html$1 data-mode="${who.role}">`);
      const res = new Response(body, upstream);
      res.headers.delete("content-length");
      res.headers.set("cache-control", "no-store");
      return res;
    }
    const res = new Response(upstream.body, upstream);
    res.headers.set("cache-control", "no-store");
    return res;
  }

  // API calls get a plain 401 so the page can send the user to sign in, instead of following a redirect.
  if (path.startsWith("/api/")) {
    return new Response(JSON.stringify({ error: "Sign in again." }), {
      status: 401, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }

  return new Response(null, { status: 303, headers: { location: "/login" } });
};

export const config: Config = { path: "/*" };
