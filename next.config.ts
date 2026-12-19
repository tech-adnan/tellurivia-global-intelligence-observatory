import type { NextConfig } from "next";

/**
 * TELLURIVIA is delivered as a fully static export (ADR-0001) so that it can be hosted on
 * Hostinger shared/static hosting without a Node.js runtime. Cache Components and Partial
 * Prefetching are not supported with `output: "export"` and are therefore disabled.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
