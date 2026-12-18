import type { NextConfig } from "next";

const apiProxyTarget = (
  process.env.API_PROXY_TARGET?.trim() ||
  process.env.API_PUBLIC_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "http://localhost:4000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    optimizePackageImports: ["lucide-react", "@ui-sdk/react", "@ui-sdk/core"],
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.vietqr.io" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiProxyTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
