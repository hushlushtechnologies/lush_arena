// Shows the design previews at http://localhost:3300, on this computer only.
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize, sep } from "node:path"; import { fileURLToPath } from "node:url";
const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
// The pictures page shows the files of the site itself, so there is only one copy of each. Nothing else of the project can be opened here.
const FOLDERS = [["/apps/web/src/art/", dir("../../apps/web/src/art/")], ["/social/", dir("./social/")], ["/site/", dir("./public-website/")], ["/", dir("./previews/")]];
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".svg": "image/svg+xml" };
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname), [from, root] = FOLDERS.find(([p]) => path.startsWith(p));
    const file = normalize(join(root, path === "/" ? "direction-c.html" : path === "/site/" ? "index.html" : path.slice(from.length)));
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !types[extname(file)]) throw new Error("Not found");
    const body = await readFile(file); res.writeHead(200, { "content-type": types[extname(file)], "cache-control": "no-store" }).end(body);
  } catch { res.writeHead(404).end("Not found"); }
}).listen(3300, "127.0.0.1", () => console.log("Design previews: http://localhost:3300\nPublic website concepts: http://localhost:3300/site/"));
