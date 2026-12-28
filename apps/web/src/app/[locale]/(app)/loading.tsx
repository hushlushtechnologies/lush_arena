import { Skeleton } from "@lush/ui";
import { COVER_GRID } from "@/components/cover-grid";
export default function Loading() { return <div aria-busy className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-11 w-full" /><div className={COVER_GRID}>{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}</div></div>; }
