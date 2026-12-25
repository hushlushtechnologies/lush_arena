import type { NextConfig } from "next";
const api = process.env.API_URL ?? "http://localhost:4000";
const config: NextConfig = {
  reactStrictMode: true, poweredByHeader: false, devIndicators: false, distDir: process.env.NEXT_DIST_DIR ?? ".next",
  transpilePackages: ["@lush/ui", "@lush/design-tokens", "@lush/types", "@lush/validation"],
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/:path*` }],
  headers: async () => [{ source: "/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "same-origin" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
};
export default config;
