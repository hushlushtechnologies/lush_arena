import { useId } from "react";
import { cn } from "./cn";

/** The mark is the arena seen from above: two tiers of seating with one open gate, and the field in the middle. */
export function LogoMark({ className }: { className?: string }) {
  const g = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="LUSH ARENA">
      <defs><linearGradient id={g} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#996515" /><stop offset=".35" stopColor="#D4AF37" /><stop offset=".65" stopColor="#F5D98B" /><stop offset="1" stopColor="#B8860B" /></linearGradient></defs>
      <g fill="none" stroke={`url(#${g})`} strokeLinecap="round"><path d="M17.5 42.2A20 20 0 1 1 30.5 42.2" strokeWidth="3.6" /><path d="M20 33.6A11.6 11.6 0 1 1 28 33.6" strokeWidth="3" /></g>
      <path d="M24 17.5 30 24 24 46 18 24Z" fill={`url(#${g})`} />
    </svg>
  );
}
export const Logo = ({ className, compact }: { className?: string; compact?: boolean }) => (
  <span className={cn("inline-flex items-center gap-2.5", className)} dir="ltr"><LogoMark className="size-8 shrink-0" />{!compact && <span className="font-display text-[17px] font-bold leading-none tracking-[0.05em] whitespace-nowrap text-ink" style={{ fontFamily: '"Space Grotesk Variable", sans-serif' }}>LUSH <span className="text-accent">ARENA</span></span>}</span>
);

const star = (n: number, r1: number, r2: number, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (Math.PI * i) / n + rot - Math.PI / 2; const r = i % 2 ? r2 : r1; return `${(32 + r * Math.cos(a)).toFixed(2)},${(32 + r * Math.sin(a)).toFixed(2)}`; }).join(" ");
/** Twelve original crests, drawn in code so there is nothing to license or load. */
const CRESTS: Record<string, { bg: string; art: (g: string) => React.ReactNode }> = {
  "crest-01": { bg: "#14110a", art: (g) => <><polygon points={star(8, 21, 14)} fill={g} /><circle cx="32" cy="32" r="7" fill="#14110a" /></> },
  "crest-02": { bg: "#1b1512", art: (g) => <><path d="M32 11 51 32 32 53 13 32Z" fill="none" stroke={g} strokeWidth="4" /><path d="M32 22 42 32 32 42 22 32Z" fill={g} /></> },
  "crest-03": { bg: "#10141a", art: (g) => <><path d="M14 44V26a18 18 0 0 1 36 0v18" fill="none" stroke={g} strokeWidth="4" /><path d="M23 44V29a9 9 0 0 1 18 0v15Z" fill={g} /></> },
  "crest-04": { bg: "#101712", art: (g) => <path d="M12 44 24 20l8 14 6-9 14 19Z" fill={g} /> },
  "crest-05": { bg: "#18101a", art: (g) => <>{[10, 16, 22].map((r) => <circle key={r} cx="32" cy="32" r={r} fill="none" stroke={g} strokeWidth="3" strokeDasharray={`${r * 2.1} ${r}`} />)}</> },
  "crest-06": { bg: "#1a1410", art: (g) => <><path d="M32 10 50 18v14c0 11-8 18-18 22-10-4-18-11-18-22V18Z" fill="none" stroke={g} strokeWidth="4" /><path d="M32 22v20M23 31h18" stroke={g} strokeWidth="4" strokeLinecap="round" /></> },
  "crest-07": { bg: "#0f1318", art: (g) => <><path d="M10 26c9-2 15 1 18 7l4-9 4 9c3-6 9-9 18-7-4 3-6 5-7 9-5-1-8 0-11 4l-4 11-4-11c-3-4-6-5-11-4-1-4-3-6-7-9Z" fill={g} /></> },
  "crest-08": { bg: "#1c140c", art: (g) => <><circle cx="42" cy="21" r="6" fill={g} /><path d="M8 42c10-14 18-14 26-4s14 8 22 0v12H8Z" fill={g} opacity=".95" /><path d="M8 36c8-9 15-9 22-2" fill="none" stroke={g} strokeWidth="2.5" /></> },
  "crest-09": { bg: "#141018", art: (g) => <><path d="M32 8v7M24 15h16l5 10-5 21H24l-5-21Z" fill="none" stroke={g} strokeWidth="3.5" strokeLinejoin="round" /><path d="M32 24c5 6 5 11 0 15-5-4-5-9 0-15Z" fill={g} /><path d="M26 52h12" stroke={g} strokeWidth="3.5" strokeLinecap="round" /></> },
  "crest-10": { bg: "#0d1417", art: (g) => <><polygon points={star(12, 23, 15)} fill="none" stroke={g} strokeWidth="2.5" /><polygon points={star(5, 14, 6)} fill={g} /></> },
  "crest-11": { bg: "#1c1609", art: (g) => <><path d="M11 22 22 32 32 14 42 32 53 22 49 45H15Z" fill={g} /><path d="M16 51h32" stroke={g} strokeWidth="4" strokeLinecap="round" /></> },
  "crest-12": { bg: "#0f150f", art: (g) => <><g fill={g}>{[0, 1, 2, 3, 4].map((i) => <g key={i}><ellipse cx={17 + i * 0.6 - (i === 2 ? 1 : 0)} cy={46 - i * 7.5} rx="3" ry="6" transform={`rotate(${-38 + i * 14} ${17 + i * 0.6} ${46 - i * 7.5})`} /><ellipse cx={47 - i * 0.6 + (i === 2 ? 1 : 0)} cy={46 - i * 7.5} rx="3" ry="6" transform={`rotate(${38 - i * 14} ${47 - i * 0.6} ${46 - i * 7.5})`} /></g>)}</g><polygon points={star(4, 10, 4)} fill={g} /></> },
};
export function Avatar({ crest, name, className, online }: { crest: string; name: string; className?: string; online?: boolean }) {
  const g = useId();
  const c = CRESTS[crest] ?? CRESTS["crest-01"]!;
  return (
    <span className={cn("relative inline-block size-10 shrink-0", className)}>
      <svg viewBox="0 0 64 64" className="size-full rounded-md" {...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true })}><defs><linearGradient id={g} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B8860B" /><stop offset=".45" stopColor="#D4AF37" /><stop offset="1" stopColor="#F5D98B" /></linearGradient></defs><rect width="64" height="64" fill={c.bg} />{c.art(`url(#${g})`)}</svg>
      {online && <span className="absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-card bg-ok" />}
    </span>
  );
}
