import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { passOn } from "@lush/types/visitor";
import { routing } from "./i18n/routing";
const pages = createMiddleware(routing);
/** Calls to the API go on with the visitor's address (see @lush/types/visitor). Everything else is a page in a language. */
export default function proxy(request: NextRequest) {
  return request.nextUrl.pathname.startsWith("/api/") ? NextResponse.next({ request: { headers: passOn(request.headers, process.env.VISITOR_SECRET) } }) : pages(request);
}
export const config = { matcher: ["/api/:path*", "/((?!api|_next|.*\\..*).*)"] };
