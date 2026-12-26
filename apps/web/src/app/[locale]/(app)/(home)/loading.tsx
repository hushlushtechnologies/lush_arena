import { Skeleton } from "@lush/ui";
/** The same boxes as the finished page, so nothing moves when it arrives. */
export default function Loading() {
  return (
    <div aria-busy data-lobby className="grid gap-5 md:gap-6.5">
      <div className="grid gap-2 md:gap-3 wide:grid-cols-[minmax(0,1fr)_316px]"><Skeleton className="h-52 rounded-xl md:h-[274px] min-[100rem]:h-[332px]" /><div className="grid grid-cols-2 gap-2 md:gap-3 wide:grid-cols-1"><Skeleton className="h-26 rounded-xl md:h-[131px] min-[100rem]:h-40" /><Skeleton className="h-26 rounded-xl md:h-[131px] min-[100rem]:h-40" /></div></div>
      <div className="flex gap-2 overflow-hidden md:-my-2.5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-[76px] w-[82px] shrink-0 rounded-xl md:h-21 md:w-auto md:flex-1" />)}</div>
      <div><Skeleton className="mb-3 h-9 w-40" /><div className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-2.5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-lg" />)}</div></div>
    </div>
  );
}
