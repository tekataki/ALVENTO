/**
 * Cupones de ALVENTO.
 *
 * VIENTO15: 15 % en la primera compra al registrarse con su correo. Como el pedido es una
 * solicitud por WhatsApp, la tienda valida el cupón (y el registro) antes de cobrar.
 * Para cambiar o agregar cupones, edita PROMOS.
 */

export interface Promo {
  code: string;
  percent: number;
  label: string;
}

export const PROMOS: Record<string, Promo> = {
  VIENTO15: { code: "VIENTO15", percent: 15, label: "15 % por registrarte" },
};

export const SIGNUP_PROMO = PROMOS.VIENTO15!;

/** Normaliza lo que escribe la persona: sin espacios, en mayúsculas. */
export function normalizeCode(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

export function findPromo(raw: string | null | undefined): Promo | null {
  if (!raw) return null;
  return PROMOS[normalizeCode(raw)] ?? null;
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

/** Validación básica de correo (el servidor o la tienda confirman después). */
export function isValidEmail(value: string): boolean {
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}
