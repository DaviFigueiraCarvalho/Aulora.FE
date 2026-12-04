// Servidor estático mínimo do build web (dist) com fallback para index.html, só para os testes e2e.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const tipos = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".ico": "image/x-icon", ".png": "image/png", ".ttf": "font/ttf", ".svg": "image/svg+xml" };
const raiz = join(process.cwd(), "dist");
createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^[\/]+/, "");
  const tentar = async (f) => { try { return await readFile(join(raiz, f)); } catch { return null; } };
  let corpo = p && !p.includes("..") ? await tentar(p) : null;
  let ext = extname(p);
  if (!corpo) { corpo = await tentar("index.html"); ext = ".html"; }
  res.writeHead(corpo ? 200 : 404, { "content-type": tipos[ext] ?? "application/octet-stream" });
  res.end(corpo);
}).listen(4173);
