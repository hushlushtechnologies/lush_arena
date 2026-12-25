// Shows the design previews at http://localhost:3300, on this computer only.
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize, sep } from "node:path"; import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("./previews/", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2" };
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const file = normalize(join(root, path === "/" ? "direction-c.html" : path));
  if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !types[extname(file)]) return res.writeHead(404).end("Not found");
  try { const body = await readFile(file); res.writeHead(200, { "content-type": types[extname(file)], "cache-control": "no-store" }).end(body); } catch { res.writeHead(404).end("Not found"); }
}).listen(3300, "127.0.0.1", () => console.log("Design previews: http://localhost:3300"));
