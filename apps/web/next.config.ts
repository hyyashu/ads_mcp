import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A self-contained server for the Docker image (apps/web/Dockerfile).
  output: "standalone",
  // This app is its own project inside the repo: trace files from here, not from the repo root.
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
};

export default nextConfig;
