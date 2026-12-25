import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
export const metadata: Metadata = { title: { default: "LUSH ARENA Admin", template: "%s · LUSH ARENA Admin" }, robots: { index: false, follow: false } };
export default function RootLayout({ children }: { children: ReactNode }) { return <html lang="en" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>; }
