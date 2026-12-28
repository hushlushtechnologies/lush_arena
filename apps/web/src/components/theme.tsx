"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect, type ReactNode } from "react";

/** Phones colour their own bar to match the header, also when the player's choice differs from the phone's. */
function BarColour() {
  const theme = useTheme().resolvedTheme;
  useEffect(() => { if (theme) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", theme === "light" ? "#ffffff" : "#181030")); }, [theme]);
  return null;
}
/** Every page shares this one, so nothing flashes when someone walks from the website into the Arena. The website itself is always light. */
export const Theme = ({ children }: { children: ReactNode }) => <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange><BarColour />{children}</ThemeProvider>;
