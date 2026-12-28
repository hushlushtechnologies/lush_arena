import type { MetadataRoute } from "next";

/** Search engines stay out until SITE_PUBLIC=true is set for the launch. A demo or test address never appears in search results. */
export default function robots(): MetadataRoute.Robots {
  return process.env.SITE_PUBLIC === "true"
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/lobby", "/play/", "/rooms/", "/settings", "/mailbox", "/ar/lobby", "/ar/play/", "/ar/rooms/", "/ar/settings", "/ar/mailbox"] } }
    : { rules: { userAgent: "*", disallow: "/" } };
}
