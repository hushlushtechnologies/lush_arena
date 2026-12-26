import { Button } from "@lush/ui";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { Message } from "@/components/parts";
export default function NotFound() { return <Message icon={SearchX} title="There is no such module" action={<Button asChild size="sm" variant="secondary"><Link href="/">Go to the dashboard</Link></Button>}>The address may be misspelled. Every module you can open is in the list behind “Go to a module”.</Message>; }
