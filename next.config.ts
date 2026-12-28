import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep screens you've just seen for a minute, so going back to one is
    // instant. Saving anything, or returning to the app, fetches fresh copies.
    staleTimes: { dynamic: 60, static: 180 },
  },
  // Answered close to the user instead of by a page on the server.
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
};

export default nextConfig;
