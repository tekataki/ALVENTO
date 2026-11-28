import { priceOf } from "@/lib/catalog/queries";
import type { Product, Variant } from "@/lib/catalog/types";
import { formatMXN } from "@/lib/money";

/** Texto para prendas sin precio confirmado: se piden igual y la tienda cotiza por WhatsApp. */
export const QUOTE_LABEL = "Por cotizar";

/**
 * Precio en MXN si está confirmado; en vista previa muestra la referencia señalada.
 * Sin precio: "Por cotizar" (nunca se inventa un importe).
 */
export function Price({
  product,
  variant = null,
  allowReference,
  className,
  showReference = true,
}: {
  product: Product;
  variant?: Variant | null;
  allowReference: boolean;
  className?: string;
  /** Etiqueta "Referencia" junto a un precio de vista previa. */
  showReference?: boolean;
}) {
  const price = priceOf(product, variant, allowReference);
  if (price.cents === null) {
    return (
      <span className={className} data-price="pending">
        {QUOTE_LABEL}
      </span>
    );
  }
  return (
    <span className={className} data-price={price.status}>
      <span>{formatMXN(price.cents)}</span>
      <span className="sr-only"> pesos mexicanos</span>
      {price.status === "reference" && showReference ? (
        <span className="tag" title="Precio de referencia del plan; no es definitivo" style={{ marginLeft: 8, verticalAlign: "middle" }}>
          Referencia
        </span>
      ) : null}
    </span>
  );
}
