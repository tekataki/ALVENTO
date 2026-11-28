/**
 * Registro de correos (src/lib/newsletter.ts) sin red: el cliente de la base se inyecta
 * y la rama sin Supabase se prueba vaciando las variables de entorno.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  normalizeEmail,
  normalizeSource,
  signupWhatsAppMessage,
  subscribe,
  type InsertError,
  type NewsletterClient,
  type SubscriberRow,
} from "@/lib/newsletter";

function fakeClient(outcome: { error: InsertError | null } | Error) {
  const rows: SubscriberRow[] = [];
  const client: NewsletterClient = {
    insert(row) {
      rows.push(row);
      return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
    },
  };
  return { client, rows };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("subscribe · validación (antes de tocar la red)", () => {
  it("rechaza correos con formato inválido", async () => {
    const { client, rows } = fakeClient({ error: null });
    for (const email of ["", "   ", "hola", "hola@alvento", "hola @alvento.mx", "@alvento.mx", "hola@.mx"]) {
      expect(await subscribe({ email, consent: true, source: "home" }, { client })).toEqual({ ok: false, error: "invalid" });
    }
    expect(rows).toHaveLength(0);
  });

  it("exige el consentimiento explícito", async () => {
    const { client, rows } = fakeClient({ error: null });
    expect(await subscribe({ email: "hola@alvento.mx", consent: false, source: "home" }, { client })).toEqual({
      ok: false,
      error: "consent",
    });
    expect(rows).toHaveLength(0);
  });
});

describe("subscribe · sin Supabase", () => {
  it("sin URL no guarda nada y lo dice (stored: false)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(await subscribe({ email: "hola@alvento.mx", consent: true, source: "home" })).toEqual({ ok: true, stored: false });
  });

  it("con URL pero sin llave pública tampoco intenta la red", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(await subscribe({ email: "hola@alvento.mx", consent: true, source: "home" })).toEqual({ ok: true, stored: false });
  });

  it("un cliente nulo equivale a no tener base", async () => {
    expect(await subscribe({ email: "hola@alvento.mx", consent: true }, { client: null })).toEqual({ ok: true, stored: false });
  });
});

describe("subscribe · con la base", () => {
  it("inserta el correo normalizado, con consentimiento y origen", async () => {
    const { client, rows } = fakeClient({ error: null });
    expect(await subscribe({ email: "  Hola@Alvento.MX ", consent: true, source: "home" }, { client })).toEqual({
      ok: true,
      stored: true,
    });
    expect(rows).toEqual([{ email: "hola@alvento.mx", consent: true, source: "home" }]);
  });

  it("un correo repetido (23505) cuenta como registro, sin error", async () => {
    const { client } = fakeClient({ error: { code: "23505", message: "duplicate key value violates unique constraint" } });
    expect(await subscribe({ email: "hola@alvento.mx", consent: true, source: "home" }, { client })).toEqual({
      ok: true,
      stored: true,
    });
  });

  it("cualquier otro error de la base se reporta como network", async () => {
    for (const error of [{ code: "42501", message: "permission denied" }, { code: "PGRST205" }, { message: "TypeError: Failed to fetch" }]) {
      const { client } = fakeClient({ error });
      expect(await subscribe({ email: "hola@alvento.mx", consent: true }, { client })).toEqual({ ok: false, error: "network" });
    }
  });

  it("si el cliente lanza (sin conexión), no rompe la interfaz", async () => {
    const { client } = fakeClient(new Error("offline"));
    expect(await subscribe({ email: "hola@alvento.mx", consent: true }, { client })).toEqual({ ok: false, error: "network" });
  });

  it("se rinde si la base no responde a tiempo y cancela la petición", async () => {
    let aborted = false;
    const client: NewsletterClient = {
      insert: (_row, signal) =>
        new Promise(() => {
          signal.addEventListener("abort", () => {
            aborted = true;
          });
        }),
    };
    expect(await subscribe({ email: "hola@alvento.mx", consent: true }, { client, timeoutMs: 20 })).toEqual({
      ok: false,
      error: "network",
    });
    expect(aborted).toBe(true);
  });
});

describe("normalización y mensaje de WhatsApp", () => {
  it("normaliza correo y origen", () => {
    expect(normalizeEmail("  Hola@Alvento.MX ")).toBe("hola@alvento.mx");
    expect(normalizeSource(undefined)).toBe("web");
    expect(normalizeSource("  Home ")).toBe("home");
    expect(normalizeSource("drop 002 / próximo")).toBe("drop-002-pr-ximo");
    expect(normalizeSource("x".repeat(60))).toHaveLength(40);
    expect(normalizeSource("***")).toBe("web");
  });

  it("arma el mensaje de confirmación con el correo y el cupón", () => {
    expect(signupWhatsAppMessage(" Hola@Alvento.mx ")).toBe(
      "Hola, ALVENTO 👋 Me registro con el correo hola@alvento.mx para mi 15 % (VIENTO15).",
    );
  });
});
