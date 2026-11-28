import { priceOf } from "@/lib/catalog/queries";
import type { Product, Variant } from "@/lib/catalog/types";
import { formatMXN } from "@/lib/money";

/** Precio en MXN si está confirmado; en vista previa muestra la referencia señalada. */
export function Price({
  product,
  variant = null,
  allowReference,
  className,
}: {
  product: Product;
  variant?: Variant | null;
  allowReference: boolean;
  className?: string;
}) {
  const price = priceOf(product, variant, allowReference);
  if (price.cents === null) {
    return (
      <span className={className} data-price="pending">
        Precio por confirmar
      </span>
    );
  }
  return (
    <span className={className} data-price={price.status}>
      <span>{formatMXN(price.cents)}</span>
      <span className="sr-only"> pesos mexicanos</span>
      {price.status === "reference" ? (
        <span className="tag" title="Precio de referencia del plan; no es definitivo" style={{ marginLeft: 8, verticalAlign: "middle" }}>
          Referencia
        </span>
      ) : null}
    </span>
  );
}
