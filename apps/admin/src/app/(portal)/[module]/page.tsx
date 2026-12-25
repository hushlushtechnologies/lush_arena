import { ADMIN_MODULES } from "@lush/types";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ModuleView } from "@/components/module";
type P = { params: Promise<{ module: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { module } = await params; return { title: ADMIN_MODULES.find((m) => m.key === module)?.label ?? "Not found" }; }
export default async function Page({ params }: P) { const { module } = await params; if (module === "dashboard") redirect("/"); if (!ADMIN_MODULES.some((m) => m.key === module)) notFound(); return <ModuleView id={module} />; }
