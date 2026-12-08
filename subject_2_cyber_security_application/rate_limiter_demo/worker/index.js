/* ===========================================================================
 * ONE Cloudflare Worker for the whole rate-limiter demo.
 * ---------------------------------------------------------------------------
 * Routing is set in ../wrangler.toml:
 *   run_worker_first = ["/api/*"]   -> this Worker handles every /api/* call.
 *   everything else                 -> served from the static Next.js export
 *                                      in ../web/out (no Worker code runs).
 *
 * Every /api/* request is forwarded to ONE Durable Object instance
 * (idFromName("global")). Cloudflare's edge runs many isolates that do NOT
 * share memory, so plain module-level counters would jump around under the
 * bot-flood. A single Durable Object gives us one consistent, single-threaded
 * place to hold state -- exactly like the original single Express process.
 *
 * The Express server this replaces lived in ../server/index.js; the endpoint
 * behaviour below is a faithful port of it.
 * ===========================================================================
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      // One global instance holds all demo state.
      const id = env.RATE_LIMITER.idFromName("global");
      const stub = env.RATE_LIMITER.get(id);

      // Strip the "/api" prefix so the Durable Object sees the same paths the
      // Express server used (/no-limit/request, /rate-limit/config, ...).
      url.pathname = url.pathname.replace(/^\/api/, "");
      return stub.fetch(new Request(url, request));
    }

    // A non-API request that didn't match a static asset falls through to
    // here; let the assets handler return the proper 404 page.
    return env.ASSETS.fetch(request);
  },
};

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

/* ===========================================================================
 * The single source of truth for the demo's state.
 *
 * A Durable Object can be evicted after a period of inactivity; when it is
 * next used the constructor runs again from scratch. So the *durable* bits --
 * the user's chosen limiter config and the running counters -- are persisted
 * to storage and rehydrated on startup. That way a pause mid-demo never
 * silently resets the limit back to the default. The per-IP buckets are
 * deliberately left in memory: they are 60-second windows, inherently
 * ephemeral, and the object stays alive while a flood is actively hitting it.
 * ===========================================================================
 */
export class RateLimiterState {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;

    // ---- defaults (used until persisted state, if any, loads below) ----
    // GROUP A: NO rate limiter (the vulnerable / DDoS demo).
    this.noLimit = { received: 0 };
    // GROUP B: configurable fixed-window limiter.
    this.config = { enabled: true, limitPerMin: 10 };
    this.WINDOW_MS = 60_000; // "per minute"
    this.accepted = 0;
    this.blocked = 0;
    this.buckets = new Map(); // ip -> { count, windowStart }  (ephemeral by design)

    // Rehydrate durable state. blockConcurrencyWhile defers any incoming
    // request until this load finishes, so handlers never see stale defaults.
    this.ctx.blockConcurrencyWhile(async () => {
      const saved = await this.ctx.storage.get([
        "noLimitReceived",
        "config",
        "accepted",
        "blocked",
      ]);
      if (saved.get("noLimitReceived") !== undefined) this.noLimit.received = saved.get("noLimitReceived");
      if (saved.get("config") !== undefined) this.config = saved.get("config");
      if (saved.get("accepted") !== undefined) this.accepted = saved.get("accepted");
      if (saved.get("blocked") !== undefined) this.blocked = saved.get("blocked");
    });
  }

  /* THE LESSON: fixed-window rate limiter. Chop time into 60s windows. For each
   * IP, count requests in the current window. Allow up to limitPerMin; reject
   * the rest until the window rolls over and the count resets to zero. */
  rateLimit(ip) {
    const now = Date.now();
    let bucket = this.buckets.get(ip);

    if (!bucket || now - bucket.windowStart >= this.WINDOW_MS) {
      bucket = { count: 0, windowStart: now };
      this.buckets.set(ip, bucket);
    }

    bucket.count++;

    const allowed = bucket.count <= this.config.limitPerMin;
    const remaining = Math.max(0, this.config.limitPerMin - bucket.count);
    const resetMs = bucket.windowStart + this.WINDOW_MS - now;

    return { allowed, remaining, resetMs };
  }

  async fetch(request) {
    const { pathname } = new URL(request.url);
    const method = request.method;
    const store = this.ctx.storage;

    const json = (data, status = 200, extraHeaders = {}) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { "content-type": "application/json", ...extraHeaders },
      });

    /* ---- GROUP A: accepts EVERY request, nothing is ever rejected ---- */
    if (pathname === "/no-limit/request" && method === "POST") {
      this.noLimit.received++;
      await store.put("noLimitReceived", this.noLimit.received);
      return json({ ok: true, count: this.noLimit.received });
    }
    if (pathname === "/no-limit/stats" && method === "GET") {
      return json({ count: this.noLimit.received });
    }
    if (pathname === "/no-limit/reset" && method === "POST") {
      this.noLimit.received = 0;
      await store.put("noLimitReceived", 0);
      return json({ ok: true });
    }

    /* ---- GROUP B: the protected server ---- */
    if (pathname === "/rate-limit/config" && method === "GET") {
      return json(this.config);
    }
    if (pathname === "/rate-limit/config" && method === "POST") {
      const body = await readJson(request);
      if (typeof body.enabled === "boolean") this.config.enabled = body.enabled;
      if (Number.isFinite(body.limitPerMin)) {
        this.config.limitPerMin = Math.max(1, Math.floor(body.limitPerMin));
      }
      this.buckets.clear(); // changing the rule starts everyone on a fresh window
      await store.put("config", this.config);
      return json(this.config);
    }
    if (pathname === "/rate-limit/request" && method === "POST") {
      const body = await readJson(request);
      // The page sends a *simulated* client IP so the demo can show several
      // "bots" each hitting their own per-IP limit. Fall back to the real edge IP.
      const ip = body.clientIp || request.headers.get("CF-Connecting-IP") || "0.0.0.0";

      // Limiter switched off -> behaves exactly like the vulnerable endpoint.
      if (!this.config.enabled) {
        this.accepted++;
        await store.put("accepted", this.accepted);
        return json({
          ok: true,
          accepted: this.accepted,
          blocked: this.blocked,
          limiterOff: true,
          remaining: null,
        });
      }

      const result = this.rateLimit(ip);

      // Standard rate-limit headers — the same ones real APIs send.
      const headers = {
        "X-RateLimit-Limit": String(this.config.limitPerMin),
        "X-RateLimit-Remaining": String(result.remaining),
      };

      if (!result.allowed) {
        this.blocked++;
        await store.put("blocked", this.blocked);
        const retryAfter = Math.ceil(result.resetMs / 1000);
        headers["Retry-After"] = String(retryAfter);
        return json(
          {
            ok: false,
            message: "Too Many Requests",
            retryAfter,
            accepted: this.accepted,
            blocked: this.blocked,
          },
          429,
          headers
        );
      }

      this.accepted++;
      await store.put("accepted", this.accepted);
      return json(
        { ok: true, accepted: this.accepted, blocked: this.blocked, remaining: result.remaining },
        200,
        headers
      );
    }
    if (pathname === "/rate-limit/reset" && method === "POST") {
      this.accepted = 0;
      this.blocked = 0;
      this.buckets.clear();
      await store.put({ accepted: 0, blocked: 0 });
      return json({ ok: true });
    }

    return json({ error: "Not found" }, 404);
  }
}
