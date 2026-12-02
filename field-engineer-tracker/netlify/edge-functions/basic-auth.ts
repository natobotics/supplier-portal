// Password-protects the whole tracker site with HTTP Basic Auth.
// Credentials come from Netlify environment variables, never from source:
//   TRACKER_USER  – login username (e.g. an email address)
//   TRACKER_PASS  – login password (set as a secret)
// If either is missing the site fails closed (503) rather than serving unprotected.
import type { Config, Context } from "@netlify/edge-functions";

const REALM = "Field Engineer Tracker";

function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export default async (req: Request, context: Context) => {
  const user = Netlify.env.get("TRACKER_USER");
  const pass = Netlify.env.get("TRACKER_PASS");
  if (!user || !pass) {
    return new Response("Login is not configured for this site.", { status: 503 });
  }

  const header = req.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const sep = decoded.indexOf(":");
      if (sep > -1) {
        const u = decoded.slice(0, sep);
        const p = decoded.slice(sep + 1);
        // Evaluate both comparisons so timing doesn't reveal which one failed.
        const okUser = safeEqual(u.toLowerCase(), user.toLowerCase());
        const okPass = safeEqual(p, pass);
        if (okUser && okPass) return context.next();
      }
    } catch {
      // malformed header – fall through to 401
    }
  }

  return new Response("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${REALM}", charset="UTF-8"`,
      "Cache-Control": "no-store",
    },
  });
};

export const config: Config = { path: "/*" };
