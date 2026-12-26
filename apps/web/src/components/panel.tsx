import { cn } from "@lush/ui";
import type { ComponentProps, ReactNode } from "react";

/** The one box of the player site: a raised surface. It has no border on black, and a hairline on ivory. */
export const PANEL = "rounded-xl bg-card shadow-[inset_0_0_0_1px_var(--tile-line)]";
export const Panel = ({ className, ...p }: ComponentProps<"section">) => <section className={cn(PANEL, "min-w-0 p-4 md:p-5", className)} {...p} />;
export const PanelHead = ({ title, id, children, className }: { title: ReactNode; id?: string; children?: ReactNode; className?: string }) => <div className={cn("mb-3 flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1", className)}><h2 id={id} className="text-lg">{title}</h2>{children}</div>;
/** One number with its name. Used for records, balances and results. */
export const Figure = ({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) => <div className={cn("flex min-w-0 flex-col-reverse justify-end", className)}><dt className="truncate text-[13px] text-muted">{label}</dt><dd className="truncate font-display text-xl font-semibold tabular">{children}</dd></div>;
