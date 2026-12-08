const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => {
  /** @type {import('next').NextConfig} */
  const nextConfig = {
    // Build to a folder of plain static files (web/out). Cloudflare serves these
    // directly; the /api/* calls are handled by the Worker (see ../worker/index.js).
    output: "export",
    images: { unoptimized: true }, // no Image Optimization server in a static export
  };

  // Dev only: the browser calls "/api/*" on the Next dev server (port 3000);
  // Next proxies those to the local Express API (port 4000) so `npm run dev`
  // still works. Rewrites don't apply to a static export, so we only define them
  // for `next dev` — in production the Worker owns /api/* (see ../wrangler.toml).
  //   /api/no-limit/request   ->  http://localhost:4000/no-limit/request
  //   /api/rate-limit/request ->  http://localhost:4000/rate-limit/request
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    nextConfig.rewrites = async () => {
      const API = process.env.API_ORIGIN || "http://localhost:4000";
      return [{ source: "/api/:path*", destination: `${API}/:path*` }];
    };
  }

  return nextConfig;
};
