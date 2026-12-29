"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster, TooltipProvider } from "@lush/ui";
import { Waking } from "@lush/ui/waking";
import { ThemeProvider } from "next-themes";
import { useState, type ReactNode } from "react";
export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: (n, e) => n < 2 && ((e as { status?: number }).status ?? 0) === 0 } } }));
  return <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange><QueryClientProvider client={client}><TooltipProvider delayDuration={300}>{children}<Waking title="The server is starting." body="It rests when nobody uses it. This takes about a minute, then the page opens by itself." late="It takes longer than usual. Please try again later." /><Toaster position="bottom-right" toastOptions={{ classNames: { toast: "!rounded-lg !border !border-line-strong !bg-card !text-ink !shadow-pop !font-sans", description: "!text-muted" } }} /></TooltipProvider></QueryClientProvider></ThemeProvider>;
}
