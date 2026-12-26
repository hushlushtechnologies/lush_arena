import { Button } from "@lush/ui";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { Message } from "@/components/parts";
export default function NotFound() { return <main className="grid min-h-dvh place-items-center p-4"><Message icon={SearchX} title="There is no such page" action={<Button asChild size="sm" variant="secondary"><Link href="/">Go to the dashboard</Link></Button>} /></main>; }
