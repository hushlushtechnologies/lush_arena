import { GameArt, Logo } from "@lush/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { AuthTools } from "@/components/auth-tools";
import { Link } from "@/i18n/routing";
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("auth");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 py-5 sm:px-10"><div className="flex items-center justify-between"><Link href="/" aria-label="LUSH ARENA"><Logo /></Link><AuthTools /></div><main className="mx-auto my-auto w-full max-w-md py-10">{children}</main></div>
      <aside className="relative hidden overflow-hidden bg-lacquer lg:block" aria-hidden><div className="absolute inset-0 grid grid-cols-2 gap-px bg-[#d4af3733]">{["xo-clash", "tower-clash", "memory-clash", "basket-clash", "block-battle", "reflex-battle"].map((g) => <div key={g} className="relative overflow-hidden"><GameArt id={g} className="absolute inset-0" /></div>)}</div><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080808] to-transparent p-10 pt-32"><p className="max-w-md font-display text-3xl font-semibold leading-tight text-[#faf9f6]">{t("sideTitle")}</p><p className="mt-2 max-w-md text-[#d8d3c6]">{t("sideBody")}</p></div></aside>
    </div>
  );
}
