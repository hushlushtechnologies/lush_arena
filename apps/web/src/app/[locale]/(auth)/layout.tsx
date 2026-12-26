import { Logo } from "@lush/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AuthTools } from "@/components/auth-tools";
import { Bot } from "@/components/bot";
import { CoverArt } from "@/components/cover";
import { Link } from "@/i18n/routing";
import { worldOf } from "@/lib/art";
/** Three leaning columns of covers. The pictures carry no words, so the wall is the same in both languages. */
const WALL = [["tower-clash", "memory-clash", "pool-clash"], ["xo-clash", "basket-clash", "chess-clash"], ["block-battle", "reflex-battle", "air-hockey"]];
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10"><div className="flex items-center justify-between"><Link href="/" aria-label="LUSH ARENA"><Logo /></Link><AuthTools /></div><main className="mx-auto my-auto w-full max-w-md py-10">{children}</main></div>
      <aside aria-hidden className="relative isolate hidden overflow-hidden bg-black text-white lg:sticky lg:top-0 lg:block lg:h-dvh">
        <div className="absolute -inset-x-[12%] -inset-y-[18%] -z-10 grid rotate-[-8deg] grid-cols-3 gap-3 rtl:rotate-[8deg]">{WALL.map((col, i) => <div key={i} className="grid content-center gap-3" style={{ translate: `0 ${[-3, 6, -7][i]}%` }}>{col.map((g) => <span key={g} className="relative block aspect-[3/4] overflow-hidden rounded-xl" style={{ background: worldOf(g) }}><CoverArt artwork={g} /></span>)}</div>)}</div>
        <span className="absolute inset-0 -z-10 bg-linear-to-t from-black from-12% via-black/70 via-38% to-black/5" />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-5 p-8 xl:p-12"><Bot pose="wave" className="w-36 shrink-0 xl:w-44" /><div className="max-w-md pb-2"><p className="font-display text-[26px] font-bold leading-[1.12] tracking-[-.02em] text-balance xl:text-[32px] rtl:leading-snug rtl:tracking-normal">{t("sideTitle")}</p><p className="mt-2 text-[#d8d3c6]">{t("sideBody")}</p></div></div>
      </aside>
    </div>
  );
}
