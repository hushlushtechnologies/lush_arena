import { Button, Empty } from "@lush/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
export default function NotFound() { const t = useTranslations("notFound"); return <Empty title={t("title")} action={<Button asChild size="sm"><Link href="/games">{t("cta")}</Link></Button>}>{t("body")}</Empty>; }
