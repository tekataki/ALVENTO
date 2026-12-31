/**
 * Registro de correos para el código de bienvenida (SIGNUP_PROMO, para la primera compra).
 *
 * - Valida formato (isValidEmail) y consentimiento antes de tocar la red.
 * - Con Supabase configurado (readSupabaseEnv) inserta en `newsletter_subscribers` con la
 *   llave pública. La tabla es insert-only (RLS, migración 0003): no se pide la fila de
 *   vuelta y un correo repetido (23505) cuenta como registro hecho, sin revelar nada.
 * - Sin Supabase devuelve `{ ok: true, stored: false }`: la interfaz ofrece confirmar el
 *   registro por WhatsApp (un mensaje que envía la propia persona).
 *
 * El correo nunca se guarda en el navegador (ni localStorage ni sessionStorage): vive
 * solo en memoria mientras dura el registro.
 */
import { isValidEmail, SIGNUP_PROMO, type Promo } from "@/lib/checkout/promo";

export type SubscribeError = "invalid" | "consent" | "network";

export type SubscribeResult = { ok: true; stored: boolean } | { ok: false; error: SubscribeError };

export interface SubscribeInput {
  email: string;
  consent: boolean;
  /** Dónde se registró: "home", "drop", "footer"… (minúsculas, máx. 40). */
  source?: string;
}

/** Fila que se inserta: solo las columnas que la llave pública puede escribir. */
export interface SubscriberRow {
  email: string;
  consent: true;
  source: string;
}

export interface InsertError {
  code?: string | null;
  message?: string;
}

/** Lo único que el registro necesita de la base (se inyecta en pruebas). */
export interface NewsletterClient {
  insert(row: SubscriberRow, signal: AbortSignal): PromiseLike<{ error: InsertError | null }>;
}

export interface SubscribeOptions {
  /** Cliente a usar; `null` = sin base. Por omisión se crea con readSupabaseEnv(). */
  client?: NewsletterClient | null;
  /** Tiempo máximo de espera de la base (ms). */
  timeoutMs?: number;
}

export const NEWSLETTER_TABLE = "newsletter_subscribers";
/** unique_violation de Postgres: el correo ya estaba registrado. */
const UNIQUE_VIOLATION = "23505";
const DEFAULT_TIMEOUT_MS = 12_000;

/** Como se guarda: sin espacios alrededor y en minúsculas (lo exige la base). */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Origen corto y seguro para la columna `source` (≤ 40, [a-z0-9_-]). */
export function normalizeSource(raw: string | undefined): string {
  const clean = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return clean || "web";
}

/** Mensaje para confirmar el registro por WhatsApp (lo envía la persona desde su chat). */
export function signupWhatsAppMessage(email: string, promo: Promo = SIGNUP_PROMO): string {
  return `Hola, ALVENTO 👋 Me registro con el correo ${normalizeEmail(email)} para mi ${promo.percent} % (${promo.code}).`;
}

/** Cliente de Supabase solo si el sitio lo tiene configurado (se descarga bajo demanda). */
async function supabaseClient(): Promise<NewsletterClient | null> {
  // Sin URL ni siquiera se descarga el cliente: la tienda estática no lo necesita.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) return null;
  const { createPublicClient, readSupabaseEnv } = await import("@/lib/catalog/supabase-source");
  const env = readSupabaseEnv();
  if (!env) return null;
  const supabase = createPublicClient(env);
  return {
    // Sin .select(): la llave pública no puede leer la tabla (y no lo necesita).
    insert: (row, signal) => supabase.from(NEWSLETTER_TABLE).insert(row).abortSignal(signal),
  };
}

/** Registra el correo. Nunca lanza: devuelve un resultado que la interfaz sabe contar. */
export async function subscribe(input: SubscribeInput, options: SubscribeOptions = {}): Promise<SubscribeResult> {
  const email = normalizeEmail(input.email ?? "");
  if (!isValidEmail(email)) return { ok: false, error: "invalid" };
  if (input.consent !== true) return { ok: false, error: "consent" };
  const row: SubscriberRow = { email, consent: true, source: normalizeSource(input.source) };

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const client = options.client !== undefined ? options.client : await supabaseClient();
    if (!client) return { ok: true, stored: false };

    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("timeout"));
      }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    });
    const { error } = await Promise.race([client.insert(row, controller.signal), timeout]);
    if (!error || error.code === UNIQUE_VIOLATION) return { ok: true, stored: true };
    return { ok: false, error: "network" };
  } catch {
    return { ok: false, error: "network" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
