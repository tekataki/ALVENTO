"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon } from "@/components/ui/icons";
import { availabilityOf, soldOutLabel, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, ProductColor, Variant } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import styles from "./QuickSizes.module.css";

type Flash = { size: string; kind: "added" | "limit" | "blocked"; text: string };

interface Props {
  product: Product;
  color: ProductColor;
  /** De dónde sale volando la prenda. */
  source: () => Element | null;
  /** Renglón de ayuda arriba de las tallas: "Toca tu talla" o cuáles se agotaron. */
  hint?: boolean;
  className?: string;
}

/** Tallas que compran de un toque: tocas la tuya y la prenda se va al carrito. */
export function QuickSizes({ product, color, source, hint = false, className }: Props) {
  const { addToCart } = useStore();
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
      show({ size: variant.size, kind: "added", text: `Talla ${variant.size}, en tu carrito` });
    } else if (result.reason === "limit") {
      show({ size: variant.size, kind: "limit", text: `Ya no hay más en ${variant.size}` });
    } else {
      show({ size: variant.size, kind: "blocked", text: "No se pudo agregar" });
    }
  };

  const variants = variantsOfColor(product, color.id);
  const idle = soldOutLabel(variants) || "Toca tu talla";

  return (
    <div className={className} role="group" aria-label={`Agregar al carrito: ${product.name}, ${color.name}`} data-testid="quick-add">
      {hint ? (
        <p className={styles.hint} data-flash={flash?.kind} aria-hidden="true">
          <span key={flash?.text ?? "idle"}>{flash?.text ?? idle}</span>
        </p>
      ) : null}
      <div className={styles.sizes}>
        {variants.map((v) => {
          const state = availabilityOf(v);
          const disabled = state === "sold_out" || state === "unavailable";
          const mine = flash?.size === v.size ? flash.kind : undefined;
          return (
            <button
              key={v.id}
              type="button"
              className={styles.size}
              disabled={disabled}
              data-flash={mine}
              aria-label={disabled ? `Talla ${v.size}, agotada` : `Agregar talla ${v.size} al carrito`}
              data-testid={`card-size-${v.size}`}
              onClick={() => add(v)}
            >
              {mine === "added" ? <CheckIcon size={19} /> : v.size}
            </button>
          );
        })}
      </div>
    </div>
  );
}
