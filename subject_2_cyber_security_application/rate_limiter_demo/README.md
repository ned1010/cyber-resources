# Rate Limiting & DDoS — Animated Awareness Demo

Two pages, one story:

1. **`/`** (landing) — a server with **no rate limiter**. The client (left)
   floods the server (right); the server accepts *every* request and the counter
   climbs without limit. This is the DDoS effect, and it's the first thing
   visitors see. A **Try the limiter →** button leads to page 2.
2. **`/with-rate-limit`** — the same flood, but the server runs a **configurable
   fixed-window rate limiter**. Set requests-per-minute per IP, toggle it on/off,
   and watch excess requests come back as **429 Too Many Requests**.

Built with **Next.js** (frontend, port 3000) + **one Express server** (API, port
4000). The EQC header/footer match the other demos in `resources/`.

## Architecture

```
rate-limiter-demo/
├── server/        ONE Express API — two endpoint groups
│   └── index.js     /no-limit/*   accepts all (DDoS demo)
│                    /rate-limit/* configurable limiter (the lesson)
└── web/           Next.js app
    └── app/
        ├── page.js                     landing = DDoS demo (no limiter)
        └── with-rate-limit/page.js     rate-limiter demo
```

The Next.js app proxies `/api/*` to the Express server (see `web/next.config.js`),
so the browser stays same-origin and the API path is readable in the Network tab.

## Run it

```bash
cd resources/rate-limiter-demo
npm run install:all   # installs root, server, and web deps
npm run dev           # starts Express (:4000) and Next.js (:3000) together
```

Then open <http://localhost:3000>.

(You can also run the two halves separately: `npm --prefix server start` and
`npm --prefix web run dev`.)

## API (Express, port 4000)

| Method | Path                     | What it does                                  |
| ------ | ------------------------ | --------------------------------------------- |
| POST   | `/no-limit/request`      | Accepts everything; returns running `count`   |
| POST   | `/no-limit/reset`        | Reset the counter                             |
| POST   | `/rate-limit/request`    | `200` or `429` depending on the per-IP limit  |
| GET    | `/rate-limit/config`     | Read `{ enabled, limitPerMin }`               |
| POST   | `/rate-limit/config`     | Update `{ enabled, limitPerMin }` live        |
| POST   | `/rate-limit/reset`      | Reset counters + per-IP windows               |

> On localhost every real connection looks like the same IP, so the page sends a
> *simulated* `clientIp` in the request body — that's how the demo can show
> per-IP limiting.

## Status

Scaffold complete and runnable end-to-end (EQC shell + both pages + real API).
**Next phase:** the packet animation along the client→server path — glowing
requests travelling the wire, the unprotected server heating up under load, and
a shield that bounces 429s on the protected page.
