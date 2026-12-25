"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Me } from "@lush/types";
import { DirectionProvider, Toaster, TooltipProvider } from "@lush/ui";
import { MotionConfig } from "motion/react";
import { useLocale } from "next-intl";
import { ThemeProvider } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";
import { useMe } from "@/lib/api";

function AccentSync() {
  const accent = useMe()?.accent;
  useEffect(() => { if (accent && accent !== "gold") document.documentElement.dataset.accent = accent; else delete document.documentElement.dataset.accent; }, [accent]);
  return null;
}
export function Providers({ me, children }: { me: Me | null; children: ReactNode }) {
  const locale = useLocale();
  const [client] = useState(() => {
    const c = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000, refetchOnWindowFocus: false, retry: (n, e) => n < 2 && ((e as { status?: number }).status ?? 0) === 0 } } });
    c.setQueryData(["/auth/me", null, locale], me);
    return c;
  });
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={client}><MotionConfig reducedMotion="user"><DirectionProvider dir={locale === "ar" ? "rtl" : "ltr"}><TooltipProvider delayDuration={300}>
        <AccentSync />{children}
        <Toaster position={locale === "ar" ? "bottom-left" : "bottom-right"} dir={locale === "ar" ? "rtl" : "ltr"} toastOptions={{ classNames: { toast: "!rounded-lg !border !border-line-strong !bg-card !text-ink !shadow-pop !font-sans", description: "!text-muted" } }} mobileOffset={{ bottom: 84 }} />
      </TooltipProvider></DirectionProvider></MotionConfig></QueryClientProvider>
    </ThemeProvider>
  );
}
