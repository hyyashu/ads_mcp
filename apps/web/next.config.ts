import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

/** The AI app setup guides moved from /docs/<app> to /docs/ai-apps/<app> when the docs moved to Fumadocs. */
const AI_APPS = ["claude", "chatgpt", "claude-code", "cursor", "codex"];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A self-contained server for the Docker image (apps/web/Dockerfile).
  output: "standalone",
  // This app is its own project inside the repo: trace files from here, not from the repo root.
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  // Each docs page as Markdown at <page>.md, served by app/docs-md (for AI tools and the "Copy Markdown" button).
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/docs.md", destination: "/docs-md/index" },
        { source: "/docs/:path(.+)\\.md", destination: "/docs-md/:path" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return AI_APPS.map((app) => ({ source: `/docs/${app}`, destination: `/docs/ai-apps/${app}`, permanent: true }));
  },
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

// Fumadocs MDX compiles content/docs (its macro API, used in lib/source.ts).
export default createMDX()(nextConfig);
