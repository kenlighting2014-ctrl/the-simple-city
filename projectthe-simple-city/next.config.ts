import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole game is one self-contained file: public/simple-city.html.
  // Serve it at the root so the site opens straight into the loading screen.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/simple-city.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
