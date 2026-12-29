// Stands in front of the API like a free host does: it can rest, and then nothing behind it answers until it is woken.
import http from "node:http";
let rest = ""; // "" awake, "wait" keeps every caller waiting, "page" answers with a page of its own
const waiting = new Set();
const pass = (req, res) => {
  const { hostname, port } = new URL(process.env.ONLINE_API);
  req.pipe(http.request({ hostname, port, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }).on("error", () => res.destroy()));
};
export const host = http.createServer((req, res) => {
  const order = /^\/__host\/(wait|page|awake)$/.exec(req.url)?.[1];
  if (order) { rest = order === "awake" ? "" : order; if (!rest) for (const go of waiting) go(); waiting.clear(); return res.end("ok"); }
  if (rest === "page") return res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>Starting</title>");
  if (rest === "wait") { const go = () => pass(req, res); waiting.add(go); return req.on("close", () => { if (res.destroyed) waiting.delete(go); }); }
  pass(req, res);
});
