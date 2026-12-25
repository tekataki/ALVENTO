/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  CANALES, REDES Y POLÍTICAS DE ALVENTO
 *  Edita este archivo (o las variables de entorno indicadas) para cambiarlos.
 *  Lo que no esté confirmado se queda en `null` / "unconfirmed" y la tienda
 *  muestra su estado pendiente en lugar de inventarlo.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import type { SiteSettings } from "@/lib/catalog/types";

const env = (key: string) => {
  const value = process.env[key];
  return value && value.trim() ? value.trim() : null;
};

/** Normaliza un teléfono a dígitos E.164 sin "+" (formato de wa.me). */
export function normalizeWhatsAppPhone(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D+/g, "");
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/** WhatsApp oficial de ventas (confirmado por ALVENTO): 341 218 7008, México (+52). */
export const WHATSAPP_DEFAULT = "523412187008";

const whatsappPhone = normalizeWhatsAppPhone(env("NEXT_PUBLIC_WHATSAPP_PHONE") ?? WHATSAPP_DEFAULT);

const handle = (value: string | null, fallback: string) => (value ?? fallback).replace(/^@/, "");
const instagram = handle(env("NEXT_PUBLIC_INSTAGRAM_HANDLE"), "7_wndal1");
const tiktok = handle(env("NEXT_PUBLIC_TIKTOK_HANDLE"), "alvento.com");
const youtube = handle(env("NEXT_PUBLIC_YOUTUBE_HANDLE"), "7_wndal1");
/** Mientras la marca use la cuenta personal de Dalí, la tienda dice de quién es. */
const owner = (name: string) => (name === "7_wndal1" ? { owner: "Dalí" } : {});

export const storeConfig: SiteSettings = {
  whatsapp: {
    phone: whatsappPhone,
    // Confirmado por ALVENTO. Para desactivarlo: NEXT_PUBLIC_WHATSAPP_CONFIRMED=false.
    status: whatsappPhone && env("NEXT_PUBLIC_WHATSAPP_CONFIRMED") !== "false" ? "confirmed" : "unconfirmed",
  },
  social: {
    // Redes oficiales confirmadas por ALVENTO.
    instagram: { handle: `@${instagram}`, url: `https://www.instagram.com/${instagram}/`, ...owner(instagram) },
    tiktok: { handle: `@${tiktok}`, url: `https://www.tiktok.com/@${tiktok}` },
    youtube: { handle: `@${youtube}`, url: `https://www.youtube.com/@${youtube}`, ...owner(youtube) },
  },
  contactEmail: env("NEXT_PUBLIC_CONTACT_EMAIL"),
  shipping: {
    status: "unconfirmed",
    summary: "El costo y los tiempos de envío se confirman contigo por WhatsApp antes de pagar.",
  },
  returns: {
    status: "unconfirmed",
    summary: "Los cambios se coordinan por WhatsApp; la política completa se publica antes del lanzamiento.",
  },
  currentDropId: "drp_001",
  nextDropId: "drp_002",
};
