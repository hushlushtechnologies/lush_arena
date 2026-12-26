"use client";
import { DialogContent as Content } from "@lush/ui";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
/** The shared dialog with its close button named in the player's language. */
export function DialogContent(props: ComponentProps<typeof Content>) {
  const t = useTranslations("nav");
  return <Content closeLabel={t("close")} {...props} />;
}
