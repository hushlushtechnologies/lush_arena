import { ADMIN_MODULES } from "@lush/types";
import { ClipboardCheck, FileText, Gamepad2, Gem, LayoutDashboard, LifeBuoy, Scale, Settings, UsersRound, type LucideIcon } from "lucide-react";

export type Module = (typeof ADMIN_MODULES)[number];
type GroupName = Module["group"];
const LOOK: Record<GroupName, { icon: LucideIcon; short?: string }> = {
  Overview: { icon: LayoutDashboard }, Finance: { icon: Scale }, Players: { icon: UsersRound }, Games: { icon: Gamepad2 }, "Points and membership": { icon: Gem, short: "Points" },
  Content: { icon: FileText }, Support: { icon: LifeBuoy }, Compliance: { icon: ClipboardCheck }, System: { icon: Settings },
};
export const hrefOf = (key: string) => (key === "dashboard" ? "/" : `/${key}`);
/** The nine groups with the modules this person may open. A group without any is left out. */
export function groupsFor(can: (permission: string) => boolean) {
  const mine = ADMIN_MODULES.filter((m) => can(`${m.key}.view`));
  return (Object.keys(LOOK) as GroupName[]).map((name) => ({ name, short: LOOK[name].short ?? name, icon: LOOK[name].icon, modules: mine.filter((m) => m.group === name) })).filter((g) => g.modules.length > 0);
}
export const moduleAt = (path: string): Module | undefined => ADMIN_MODULES.find((m) => hrefOf(m.key) === path);
