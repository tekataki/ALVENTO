/**
 * Migración 0003 (comunidad) en PGlite: registro de correos insert-only para la llave
 * pública y canal de YouTube en los ajustes. Emula los roles de Supabase igual que
 * tests/db/migrations.test.ts.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mapSupabaseRows, type SettingsRow } from "@/lib/catalog/supabase-source";
import { isValidEmail } from "@/lib/checkout/promo";
import { normalizeEmail } from "@/lib/newsletter";

const root = path.resolve(__dirname, "..", "..");
const migrationsDir = path.join(root, "supabase", "migrations");
const COMUNIDAD = "20261127000003_comunidad.sql";
let db: PGlite;

async function asRole<T>(role: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

const insertAs = (role: string, email: string, consent: boolean | null = true, source = "home") =>
  asRole(role, () =>
    db.query("insert into public.newsletter_subscribers (email, consent, source) values ($1, $2, $3)", [email, consent, source]),
  );

const countByEmail = async (email: string) =>
  (await db.query<{ n: number }>("select count(*)::int as n from public.newsletter_subscribers where email = $1", [email])).rows[0]!.n;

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
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  expect(files.slice(0, 3)).toEqual(["20261127000001_catalogo.sql", "20261127000002_solicitudes.sql", COMUNIDAD]);
  for (const file of files) {
    await db.exec(readFileSync(path.join(migrationsDir, file), "utf8"));
  }
  await db.exec(readFileSync(path.join(root, "supabase", "seed.sql"), "utf8"));
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("newsletter_subscribers · llave pública (anon)", () => {
  it("puede registrarse con consentimiento; la base pone id, fecha y origen", async () => {
    await insertAs("anon", "hola@alvento.mx");
    await asRole("anon", () =>
      db.query("insert into public.newsletter_subscribers (email, consent) values ('sinorigen@alvento.mx', true)"),
    );
    const { rows } = await db.query<{ email: string; consent: boolean; source: string; has_id: boolean; has_date: boolean }>(
      `select email, consent, source, id is not null as has_id, created_at is not null as has_date
         from public.newsletter_subscribers where email in ('hola@alvento.mx', 'sinorigen@alvento.mx') order by email`,
    );
    expect(rows).toEqual([
      { email: "hola@alvento.mx", consent: true, source: "home", has_id: true, has_date: true },
      { email: "sinorigen@alvento.mx", consent: true, source: "web", has_id: true, has_date: true },
    ]);
  });

  it("authenticated tiene el mismo permiso de solo insertar", async () => {
    await insertAs("authenticated", "sesion@alvento.mx");
    expect(await countByEmail("sesion@alvento.mx")).toBe(1);
    await expect(asRole("authenticated", () => db.query("select email from public.newsletter_subscribers"))).rejects.toThrow(
      /permission denied/,
    );
  });

  it("no puede leer, contar, cambiar ni borrar la lista", async () => {
    for (const sql of [
      "select * from public.newsletter_subscribers",
      "select count(*) from public.newsletter_subscribers",
      "update public.newsletter_subscribers set source = 'x'",
      "delete from public.newsletter_subscribers",
    ]) {
      await expect(asRole("anon", () => db.query(sql))).rejects.toThrow(/permission denied/);
    }
    expect(await countByEmail("hola@alvento.mx")).toBe(1);
  });

  it("acepta la inserción tal como la arma PostgREST cuando la tienda no pide la fila", async () => {
    // supabase-js sin .select() pide return=minimal: PostgREST inserta con `RETURNING 1`
    // dentro de un CTE. No lee columnas, así que no necesita select ni política de lectura.
    const { rows } = await asRole("anon", () =>
      db.query<{ n: number }>(
        `with pgrst_source as (
           insert into public.newsletter_subscribers (email, consent, source)
           select r.email, r.consent, r.source
             from json_to_record($1::json) as r(email text, consent boolean, source text)
           returning 1
         )
         select count(*)::int as n from pgrst_source`,
        [JSON.stringify({ email: "postgrest@alvento.mx", consent: true, source: "home" })],
      ),
    );
    expect(rows[0]!.n).toBe(1);
    expect(await countByEmail("postgrest@alvento.mx")).toBe(1);
  });

  it("no puede pedir la fila de vuelta (por eso la tienda inserta sin select)", async () => {
    await expect(
      asRole("anon", () =>
        db.query("insert into public.newsletter_subscribers (email, consent) values ('devuelta@alvento.mx', true) returning id"),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("solo escribe email, consent y source", async () => {
    await expect(
      asRole("anon", () =>
        db.query("insert into public.newsletter_subscribers (email, consent, created_at) values ('fecha@alvento.mx', true, now())"),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      asRole("anon", () =>
        db.query("insert into public.newsletter_subscribers (id, email, consent) values (gen_random_uuid(), 'id@alvento.mx', true)"),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("un correo repetido da 23505 (la tienda lo trata como éxito) y no duplica", async () => {
    await expect(insertAs("anon", "hola@alvento.mx")).rejects.toMatchObject({ code: "23505" });
    expect(await countByEmail("hola@alvento.mx")).toBe(1);
  });

  it("sin consentimiento no hay registro", async () => {
    await expect(insertAs("anon", "sin-ok@alvento.mx", false)).rejects.toThrow(/row-level security/);
    await expect(insertAs("anon", "sin-ok@alvento.mx", null)).rejects.toThrow(/row-level security/);
    // Ni siquiera la llave de servicio puede saltarse la restricción de la tabla.
    await expect(insertAs("service_role", "sin-ok@alvento.mx", false)).rejects.toMatchObject({
      code: "23514",
      constraint: "newsletter_subscribers_consent_check",
    });
    expect(await countByEmail("sin-ok@alvento.mx")).toBe(0);
  });
});

describe("newsletter_subscribers · formato del correo", () => {
  it("lo que la tienda acepta, la base lo acepta (normalizado)", async () => {
    for (const raw of ["a@b.co", "  Mixto@Correo.MX ", "nombre.apellido+drop@correo.com.mx", "ñandú@correo.mx"]) {
      const email = normalizeEmail(raw);
      expect(isValidEmail(email), raw).toBe(true);
      await insertAs("anon", email);
      expect(await countByEmail(email)).toBe(1);
    }
  });

  it("rechaza mayúsculas, formatos rotos, espacios y correos de más de 254 caracteres", async () => {
    for (const email of ["Hola@Alvento.mx", "hola@alvento", "hola@alvento.m", "ho la@alvento.mx", "@alvento.mx", `${"a".repeat(250)}@b.mx`]) {
      await expect(insertAs("service_role", email), email).rejects.toMatchObject({
        code: "23514",
        constraint: "newsletter_subscribers_email_check",
      });
    }
  });

  it("el origen es corto (≤ 40)", async () => {
    await expect(insertAs("anon", "largo@alvento.mx", true, "x".repeat(41))).rejects.toThrow(/newsletter_subscribers_source_check/);
    await insertAs("anon", "justo@alvento.mx", true, "x".repeat(40));
    expect(await countByEmail("justo@alvento.mx")).toBe(1);
  });

  it("service_role administra la lista (lectura completa)", async () => {
    const { rows } = await asRole("service_role", () =>
      db.query<{ n: number }>("select count(*)::int as n from public.newsletter_subscribers where consent"),
    );
    expect(rows[0]!.n).toBeGreaterThanOrEqual(7);
  });
});

describe("site_settings.youtube_handle", () => {
  it("es pública y mapea a la red de YouTube en mapSupabaseRows", async () => {
    await db.exec(
      "update public.site_settings set instagram_handle = '7_wndal1', tiktok_handle = '@alvento.com', youtube_handle = '@7_wndal1' where id = 1",
    );
    const settings = await asRole("anon", async () => (await db.query<SettingsRow>("select * from public.site_settings")).rows[0] ?? null);
    expect(settings?.youtube_handle).toBe("@7_wndal1");
    const { social } = mapSupabaseRows({ drops: [], products: [], settings }).settings;
    expect(social).toEqual({
      instagram: { handle: "@7_wndal1", url: "https://www.instagram.com/7_wndal1/" },
      tiktok: { handle: "@alvento.com", url: "https://www.tiktok.com/@alvento.com" },
      youtube: { handle: "@7_wndal1", url: "https://www.youtube.com/@7_wndal1" },
    });
  });

  it("sin handle no se muestra la red", async () => {
    await db.exec("update public.site_settings set youtube_handle = null where id = 1");
    const settings = (await db.query<SettingsRow>("select * from public.site_settings")).rows[0] ?? null;
    expect(mapSupabaseRows({ drops: [], products: [], settings }).settings.social.youtube).toBeNull();
  });
});
