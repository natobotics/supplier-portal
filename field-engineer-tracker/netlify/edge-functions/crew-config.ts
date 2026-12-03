// Serves /crew/config.js. It tells the desk whether to run on live data (Supabase) or demo data.
// Live only on hosts listed in CREW_LIVE_HOSTS (for example "staging--ncons-field-engineers.netlify.app").
// Every other host, including the production site, gets demo mode until cutover is approved.
// Values come from Netlify environment variables: CREW_SUPABASE_URL, CREW_SUPABASE_ANON_KEY, CREW_LIVE_HOSTS.
// The anon key is public by design; row level security in the crew schema protects the data.
import type { Config, Context } from "@netlify/edge-functions";

export default async (req: Request, _ctx: Context) => {
  const host = new URL(req.url).host.toLowerCase();
  const hosts = (Netlify.env.get("CREW_LIVE_HOSTS") || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  const url = Netlify.env.get("CREW_SUPABASE_URL");
  const anon = Netlify.env.get("CREW_SUPABASE_ANON_KEY");
  const live = hosts.includes(host) && url && anon;
  const body = live ? `window.CREW_CONFIG=${JSON.stringify({ url, anon })};` : "window.CREW_CONFIG=null;";
  return new Response(body, {
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" },
  });
};

export const config: Config = { path: "/crew/config.js" };
