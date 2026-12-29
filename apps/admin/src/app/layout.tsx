import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import { fonts } from "@/lib/fonts";
export const metadata: Metadata = { title: { default: "Nexora Gaming Admin", template: "%s · Nexora Gaming Admin" }, robots: { index: false, follow: false } };
export default function RootLayout({ children }: { children: ReactNode }) { return <html lang="en" className={fonts} suppressHydrationWarning><body><Providers>{children}</Providers></body></html>; }
