"use client";
import { Select } from "@lush/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useFmt } from "@/lib/format";
import { Panel } from "./panel";
export default function Trend({ rows, games }: { rows: { gameId: string; score: number; createdAt: string }[]; games: { gameId: string; gameName: string }[] }) {
  const t = useTranslations("player");
  const f = useFmt();
  const [id, setId] = useState(games[0]?.gameId ?? "");
  const data = rows.filter((r) => r.gameId === id).map((r, i) => ({ n: i + 1, ...r }));
  return <Panel><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg">{t("trend")}</h2><Select aria-label={t("game")} className="w-44" value={id} onChange={(e) => setId(e.target.value)}>{games.map((g) => <option key={g.gameId} value={g.gameId}>{g.gameName}</option>)}</Select></div>
    {data.length < 2 ? <p className="py-10 text-center text-sm text-muted">{t("trendEmpty")}</p> : <div dir="ltr" className="h-56"><ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="n" tick={{ fill: "var(--muted)", fontSize: 12 }} tickLine={false} axisLine={false} /><YAxis tick={{ fill: "var(--muted)", fontSize: 12 }} tickLine={false} axisLine={false} width={52} tickFormatter={f.num} /><Tooltip cursor={{ stroke: "var(--line-strong)" }} content={({ active, payload }) => { const p = payload?.[0]?.payload as (typeof data)[number] | undefined; return active && p ? <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-pop"><p className="font-semibold tabular">{f.num(p.score)}</p><p className="text-xs text-muted">{f.dateTime(p.createdAt)}</p></div> : null; }} /><Line dataKey="score" stroke="var(--chart-1)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div>}</Panel>;
}
