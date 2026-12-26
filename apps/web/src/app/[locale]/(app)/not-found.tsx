import { Button } from "@lush/ui";
import { useTranslations } from "next-intl";
import { BotState } from "@/components/bot";
import { Link } from "@/i18n/routing";
export default function NotFound() { const t = useTranslations("notFound"); return <BotState pose="search" heading="h1" title={t("title")} action={<><Button asChild><Link href="/games">{t("cta")}</Link></Button><Button asChild variant="secondary"><Link href="/">{t("home")}</Link></Button></>}>{t("body")}</BotState>; }
