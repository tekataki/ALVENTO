import type { NextConfig } from "next";

/**
 * ALVENTO se publica como sitio estático (GitHub Pages: https://tekataki.github.io/ALVENTO/).
 * - `output: "export"` genera HTML por ruta en `out/`.
 * - `basePath` sale de NEXT_PUBLIC_BASE_PATH ("/ALVENTO" en Pages, vacío en local o con dominio propio).
 * - `trailingSlash` produce `/tienda/index.html`, que Pages sirve sin reescrituras.
 * - Las imágenes se optimizan en `npm run images` (AVIF/WebP propios), por eso `unoptimized`.
 */
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
