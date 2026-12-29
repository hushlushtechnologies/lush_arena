"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#eef0fb", color: "#150f26" }}><div style={{ textAlign: "center" }}><h1>Nexora Gaming could not load</h1><p>Something failed on this page. Reload to try again.</p><button type="button" onClick={reset} style={{ padding: "14px 26px", background: "#ffe23f", color: "#150f26", border: 0, borderRadius: 99, fontWeight: 700, fontSize: 16 }}>Reload</button></div></body></html>;
}
