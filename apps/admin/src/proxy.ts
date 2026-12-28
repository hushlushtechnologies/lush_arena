import { type NextRequest, NextResponse } from "next/server";
import { passOn } from "@lush/types/visitor";
/** Calls to the API go on with the visitor's address (see @lush/types/visitor). */
export default function proxy(request: NextRequest) { return NextResponse.next({ request: { headers: passOn(request.headers, process.env.VISITOR_SECRET) } }); }
export const config = { matcher: ["/api/:path*"] };
