"use client";
import { ADMIN_MODULES, type ModuleKey } from "@lush/types";
import { Skeleton } from "@lush/ui";
import { Lock } from "lucide-react";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { useCan } from "@/lib/api";
import { Message } from "./parts";
import { Resource } from "./resource";
const Wait = () => <div aria-busy className="space-y-4"><Skeleton className="h-9 w-64" /><Skeleton className="h-28" /><Skeleton className="h-80" /></div>;
const own: Partial<Record<ModuleKey, ComponentType>> = {
  dashboard: dynamic(() => import("./analytics").then((m) => m.Dashboard), { ssr: false, loading: Wait }), user_analytics: dynamic(() => import("./analytics").then((m) => m.UserAnalytics), { ssr: false, loading: Wait }), game_analytics: dynamic(() => import("./analytics").then((m) => m.GameAnalytics), { ssr: false, loading: Wait }),
  revenue: dynamic(() => import("./finance").then((m) => m.Revenue), { ssr: false, loading: Wait }), pnl: dynamic(() => import("./finance").then((m) => m.ProfitAndLoss), { ssr: false, loading: Wait }), compliance: dynamic(() => import("./compliance").then((m) => m.Compliance), { ssr: false, loading: Wait }),
  rooms: dynamic(() => import("./system").then((m) => m.Rooms), { ssr: false, loading: Wait }), roles: dynamic(() => import("./system").then((m) => m.Roles), { ssr: false, loading: Wait }), settings: dynamic(() => import("./system").then((m) => m.SettingsView), { ssr: false, loading: Wait }), health: dynamic(() => import("./system").then((m) => m.Health), { ssr: false, loading: Wait }),
};
export function ModuleView({ id }: { id: string }) {
  const can = useCan();
  const m = ADMIN_MODULES.find((x) => x.key === id)!;
  if (!can(`${id}.view`)) return <Message icon={Lock} title={`Your role can’t open ${m.label}`}>Ask a Super Admin if you need it for your work.</Message>;
  const Own = own[m.key];
  return Own ? <Own /> : <Resource key={id} id={m.key} />;
}
