import { createInterface } from "node:readline";
import { Writable } from "node:stream";

/** Questions in the terminal. What is typed after `secret` never appears on the screen, in the arrow-up history or in a log. */
export function asker() {
  let quiet = false;
  const show = (s: string) => process.stdout.write(s);
  const rl = createInterface({ input: process.stdin, output: new Writable({ write(part, _e, done) { if (!quiet) show(part); done(); } }), terminal: Boolean(process.stdin.isTTY), historySize: 0 });
  const lines = rl[Symbol.asyncIterator]();
  const next = async () => { const l = await lines.next(); if (l.done) throw new Error("Stopped. Nothing more was changed."); return l.value as string; };
  rl.on("SIGINT", () => { show("\n\n  Stopped.\n\n"); process.exit(1); });
  return {
    async text(question: string, fallback = "") {
      const line = `  ${question}${fallback ? ` [${fallback}]` : ""}: `;
      if (rl.terminal) { rl.setPrompt(line); rl.prompt(); } else show(line); // as a prompt, the question stays in place while someone corrects the answer
      return (await next()).trim() || fallback;
    },
    async secret(question: string) { show(`  ${question}: `); quiet = true; try { return await next(); } finally { quiet = false; show("\n"); } },
    async yes(question: string, standard: boolean) { const a = (await this.text(`${question} (${standard ? "Y/n" : "y/N"})`)).toLowerCase(); return a ? a.startsWith("y") : standard; },
    close: () => rl.close(),
  };
}
