"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body style={{ fontFamily: "system-ui", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#080808", color: "#faf9f6" }}><div style={{ textAlign: "center" }}><h1>LUSH ARENA could not load</h1><p>Something failed on this page. Reload to try again.</p><button type="button" onClick={reset} style={{ padding: "12px 20px", background: "#D4AF37", border: 0, borderRadius: 7, fontWeight: 600 }}>Reload</button></div></body></html>;
}
