/** Importes en centavos MXN, formateados con es-MX. */

const whole = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const withCents = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 129000 → "$1,290" · 129050 → "$1,290.50". */
export function formatMXN(cents: number): string {
  if (!Number.isFinite(cents)) throw new TypeError("Importe inválido");
  const rounded = Math.round(cents);
  const text = (rounded % 100 === 0 ? whole : withCents).format(rounded / 100);
  return text.replace(/ /g, " ");
}

/** Versión con moneda explícita para resúmenes: "$1,290 MXN". */
export function formatMXNLabel(cents: number): string {
  return `${formatMXN(cents)} MXN`;
}

/** Suma segura de enteros en centavos. */
export function sumCents(values: number[]): number {
  return values.reduce((acc, v) => acc + Math.round(v), 0);
}
