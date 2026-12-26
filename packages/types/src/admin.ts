export const ACTIONS = ["view", "create", "edit", "delete", "approve", "publish", "export", "manage"] as const;
export type Action = (typeof ACTIONS)[number];
type A = Action;
const V: A[] = ["view", "export"];
const CRUD: A[] = ["view", "create", "edit", "delete", "export"];

/** The 42 administration modules. Permission ids are `${key}.${action}`. */
export const ADMIN_MODULES = [
  { key: "dashboard", label: "Executive dashboard", group: "Overview", icon: "layout-dashboard", actions: V },
  { key: "user_analytics", label: "User analytics", group: "Overview", icon: "users-round", actions: V },
  { key: "game_analytics", label: "Game analytics", group: "Overview", icon: "chart-column", actions: V },
  { key: "revenue", label: "Revenue analytics", group: "Finance", icon: "trending-up", actions: V },
  { key: "expenses", label: "Expenses", group: "Finance", icon: "receipt", actions: CRUD },
  { key: "pnl", label: "Profit and loss", group: "Finance", icon: "scale", actions: V },
  { key: "users", label: "Users", group: "Players", icon: "user", actions: ["view", "edit", "export"] as A[] },
  { key: "verifications", label: "Account verification", group: "Players", icon: "badge-check", actions: ["view", "approve", "export"] as A[] },
  { key: "reports", label: "Player reports", group: "Players", icon: "flag", actions: ["view", "edit", "export"] as A[] },
  { key: "responsible", label: "Responsible gaming", group: "Players", icon: "heart-handshake", actions: V },
  { key: "games", label: "Games", group: "Games", icon: "gamepad-2", actions: ["view", "create", "edit", "publish", "export"] as A[] },
  { key: "categories", label: "Categories", group: "Games", icon: "shapes", actions: CRUD },
  { key: "providers", label: "Providers", group: "Games", icon: "factory", actions: CRUD },
  { key: "rooms", label: "Gaming rooms", group: "Games", icon: "door-open", actions: ["view", "manage", "export"] as A[] },
  { key: "matches", label: "Matches", group: "Games", icon: "swords", actions: ["view", "manage", "export"] as A[] },
  { key: "results", label: "Match results", group: "Games", icon: "trophy", actions: ["view", "approve", "export"] as A[] },
  { key: "anti_cheat", label: "Anti-cheat", group: "Games", icon: "shield-alert", actions: ["view", "approve", "export"] as A[] },
  { key: "wallets", label: "Virtual wallets", group: "Points and membership", icon: "wallet", actions: ["view", "manage", "export"] as A[] },
  { key: "ledger", label: "Points records", group: "Points and membership", icon: "scroll-text", actions: V },
  { key: "plans", label: "Membership plans", group: "Points and membership", icon: "gem", actions: ["view", "edit", "export"] as A[] },
  { key: "subscriptions", label: "Subscriptions", group: "Points and membership", icon: "repeat", actions: ["view", "manage", "export"] as A[] },
  { key: "products", label: "Digital products", group: "Points and membership", icon: "sparkles", actions: CRUD },
  { key: "banners", label: "Banners", group: "Content", icon: "image", actions: CRUD },
  { key: "content", label: "Content pages", group: "Content", icon: "file-text", actions: CRUD },
  { key: "promotions", label: "Events and promotions", group: "Content", icon: "calendar-heart", actions: CRUD },
  { key: "ads", label: "Advertisements", group: "Content", icon: "megaphone", actions: CRUD },
  { key: "broadcasts", label: "Notifications", group: "Content", icon: "bell-ring", actions: ["view", "create", "edit", "delete", "publish", "export"] as A[] },
  { key: "email_templates", label: "Email templates", group: "Content", icon: "mail", actions: ["view", "edit", "export"] as A[] },
  { key: "translations", label: "Languages", group: "Content", icon: "languages", actions: CRUD },
  { key: "partners", label: "Partners", group: "Content", icon: "handshake", actions: CRUD },
  { key: "support", label: "Customer support", group: "Support", icon: "life-buoy", actions: ["view", "edit", "export"] as A[] },
  { key: "complaints", label: "Complaints", group: "Support", icon: "message-square-warning", actions: ["view", "edit", "export"] as A[] },
  { key: "regions", label: "Regional availability", group: "Compliance", icon: "globe", actions: ["view", "edit", "export"] as A[] },
  { key: "legal", label: "Legal documents", group: "Compliance", icon: "gavel", actions: ["view", "create", "edit", "publish", "export"] as A[] },
  { key: "compliance", label: "Compliance reporting", group: "Compliance", icon: "clipboard-check", actions: V },
  { key: "audit", label: "Audit logs", group: "Compliance", icon: "history", actions: V },
  { key: "security", label: "Security monitoring", group: "System", icon: "shield", actions: ["view", "manage", "export"] as A[] },
  { key: "employees", label: "Employees", group: "System", icon: "id-card", actions: ["view", "manage", "export"] as A[] },
  { key: "roles", label: "Roles and permissions", group: "System", icon: "key-round", actions: ["view", "manage"] as A[] },
  { key: "health", label: "System health", group: "System", icon: "activity", actions: ["view"] as A[] },
  { key: "maintenance", label: "Maintenance", group: "System", icon: "wrench", actions: CRUD },
  { key: "settings", label: "General settings", group: "System", icon: "settings", actions: ["view", "manage"] as A[] },
] as const satisfies readonly { key: string; label: string; group: string; icon: string; actions: Action[] }[];
export type ModuleKey = (typeof ADMIN_MODULES)[number]["key"];

/** "label" is a stored code such as age_declaration, shown in words. "module" is the key of a module, shown by its name in the menu. */
export type ColumnType = "text" | "label" | "module" | "number" | "datetime" | "date" | "status" | "boolean" | "money" | "tags" | "json" | "points";
export interface AdminColumn { key: string; label: string; type: ColumnType; sortable: boolean; hidden?: boolean; filter?: { value: string; label: string }[] }
export interface AdminField {
  key: string; label: string; type: "text" | "textarea" | "number" | "boolean" | "select" | "tags" | "datetime" | "date"; required?: boolean; help?: string; options?: { value: string; label: string }[];
  createOnly?: boolean; min?: number; max?: number; dir?: "rtl";
}
export interface AdminAction { key: string; label: string; tone: "default" | "danger"; permission: Action; confirm: string; needsReason?: boolean; bulk?: boolean; fields?: AdminField[]; when?: { column: string; in: string[] } }
export interface AdminResource {
  key: ModuleKey; title: string; description: string; columns: AdminColumn[]; searchable: boolean; dateFilter: string | null; defaultSort: string;
  fields: AdminField[]; can: { create: boolean; edit: boolean; delete: boolean; export: boolean }; actions: AdminAction[]; note?: string;
}
export interface AdminPage { rows: Record<string, unknown>[]; total: number; page: number; size: number }
