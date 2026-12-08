/* ===========================================================================
 * ONE Express server, TWO endpoint groups.
 * ---------------------------------------------------------------------------
 *   /no-limit/*     -> accepts EVERY request. No gate. This is the DDoS demo.
 *   /rate-limit/*   -> the same idea, but guarded by a configurable
 *                      fixed-window rate limiter (requests / minute, per IP).
 *
 * The Next.js app (../web) proxies "/api/*" to this server, so the browser
 * calls e.g. /api/no-limit/request and it lands on /no-limit/request here.
 *
 * The whole security lesson is the rateLimit() function further down.
 * ===========================================================================
 */

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());          // allow the Next.js dev server (and curl) to call us
app.use(express.json());

/* ===========================================================================
 * GROUP A — NO RATE LIMITER  (the vulnerable server)
 * Every request is accepted and counted. Nothing is ever rejected, so a flood
 * of requests just makes the counter climb forever. That is the DDoS effect.
 * ===========================================================================
 */
const noLimit = { received: 0 };

app.post("/no-limit/request", (req, res) => {
  noLimit.received++;
  res.json({ ok: true, count: noLimit.received });
});

app.get("/no-limit/stats", (req, res) => {
  res.json({ count: noLimit.received });
});

app.post("/no-limit/reset", (req, res) => {
  noLimit.received = 0;
  res.json({ ok: true });
});

/* ===========================================================================
 * GROUP B — WITH A RATE LIMITER  (the protected server)
 * ===========================================================================
 */

// Live, editable configuration — the UI changes these at runtime.
const config = {
  enabled: true,     // is the limiter switched on?
  limitPerMin: 10,   // requests allowed per IP per 60-second window
};
const WINDOW_MS = 60_000; // "per minute"

let accepted = 0;
let blocked = 0;
const buckets = new Map(); // ip -> { count, windowStart }

/* ---------------------------------------------------------------------------
 * THE LESSON: fixed-window rate limiter.
 * Chop time into 60s windows. For each IP, count requests in the current
 * window. Allow up to limitPerMin; reject the rest with HTTP 429 until the
 * window rolls over and the count resets to zero.
 * ------------------------------------------------------------------------- */
function rateLimit(ip) {
  const now = Date.now();
  let bucket = buckets.get(ip);

  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    bucket = { count: 0, windowStart: now };
    buckets.set(ip, bucket);
  }

  bucket.count++;

  const allowed = bucket.count <= config.limitPerMin;
  const remaining = Math.max(0, config.limitPerMin - bucket.count);
  const resetMs = bucket.windowStart + WINDOW_MS - now;

  return { allowed, remaining, resetMs };
}

// Read + update the limiter config from the UI.
app.get("/rate-limit/config", (req, res) => res.json(config));

app.post("/rate-limit/config", (req, res) => {
  if (typeof req.body.enabled === "boolean") config.enabled = req.body.enabled;
  if (Number.isFinite(req.body.limitPerMin)) {
    config.limitPerMin = Math.max(1, Math.floor(req.body.limitPerMin));
  }
  buckets.clear(); // changing the rule starts everyone on a fresh window
  res.json(config);
});

app.post("/rate-limit/request", (req, res) => {
  // On localhost every real connection looks like the same IP (::1), so the
  // page sends a *simulated* client IP. That lets the demo show several "bots"
  // each hitting their own per-IP limit.
  const ip = (req.body && req.body.clientIp) || req.ip;

  // Limiter switched off -> behaves exactly like the vulnerable endpoint.
  if (!config.enabled) {
    accepted++;
    return res.json({ ok: true, accepted, blocked, limiterOff: true, remaining: null });
  }

  const result = rateLimit(ip);

  // Standard rate-limit headers — the same ones real APIs send.
  res.set("X-RateLimit-Limit", String(config.limitPerMin));
  res.set("X-RateLimit-Remaining", String(result.remaining));

  if (!result.allowed) {
    blocked++;
    const retryAfter = Math.ceil(result.resetMs / 1000);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      ok: false,
      message: "Too Many Requests",
      retryAfter,
      accepted,
      blocked,
    });
  }

  accepted++;
  res.json({ ok: true, accepted, blocked, remaining: result.remaining });
});

app.post("/rate-limit/reset", (req, res) => {
  accepted = 0;
  blocked = 0;
  buckets.clear();
  res.json({ ok: true });
});

/* ========================================================================= */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n  Rate-limit lab API  ->  http://localhost:${PORT}`);
  console.log(`    GROUP A  /no-limit/*     accepts ALL requests (DDoS demo)`);
  console.log(`    GROUP B  /rate-limit/*   ${config.limitPerMin} req/min per IP (configurable)\n`);
});
