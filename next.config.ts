import type { NextConfig } from "next";

const config: NextConfig = {
  // "/" has no page of its own: English is the default
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
};

export default config;
