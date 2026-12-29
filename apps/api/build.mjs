// npm run build -w @lush/api  Puts the API and the shared packages into dist/main.mjs, for an online host.
// It loads in half the time of the TypeScript files, which counts on a host that starts it again after every rest.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

await build({
  absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
  entryPoints: ["src/main.ts"], outfile: "dist/main.mjs", // as deep as src, because config.ts looks for the project folder from there
  bundle: true, platform: "node", format: "esm", target: "node22", sourcemap: true, logLevel: "warning",
  plugins: [{ name: "installed-packages-stay-outside", setup: (b) => { b.onResolve({ filter: /^[^./]/ }, (a) => (a.kind === "entry-point" || a.path.startsWith("@lush/") ? undefined : { path: a.path, external: true })); } }],
});
