import type { NextConfig } from "next";

const config: NextConfig = {
  // "/" has no page of its own: English is the default
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
  // dev only: the Python functions run from scripts/dev_api.py (vercel dev cannot run them on Windows)
  async rewrites() {
    return process.env.NODE_ENV === "development" ? [{ source: "/api/:path*", destination: "http://127.0.0.1:3001/api/:path*" }] : [];
  },
};

export default config;
