#!/usr/bin/env node
/**
 * Sirve la exportación estática (out/) tal como la serviría GitHub Pages:
 * respeta la ruta base, resuelve /ruta/ → /ruta/index.html y usa 404.html.
 *
 *   npm run build && npm run preview          → http://localhost:4173/
 *   npm run build:pages && npm run preview    → http://localhost:4173/ALVENTO/
 *
 * Opciones: PORT, BASE_PATH (por defecto lee NEXT_PUBLIC_BASE_PATH), LATENCY_MS
 * (retardo artificial para probar conexión lenta).
 */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { createGzip } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const port = Number(process.env.PORT ?? 4173);
const latency = Number(process.env.LATENCY_MS ?? 0);

// Detecta la ruta base a partir del HTML exportado (los assets la incluyen).
function detectBase() {
  if (process.env.BASE_PATH !== undefined) return process.env.BASE_PATH.replace(/\/+$/, "");
  try {
    const html = readFileSync(path.join(root, "index.html"), "utf8");
    const match = html.match(/(?:src|href)="(\/[^"/]+)?\/_next\//);
    return match?.[1] ?? "";
  } catch {
    return "";
  }
}

const base = detectBase();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".ico": "image/x-icon",
};

if (!existsSync(root)) {
  console.error("No existe out/. Corre primero `npm run build` o `npm run build:pages`.");
  process.exit(1);
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  let pathname = decodeURIComponent(url.pathname);
  if (base) {
    if (pathname === "/" || pathname === base) {
      res.writeHead(302, { Location: `${base}/` });
      res.end();
      return;
    }
    if (!pathname.startsWith(`${base}/`)) {
      res.writeHead(404).end("Fuera de la ruta base");
      return;
    }
    pathname = pathname.slice(base.length);
  }
  let file = path.join(root, pathname);
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
  else if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  else if (!existsSync(file) && !path.extname(file) && existsSync(path.join(root, pathname, "index.html"))) {
    // GitHub Pages redirige /tienda → /tienda/
    res.writeHead(301, { Location: `${base}${pathname}/` });
    res.end();
    return;
  }

  const send = () => {
    if (!existsSync(file)) {
      res.writeHead(404, { "Content-Type": types[".html"] });
      createReadStream(path.join(root, "404.html")).pipe(res);
      return;
    }
    const ext = path.extname(file);
    const headers = {
      "Content-Type": types[ext] ?? "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=600",
    };
    // Como GitHub Pages: texto comprimido con gzip.
    const compressible = [".html", ".js", ".css", ".json", ".svg", ".txt", ".xml"].includes(ext);
    if (compressible && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
      res.writeHead(200, { ...headers, "Content-Encoding": "gzip", Vary: "Accept-Encoding" });
      createReadStream(file).pipe(createGzip()).pipe(res);
      return;
    }
    res.writeHead(200, headers);
    createReadStream(file).pipe(res);
  };
  if (latency > 0) setTimeout(send, latency);
  else send();
}).listen(port, () => {
  console.log(`ALVENTO estático en http://localhost:${port}${base}/${latency ? ` (latencia ${latency} ms)` : ""}`);
});
