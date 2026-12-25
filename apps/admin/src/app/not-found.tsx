import { Button, Empty } from "@lush/ui";
import Link from "next/link";
export default function NotFound() { return <main className="grid min-h-dvh place-items-center p-6"><Empty title="There is no such admin page" action={<Button asChild size="sm"><Link href="/">Go to the dashboard</Link></Button>} /></main>; }
