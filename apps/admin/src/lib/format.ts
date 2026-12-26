const tz = { timeZone: "Asia/Dubai" } as const;
const n = new Intl.NumberFormat("en-GB"), m = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const c = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
const d = new Intl.DateTimeFormat("en-GB", { ...tz, day: "numeric", month: "short", year: "numeric" }), dt = new Intl.DateTimeFormat("en-GB", { ...tz, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const st = new Intl.DateTimeFormat("en-GB", { ...tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), yr = new Intl.DateTimeFormat("en-GB", { ...tz, year: "numeric" });
const sd = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }), mo = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
export const num = (v: unknown) => n.format(Number(v ?? 0));
export const plural = (v: unknown, one: string, many: string) => `${num(v)} ${Number(v) === 1 ? one : many}`;
export const aed = (v: unknown) => `${Number(v) < 0 ? "−" : ""}AED ${m.format(Math.abs(Number(v ?? 0)))}`;
export const compact = (v: unknown) => c.format(Number(v ?? 0));
export const date = (v: unknown) => (v ? d.format(new Date(String(v))) : "–");
export const dateTime = (v: unknown) => (v ? dt.format(new Date(String(v))) : "–");
/** Short enough for a table: the time for this year, the year for anything older. */
export const stamp = (v: unknown) => { if (!v) return "–"; const x = new Date(String(v)); return yr.format(x) === yr.format(new Date()) ? st.format(x) : d.format(x); };
export const shortDay = (v: unknown) => sd.format(new Date(`${v}T00:00:00Z`));
export const month = (v: unknown) => mo.format(new Date(`${v}-01T00:00:00Z`));
export const words = (v: unknown) => { const s = String(v ?? "").replaceAll("_", " "); return s.charAt(0).toUpperCase() + s.slice(1); };
