"use client";
import { Failure } from "@lush/ui";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useRouter } from "@/i18n/routing";
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errorPage");
  const router = useRouter();
  useEffect(() => { console.error(error); }, [error]);
  return <Failure title={t("title")} message={t("body")} retry={() => { router.refresh(); reset(); }} retryLabel={t("retry")} />;
}
