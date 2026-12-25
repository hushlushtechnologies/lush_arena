import { Prose } from "@lush/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHead } from "@/components/shell";
import { Day } from "@/components/text";
import { get } from "@/lib/server";
type P = { params: Promise<{ slug: string }> };
type Doc = { title: string; body: string; updatedAt: string; version?: string };
const load = async (p: P["params"]) => get<Doc>(`/content/pages/${encodeURIComponent((await p).slug)}`);
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await load(params)).title }; }
export default async function Page({ params }: P) { const [t, d] = await Promise.all([getTranslations("common"), load(params)]); return <article className="mx-auto max-w-3xl"><PageHead title={d.title} lead={<>{t("updated")} <Day at={d.updatedAt} />{d.version && <> · {t("version", { v: d.version })}</>}</>} /><Prose text={d.body} /></article>; }
