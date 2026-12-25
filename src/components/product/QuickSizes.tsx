"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon } from "@/components/ui/icons";
import { checkPurchasable, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, ProductColor, Variant } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import styles from "./QuickSizes.module.css";

type Flash = { size: string; kind: "added" | "limit" | "blocked"; text: string };

interface Props {
  product: Product;
  color: ProductColor;
  /** De dónde sale volando la prenda. */
  source: () => Element | null;
  /** Renglón que confirma lo que acaba de pasar. Su lugar siempre está apartado: nada brinca. */
  feedback?: boolean;
  className?: string;
}

/**
 * Tallas de un toque: tocas la tuya y la prenda se va al carrito. Si es del próximo drop,
 * se aparta (sin precio y sin pagar nada). Una talla que ya llevas se queda con la orilla marcada.
 */
export function QuickSizes({ product, color, source, feedback = true, className }: Props) {
  const { catalog, allowReference, addToCart, lines } = useStore();
  const timer = useRef<number | undefined>(undefined);
  const [flash, setFlash] = useState<Flash | null>(null);

  useEffect(() => {
    const t = timer;
    return () => window.clearTimeout(t.current);
  }, []);

  const show = (next: Flash) => {
    window.clearTimeout(timer.current);
    setFlash(next);
    timer.current = window.setTimeout(() => setFlash(null), next.kind === "added" ? 1900 : 2800);
  };

  const add = (variant: Variant) => {
    const from = source();
    const result = addToCart(variant.id, 1);
    if (result.ok) {
      void flyToCart(from);
      show({ size: variant.size, kind: "added", text: `${variant.size} en tu carrito` });
    } else if (result.reason === "limit") {
      show({ size: variant.size, kind: "limit", text: `Ya no hay más en ${variant.size}` });
    } else {
      show({ size: variant.size, kind: "blocked", text: "No se pudo agregar" });
    }
  };

  const sizes = variantsOfColor(product, color.id).map((variant) => ({ variant, check: checkPurchasable(catalog, product, variant, allowReference) }));
  const reserve = sizes.some(({ check }) => check.ok && check.reserve);

  return (
    <div className={className} role="group" aria-label={`${reserve ? "Apartar" : "Agregar al carrito"}: ${product.name}, ${color.name}`} data-testid="quick-add">
      <div className={styles.sizes}>
        {sizes.map(({ variant: v, check }) => {
          const mine = flash?.size === v.size ? flash.kind : undefined;
          return (
            <button
              key={v.id}
              type="button"
              className={styles.size}
              disabled={!check.ok}
              data-flash={mine}
              data-mine={lines.some((l) => l.variantId === v.id) ? "" : undefined}
              aria-label={!check.ok ? `Talla ${v.size}, agotada` : reserve ? `Apartar talla ${v.size}` : `Agregar talla ${v.size} al carrito`}
              data-testid={`card-size-${v.size}`}
              onClick={() => add(v)}
            >
              <span className={styles.letter}>{v.size}</span>
              {mine === "added" ? <CheckIcon size={19} className={styles.check} /> : null}
            </button>
          );
        })}
      </div>
      {feedback ? (
        <p className={styles.feedback} data-kind={flash?.kind} aria-hidden="true">
          {flash ? <span key={flash.text}>{flash.text}</span> : null}
        </p>
      ) : null}
    </div>
  );
}
