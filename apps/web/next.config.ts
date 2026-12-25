import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const api = process.env.API_URL ?? "http://localhost:4000";
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  transpilePackages: ["@lush/ui", "@lush/design-tokens", "@lush/types", "@lush/validation", "@lush/game-sdk", "@lush/xo-clash", "@lush/memory-clash", "@lush/reflex-battle", "@lush/tower-clash", "@lush/basket-clash", "@lush/block-battle"],
  // The browser only ever talks to this origin, so the session cookie stays first-party.
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/:path*` }],
  headers: async () => [{ source: "/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] }],
};
export default createNextIntlPlugin("./src/i18n/request.ts")(config);
