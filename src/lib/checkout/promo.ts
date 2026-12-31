/**
 * Códigos de descuento de ALVENTO: cupones propios y códigos de atleta.
 *
 * Bienvenida: WELCOME abajo, en la primera compra al registrarse con su correo. Para cambiar el
 * descuento se cambia solo ahí: portada, carrito, barra de arriba y mensajes salen de ese renglón.
 * Atletas: cada quien trae su código en src/data/atletas.ts.
 *
 * Como el pedido es una solicitud por WhatsApp, la tienda valida el código antes de cobrar.
 * Solo se aplica un código por pedido.
 */
import { atletas } from "@/data/atletas";
import { isPreview } from "@/lib/site";

export interface Promo {
  code: string;
  percent: number;
  label: string;
  /** Código de atleta: a quién se apoya. */
  athlete?: { name: string; discipline: string };
}

/** El de bienvenida, por dejar su correo. */
const WELCOME = { code: "VIENTO10", percent: 10 };

export const SIGNUP_PROMO: Promo = { ...WELCOME, label: `${WELCOME.percent} % por registrarte` };

export const PROMOS: Record<string, Promo> = {
  [SIGNUP_PROMO.code]: SIGNUP_PROMO,
};

/** Normaliza lo que escribe la persona: sin espacios ni acentos, en mayúsculas. */
export function normalizeCode(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

/** Códigos de atleta vigentes. Los de "prueba" solo existen en la vista previa. */
export function athletePromos(preview: boolean = isPreview): Promo[] {
  return atletas
    .filter((a) => a.estado === "activo" || (preview && a.estado === "prueba"))
    .map((a) => ({
      code: normalizeCode(a.codigo),
      percent: a.descuento,
      label: `Apoyas a ${a.nombre}`,
      athlete: { name: a.nombre, discipline: a.disciplina },
    }));
}

export function findPromo(raw: string | null | undefined): Promo | null {
  if (!raw) return null;
  const code = normalizeCode(raw);
  if (!code) return null;
  return PROMOS[code] ?? athletePromos().find((p) => p.code === code) ?? null;
}

export interface AppliedDiscount {
  code: string;
  percent: number;
  label: string;
  amountCents: number;
}

/** Descuento sobre el subtotal con precio (redondeado al centavo). */
export function discountFor(code: string | null, subtotalCents: number): AppliedDiscount | null {
  const promo = findPromo(code);
  if (!promo || subtotalCents <= 0) return null;
  return {
    code: promo.code,
    percent: promo.percent,
    label: promo.label,
    amountCents: Math.round((subtotalCents * promo.percent) / 100),
  };
}

/** Parámetros de la URL que aplican un código solos: ?atleta=DALI10 (o ?codigo=). */
export const PROMO_PARAMS = ["atleta", "codigo"] as const;

/** Validación básica de correo (el servidor o la tienda confirman después). */
export function isValidEmail(value: string): boolean {
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}
