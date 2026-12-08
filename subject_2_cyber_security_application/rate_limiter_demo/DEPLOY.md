# Deploying to Cloudflare

This demo deploys as **one** Cloudflare Worker:

- The Next.js frontend is built to static files (`web/out`) and served as static assets.
- The Express API was ported into the Worker. All `/api/*` calls go to a single
  **Durable Object** (`RateLimiterState`) that holds the counters and per-IP
  rate-limit buckets — one consistent, single-threaded state, just like the
  original single Express process. This is what makes the bot-flood and the
  limiter behave correctly on Cloudflare's distributed edge.

Relevant files: `wrangler.toml` (config + Durable Object binding/migration) and
`worker/index.js` (the Worker + the Durable Object class).

## One-time setup

```bash
cd rate-limiter-demo
npm install            # installs wrangler (already done if you ran it)
npx wrangler login     # opens a browser to authorize your Cloudflare account
```

> `wrangler login` is interactive. In this Claude Code session you can run it by
> typing:  `! npx wrangler login`

## Deploy

```bash
npm run cf:deploy      # builds the static site, then `wrangler deploy`
```

First deploy creates the Worker and prints its URL, e.g.
`https://rate-limiter-demo.<your-subdomain>.workers.dev`.
Re-run the same command to ship updates.

The Durable Object migration in `wrangler.toml` (`new_sqlite_classes`) runs
automatically on first deploy and works on the **Workers Free** plan.

## Local preview (full stack, like production)

```bash
npm run cf:dev         # builds, then runs the Worker + Durable Object + static
                       # assets locally at http://localhost:8787
```

## Local development (fast iteration, original workflow)

```bash
npm run dev            # Express API on :4000 + Next dev server on :3000
```

In dev, the Next dev server proxies `/api/*` to the local Express server (see
`web/next.config.js`). In production that proxy doesn't exist — the Worker owns
`/api/*` instead. The browser code is identical (`/api/...`) in both cases.

## Custom domain (optional)

After the first deploy, add a route/custom domain in the Cloudflare dashboard
under **Workers & Pages → rate-limiter-demo → Settings → Domains & Routes**.
