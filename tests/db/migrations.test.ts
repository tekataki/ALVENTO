/**
 * Prueba local de las migraciones de Supabase con PGlite (Postgres en WASM).
 * Emula los roles de Supabase (anon, authenticated, service_role) y sus privilegios
 * por defecto, aplica migraciones + semilla y verifica RLS y el contrato de pedidos.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mapSupabaseRows, type DropRow, type ProductRow, type SettingsRow } from "@/lib/catalog/supabase-source";

const root = path.resolve(__dirname, "..", "..");
const migrationsDir = path.join(root, "supabase", "migrations");
let db: PGlite;

async function asRole<T>(role: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

beforeAll(async () => {
  db = await PGlite.create();
  // Lo que Supabase trae de fábrica: roles y privilegios amplios por defecto en public.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  `);
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(migrationsDir, file), "utf8"));
  }
  await db.exec(readFileSync(path.join(root, "supabase", "seed.sql"), "utf8"));
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("migraciones + semilla", () => {
  it("carga drops, prendas, colores y variantes de la muestra", async () => {
    const { rows } = await db.query<{ n: number }>(
      "select (select count(*) from drops)::int + (select count(*) from products)::int * 100 + (select count(*) from variants)::int * 10000 as n",
    );
    // 2 drops, 6 prendas, 32 variantes
    expect(rows[0]!.n).toBe(2 + 600 + 320000);
  });
});

describe("RLS para la llave pública (anon)", () => {
  it("solo ve prendas publicadas y variantes activas", async () => {
    await db.exec("update products set status = 'draft' where external_ref = 'prd_pants_estructura_01'");
    await db.exec("update variants set status = 'hidden' where external_ref = 'prd_hoodie_estructura_01__negro__xl'");
    const result = await asRole("anon", async () => {
      const products = await db.query<{ external_ref: string }>("select external_ref from products order by sort_order");
      const variants = await db.query<{ n: number }>("select count(*)::int as n from variants");
      const colors = await db.query<{ n: number }>("select count(*)::int as n from product_colors");
      return { products: products.rows.map((r) => r.external_ref), variants: variants.rows[0]!.n, colors: colors.rows[0]!.n };
    });
    expect(result.products).toEqual(["prd_hoodie_estructura_01", "prd_sudadera_orbita", "prd_chaqueta_piloto", "prd_playera_hierro", "prd_hoodie_norte"]);
    expect(result.variants).toBe(7 + 16); // 8 del hoodie menos la oculta, y las 16 del Drop 002
    expect(result.colors).toBe(2 + 4);
    await db.exec("update products set status = 'published' where external_ref = 'prd_pants_estructura_01'");
    await db.exec("update variants set status = 'active' where external_ref = 'prd_hoodie_estructura_01__negro__xl'");
  });

  it("no ve drops en borrador", async () => {
    await db.exec("update drops set status = 'draft' where external_ref = 'drp_002'");
    const refs = await asRole("anon", async () => (await db.query<{ external_ref: string }>("select external_ref from drops")).rows);
    expect(refs.map((r) => r.external_ref)).toEqual(["drp_001"]);
    await db.exec("update drops set status = 'announced' where external_ref = 'drp_002'");
  });

  it("no puede escribir en el catálogo", async () => {
    await expect(asRole("anon", () => db.exec("update products set price_cents = 1"))).rejects.toThrow(/permission denied/);
    await expect(
      asRole("anon", () => db.exec("insert into drops (slug, code, sequence) values ('x', 'X', 99)")),
    ).rejects.toThrow(/permission denied/);
  });

  it("no puede leer pedidos ni crear solicitudes", async () => {
    await expect(asRole("anon", () => db.query("select * from order_requests"))).rejects.toThrow(/permission denied/);
    await expect(
      asRole("anon", () => db.query("select create_order_request('ALV-ABCDEF', 'copy', '[]'::jsonb)")),
    ).rejects.toThrow(/permission denied/);
  });

  it("un WhatsApp sin confirmar no puede guardarse", async () => {
    await expect(
      db.exec("update site_settings set whatsapp_phone = '5215512345678', whatsapp_status = 'unconfirmed' where id = 1"),
    ).rejects.toThrow(/site_settings_phone_confirmed/);
  });
});

describe("adaptador Supabase sobre filas reales", () => {
  it("mapea lo que devuelve la base al modelo de la tienda", async () => {
    const drops = (await db.query<DropRow>("select * from drops")).rows;
    const products = (
      await db.query<ProductRow>(`
        select p.*,
          (select coalesce(json_agg(c order by c.sort_order), '[]') from product_colors c where c.product_id = p.id) as product_colors,
          (select coalesce(json_agg(v), '[]') from variants v where v.product_id = p.id) as variants
        from products p where p.status = 'published'`)
    ).rows;
    const settings = (await db.query<SettingsRow>("select * from site_settings")).rows[0] ?? null;
    const catalog = mapSupabaseRows({ drops, products, settings });
    const hoodie = catalog.products.find((p) => p.id === "prd_hoodie_estructura_01")!;
    expect(hoodie.variants.find((v) => v.sku === "D1-HOODIEES-NEG-M")).toMatchObject({ colorId: "negro", stock: 2 });
    expect(catalog.drops.map((d) => d.id)).toEqual(["drp_001", "drp_002"]);
    expect(catalog.settings.currentDropId).toBe("drp_001");
  });
});

describe("create_order_request (servidor)", () => {
  it("rechaza precios sin confirmar", async () => {
    await expect(
      asRole("service_role", () =>
        db.query("select * from create_order_request('ALV-ABCDE2', 'copy', $1::jsonb)", [
          JSON.stringify([{ variantId: "prd_hoodie_estructura_01__negro__m", quantity: 1 }]),
        ]),
      ),
    ).rejects.toThrow(/Precio sin confirmar/);
  });

  it("vuelve a resolver precio y existencias en la base", async () => {
    await db.exec("update products set price_status = 'confirmed' where external_ref = 'prd_hoodie_estructura_01'");
    const { rows } = await asRole("service_role", () =>
      db.query<{ units: number; subtotal_cents: number; total_cents: number | null; status: string }>(
        "select units, subtotal_cents, total_cents, status from create_order_request('ALV-ABCDE3', 'whatsapp', $1::jsonb)",
        [
          JSON.stringify([
            // El precio que mande el navegador se ignora.
            { variantId: "prd_hoodie_estructura_01__negro__m", quantity: 2, unitPriceCents: 1 },
            { variantId: "prd_hoodie_estructura_01__gris-jaspe__l", quantity: 1 },
          ]),
        ],
      ),
    );
    expect(rows[0]).toEqual({ units: 3, subtotal_cents: 387000, total_cents: null, status: "requested" });
    const lines = await db.query<{ sku: string; line_total_cents: number }>(
      "select sku, line_total_cents from order_request_lines l join order_requests o on o.id = l.order_id where o.reference = 'ALV-ABCDE3' order by sku",
    );
    expect(lines.rows).toEqual([
      { sku: "D1-HOODIEES-GRI-L", line_total_cents: 129000 },
      { sku: "D1-HOODIEES-NEG-M", line_total_cents: 258000 },
    ]);
  });

  it("rechaza cantidades por encima del stock y deshace la solicitud", async () => {
    await expect(
      asRole("service_role", () =>
        db.query("select * from create_order_request('ALV-ABCDE4', 'copy', $1::jsonb)", [
          JSON.stringify([{ variantId: "prd_hoodie_estructura_01__gris-jaspe__m", quantity: 3 }]),
        ]),
      ),
    ).rejects.toThrow(/Sin existencias suficientes/);
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from order_requests where reference = 'ALV-ABCDE4'");
    expect(rows[0]!.n).toBe(0);
  });
});
