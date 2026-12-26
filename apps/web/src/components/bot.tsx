import { Button, cn } from "@lush/ui";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import oops from "@/art/bot-oops-v1.webp";
import play from "@/art/bot-play-v1.webp";
import point from "@/art/bot-point-v1.webp";
import present from "@/art/bot-present-v1.webp";
import run from "@/art/bot-run-v1.webp";
import search from "@/art/bot-search-v1.webp";
import sleep from "@/art/bot-sleep-v1.webp";
import stand from "@/art/bot-stand-v1.webp";
import think from "@/art/bot-think-v1.webp";
import wave from "@/art/bot-wave-v1.webp";
import win from "@/art/bot-win-v1.webp";

const POSES = { oops, play, point, present, run, search, sleep, stand, think, wave, win } satisfies Record<string, StaticImageData>;
export type Pose = keyof typeof POSES;
/** LUSH Bot is decoration: the words beside it always say the same thing. */
export const Bot = ({ pose, eager, className }: { pose: Pose; eager?: boolean; className?: string }) => <Image src={POSES[pose]} alt="" unoptimized draggable={false} loading={eager ? "eager" : "lazy"} className={cn("h-auto w-36 shrink-0 select-none", className)} />;

interface State { pose: Pose; title: string; children?: ReactNode; action?: ReactNode; /** A page that has nothing else on it needs a main heading. */ heading?: "h1" | "h2"; /** Stands inside a panel that already has a surface. */ bare?: boolean; small?: boolean; className?: string; alert?: boolean }
/** An empty page is an invitation: what belongs here, and the one thing to do next. */
export function BotState({ pose, title, children, action, heading: H, bare, small, className, alert }: State) {
  const T = H ?? "p";
  return (
    <div role={alert ? "alert" : undefined} className={cn("grid justify-items-center text-center", !bare && "rounded-xl bg-card shadow-[inset_0_0_0_1px_var(--tile-line)]", small ? "gap-2 px-4 py-6" : "gap-3 px-6 py-10 md:py-12", className)}>
      <span className="relative grid justify-items-center"><span aria-hidden className="absolute bottom-0.5 h-3 w-3/5 rounded-[50%] bg-black/35 blur-[6px] dark:bg-black" /><Bot pose={pose} className={cn("relative", small ? "w-24" : "w-40")} /></span>
      <div className="max-w-md"><T className={cn("font-display font-semibold text-balance", H === "h1" ? "text-2xl md:text-[28px]" : small ? "text-base" : "text-lg")}>{title}</T>{children && <p className="mt-1.5 text-sm text-muted">{children}</p>}</div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
/** Something did not load. Says so in words, and offers the way out. */
export const BotFailure = ({ title, message, retry, retryLabel, ...p }: { title: string; message?: string; retry?: () => void; retryLabel?: string } & Pick<State, "heading" | "bare" | "small" | "className">) => <BotState {...p} alert pose="oops" title={title} action={retry && <Button variant="secondary" size="sm" onClick={retry}>{retryLabel}</Button>}>{message}</BotState>;
