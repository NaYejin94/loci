import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @loci/core ships TypeScript source (no build step) — Next transpiles it.
  transpilePackages: ["@loci/core", "@loci/db"],
};

export default nextConfig;
