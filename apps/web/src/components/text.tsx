"use client";
import { useMounted } from "@lush/ui";
import { useFmt } from "@/lib/format";
/** Relative times depend on the visitor's clock, so the server renders the date and the browser refines it. */
export function Ago({ at, className }: { at: string; className?: string }) { const f = useFmt(); const on = useMounted(); return <time dateTime={at} title={f.dateTime(at)} className={className}>{on ? f.ago(at) : f.date(at)}</time>; }
export const Aed = ({ amount }: { amount: string | number }) => <bdi>{useFmt().aed(Number(amount))}</bdi>;
export const Num = ({ v }: { v: number }) => <>{useFmt().num(v)}</>;
export const Day = ({ at, time }: { at: string; time?: boolean }) => { const f = useFmt(); return <time dateTime={at}>{time ? f.dateTime(at) : f.date(at)}</time>; };
export const CountryName = ({ code }: { code: string | null }) => <>{useFmt().country(code)}</>;
