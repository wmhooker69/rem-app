import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Lets phones on the home Wi-Fi use the dev server (development only).
  allowedDevOrigins: ["192.168.*.*"],
  partialPrefetching: true,
};

export default nextConfig;
