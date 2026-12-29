import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { forStaff, passOn } from "@lush/types/visitor";
import { routing } from "./i18n/routing";
const pages = createMiddleware(routing);
/** Calls to the API go on with the visitor's address (see @lush/types/visitor), except those of the portal. Everything else is a page in a language. */
export default function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!path.startsWith("/api/")) return pages(request);
  if (forStaff(path)) return NextResponse.json({ code: "notFound", message: "Not found." }, { status: 404 });
  return NextResponse.next({ request: { headers: passOn(request.headers, process.env.VISITOR_SECRET) } });
}
export const config = { matcher: ["/api/:path*", "/((?!api|_next|.*\\..*).*)"] };
