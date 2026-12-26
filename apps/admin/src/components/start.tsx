"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCan } from "@/lib/api";
import { groupsFor, hrefOf } from "@/lib/modules";
import { ModuleView } from "./module";

/** The start page is the dashboard. A role that may not open it starts at its first module instead. */
export function Start() {
  const can = useCan();
  const router = useRouter();
  const first = can("dashboard.view") ? undefined : groupsFor(can)[0]?.modules[0]?.key;
  useEffect(() => { if (first) router.replace(hrefOf(first)); }, [first, router]);
  return first ? null : <ModuleView id="dashboard" />;
}
