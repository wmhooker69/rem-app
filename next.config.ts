import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Lets phones on the home Wi-Fi use the dev server (development only).
  allowedDevOrigins: ["192.168.*.*"],
  partialPrefetching: true,
  experimental: {
    // Put each page's CSS in its HTML instead of separate files, so prefetching a link
    // doesn't preload a stylesheet the current page never uses (browser console warning).
    inlineCss: true,
  },
};

export default nextConfig;
