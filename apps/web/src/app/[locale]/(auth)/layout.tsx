import { Logo } from "@lush/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Area } from "@/components/area";
import { Figure3, Place } from "@/components/art";
import { AuthTools } from "@/components/auth-tools";
import { Link } from "@/i18n/routing";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <Area><div className="grid min-h-dvh bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10"><div className="flex items-center justify-between"><Link href="/" aria-label="Nexora Gaming" className="rounded-md"><Logo className="h-11 max-sm:h-9" /></Link><AuthTools /></div><main className="mx-auto my-auto w-full max-w-md py-10">{children}</main></div>
      <aside className="relative isolate m-3 hidden overflow-hidden rounded-xl bg-[#d3ccff] text-night lg:sticky lg:top-3 lg:block lg:h-[calc(100dvh-24px)]">
        <Place name="world" tall eager sizes="50vw" className="-z-10 object-bottom" />
        <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-3/5 bg-linear-to-b from-[#cfc8ff] from-35% to-transparent" />
        <div className="p-8 xl:p-12"><p className="max-w-[15ch] font-display text-[clamp(38px,4.4vw,76px)] font-extrabold uppercase leading-[.92] text-balance [font-stretch:74%] rtl:text-[clamp(30px,3.4vw,56px)] rtl:leading-tight">{t("sideTitle")}</p><p className="mt-4 max-w-[42ch] text-[17px] font-medium">{t("sideBody")}</p></div>
        <span aria-hidden className="absolute inset-x-0 bottom-0 flex h-[56%] items-end justify-center"><Figure3 who="nova" eager sizes="24vw" className="-me-[4%] h-[86%]" /><Figure3 who="lux" eager sizes="30vw" className="z-10 h-[78%]" /><Figure3 who="raiden" eager sizes="28vw" className="-ms-[8%] h-full" /></span>
      </aside>
    </div></Area>
  );
}
