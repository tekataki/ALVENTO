/**
 * Genera supabase/seed.sql desde la misma fuente que la vista previa
 * (src/data/products.ts + drops + capa de muestra). Solo para entornos de desarrollo.
 *
 *   npm run seed:generate
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { previewLayer } from "../src/data/commercial";
import { baseDrops } from "../src/data/drops";
import { baseProducts } from "../src/data/products";

const q = (v: string | null | undefined) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const n = (v: number | null | undefined) => (v === null || v === undefined ? "null" : String(Math.trunc(v)));
const arr = (values: string[]) => (values.length ? `array[${values.map(q).join(", ")}]::text[]` : "'{}'::text[]");
const json = (v: unknown) => (v === null || v === undefined ? "null" : `${q(JSON.stringify(v))}::jsonb`);

const out: string[] = [
  "-- ─────────────────────────────────────────────────────────────────────────",
  "-- ALVENTO · semilla de DESARROLLO (generada por scripts/generate-seed.ts).",
  "-- Precios de referencia y existencias de prueba. No usar en producción.",
  "-- ─────────────────────────────────────────────────────────────────────────",
  "",
];

for (const d of baseDrops) {
  const c = previewLayer.drops[d.id];
  out.push(
    `insert into public.drops (external_ref, slug, code, name, sequence, status, launch_at, launch_time_zone, summary, hero_image) values (${[
      q(d.id),
      q(d.slug),
      q(d.code),
      q(d.name),
      n(d.sequence),
      q(c?.status ?? "draft"),
      q(c?.launchAt ?? null),
      q(d.launchTimeZone),
      q(d.summary),
      q(d.heroImage),
    ].join(", ")});`,
  );
}
out.push("");

for (const p of baseProducts) {
  const c = previewLayer.products[p.id];
  out.push(
    `insert into public.products (external_ref, slug, name, category, status, drop_id, summary, description, details, care, price_cents, price_status, currency, size_guide, sort_order) values (${[
      q(p.id),
      q(p.slug),
      q(p.name),
      q(p.category),
      q(c?.status ?? "draft"),
      p.dropId ? `(select id from public.drops where external_ref = ${q(p.dropId)})` : "null",
      q(p.summary),
      q(p.description),
      arr(p.details),
      arr(p.care),
      n(c?.priceCents ?? null),
      q(c?.priceStatus ?? "pending"),
      q("MXN"),
      json(p.sizeGuide),
      n(p.sortOrder),
    ].join(", ")});`,
  );
  p.colors.forEach((color, i) => {
    out.push(
      `insert into public.product_colors (product_id, slug, name, swatch, images, sort_order) values ((select id from public.products where external_ref = ${q(p.id)}), ${q(color.id)}, ${q(color.name)}, ${q(color.swatch)}, ${arr(color.images)}, ${i});`,
    );
  });
  for (const v of p.variants) {
    const stock = c?.stock?.[`${v.colorId}/${v.size}`] ?? null;
    out.push(
      `insert into public.variants (external_ref, product_id, color_id, size, sku, price_cents, stock, status) values (${q(v.id)}, (select id from public.products where external_ref = ${q(p.id)}), (select pc.id from public.product_colors pc join public.products pr on pr.id = pc.product_id where pr.external_ref = ${q(p.id)} and pc.slug = ${q(v.colorId)}), ${q(v.size)}, ${q(v.sku)}, ${n(v.priceCents)}, ${n(stock)}, ${q(v.status)});`,
    );
  }
  out.push("");
}

out.push(
  "insert into public.site_settings (id, current_drop_id, next_drop_id) values (1, (select id from public.drops where external_ref = 'drp_001'), (select id from public.drops where external_ref = 'drp_002'));",
  "",
);

const target = path.resolve(__dirname, "..", "supabase", "seed.sql");
writeFileSync(target, out.join("\n"));
console.log(`Semilla escrita en ${path.relative(process.cwd(), target)} (${out.length} líneas).`);
