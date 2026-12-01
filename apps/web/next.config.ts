import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A self-contained server for the Docker image (apps/web/Dockerfile).
  output: "standalone",
  // This app is its own project inside the repo: trace files from here, not from the repo root.
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  // No page may be shown inside another site's frame (the OAuth consent and approval pages above all: clickjacking).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
