"use client";
import { Button } from "@lush/ui";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { BotState } from "@/components/bot";
import { Link, useRouter } from "@/i18n/routing";
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errorPage");
  const router = useRouter();
  useEffect(() => { console.error(error); }, [error]);
  return <BotState alert pose="oops" heading="h1" title={t("title")} action={<><Button onClick={() => { router.refresh(); reset(); }}>{t("retry")}</Button><Button asChild variant="secondary"><Link href="/lobby">{t("home")}</Link></Button></>}>{t("body")}</BotState>;
}
