/**
 * Canales de ALVENTO para registro, contacto y pie: WhatsApp y redes oficiales.
 * Todo sale de `catalog.settings` (store.config o Supabase): si un canal no está
 * confirmado, no se muestra. Puro: sirve en componentes de servidor y de cliente.
 */
import { InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/ui/icons";
import type { SiteSettings } from "@/lib/catalog/types";
import { whatsappLink } from "@/lib/checkout/whatsapp";

export type SocialId = "instagram" | "tiktok" | "youtube";

export interface SocialChannel {
  id: SocialId;
  label: string;
  handle: string;
  url: string;
  /** Invitación corta para la tarjeta de contacto. */
  verb: string;
  Icon: typeof InstagramIcon;
}

const SOCIAL_META: Record<SocialId, { label: string; verb: string; Icon: typeof InstagramIcon }> = {
  instagram: { label: "Instagram", verb: "Síguenos", Icon: InstagramIcon },
  tiktok: { label: "TikTok", verb: "Muévete con nosotros", Icon: TikTokIcon },
  youtube: { label: "YouTube", verb: "Mira los videos", Icon: YouTubeIcon },
};

/** Redes confirmadas en el orden de la marca (las que vengan en null se omiten). */
export function socialChannels(social: SiteSettings["social"]): SocialChannel[] {
  return (Object.keys(SOCIAL_META) as SocialId[]).flatMap((id) => {
    const entry = social[id];
    if (!entry) return [];
    const meta = SOCIAL_META[id];
    return [{ id, ...meta, label: entry.owner ? `${meta.label} de ${entry.owner}` : meta.label, handle: entry.handle, url: entry.url }];
  });
}

/** Saludo para abrir el chat desde contacto o el pie. */
export const CONTACT_GREETING = "Hola, ALVENTO 👋 Tengo una duda.";

/** Número de WhatsApp solo si ALVENTO lo confirmó (formato wa.me). */
export function confirmedWhatsApp(settings: SiteSettings): string | null {
  return settings.whatsapp.status === "confirmed" ? settings.whatsapp.phone : null;
}

/** Enlace de WhatsApp con un mensaje, o null si no hay número confirmado. */
export function whatsappHref(settings: SiteSettings, message = CONTACT_GREETING): string | null {
  return whatsappLink(confirmedWhatsApp(settings), message);
}

/**
 * Cómo se lee el número: México (52 + 10 dígitos, también el antiguo 521) en grupos
 * 3-3-4 → "341 218 7008". Otros países: "+código número".
 */
export function formatWhatsAppDisplay(phone: string): string {
  const mx = /^52(?:1)?(\d{10})$/.exec(phone);
  if (mx) {
    const d = mx[1]!;
    return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  }
  return `+${phone}`;
}
