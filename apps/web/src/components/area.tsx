import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import { getMe } from "@/lib/server";

/** What the player area and the sign-in pages share: interface texts, data, tooltips and messages. The public website loads none of it, so it opens faster. */
export async function Area({ children }: { children: ReactNode }) { return <NextIntlClientProvider><Providers me={await getMe()}>{children}</Providers></NextIntlClientProvider>; }
