/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  CANALES, REDES Y POLÍTICAS DE ALVENTO
 *  Edita este archivo (o las variables de entorno indicadas) antes de lanzar.
 *  Todo lo que no esté confirmado se queda en `null` / "unconfirmed" y la tienda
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

const whatsappPhone = normalizeWhatsAppPhone(env("NEXT_PUBLIC_WHATSAPP_PHONE"));

export const storeConfig: SiteSettings = {
  whatsapp: {
    // Número oficial de ventas. Solo se abre WhatsApp si además está confirmado.
    phone: whatsappPhone,
    status: whatsappPhone && env("NEXT_PUBLIC_WHATSAPP_CONFIRMED") === "true" ? "confirmed" : "unconfirmed",
  },
  social: {
    // El historial menciona @7_WNDAL1 como candidato de Instagram, sin confirmación.
    // Cuando sea oficial: NEXT_PUBLIC_INSTAGRAM_HANDLE=7_WNDAL1
    instagram: env("NEXT_PUBLIC_INSTAGRAM_HANDLE")
      ? {
          handle: `@${env("NEXT_PUBLIC_INSTAGRAM_HANDLE")!.replace(/^@/, "")}`,
          url: `https://www.instagram.com/${env("NEXT_PUBLIC_INSTAGRAM_HANDLE")!.replace(/^@/, "")}/`,
        }
      : null,
    tiktok: env("NEXT_PUBLIC_TIKTOK_HANDLE")
      ? {
          handle: `@${env("NEXT_PUBLIC_TIKTOK_HANDLE")!.replace(/^@/, "")}`,
          url: `https://www.tiktok.com/@${env("NEXT_PUBLIC_TIKTOK_HANDLE")!.replace(/^@/, "")}`,
        }
      : null,
  },
  contactEmail: env("NEXT_PUBLIC_CONTACT_EMAIL"),
  shipping: {
    status: "unconfirmed",
    summary: "El costo y los tiempos de envío se confirman contigo antes de pagar.",
  },
  returns: {
    status: "unconfirmed",
    summary: "La política de cambios se publica antes del lanzamiento.",
  },
  currentDropId: "drp_001",
  nextDropId: "drp_002",
};
