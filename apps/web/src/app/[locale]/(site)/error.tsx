"use client";
import { useLocale } from "next-intl";
import { ART } from "@/lib/art";
/** Something failed while the page was being made. The words are here, because the page that knows them could not be made. */
export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  const ar = useLocale() === "ar";
  // eslint-disable-next-line @next/next/no-img-element
  return <main id="main" className="stop"><img src={`${ART}lux-oops.webp`} width={440} height={390} alt="" loading="lazy" /><h1>{ar ? "تعذّر فتح هذه الصفحة" : "This page did not open"}</h1><p>{ar ? "حدث خطأ من جهتنا. حاول مرة أخرى بعد قليل." : "Something failed on our side. Try again in a moment."}</p><button type="button" className="btn" onClick={reset}>{ar ? "حاول مرة أخرى" : "Try again"}</button></main>;
}
