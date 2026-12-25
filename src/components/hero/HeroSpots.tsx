"use client";

import type { CSSProperties } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { PlusIcon } from "@/components/ui/icons";
import { colorOf, priceOf, productById } from "@/lib/catalog/queries";
import { formatMXN } from "@/lib/money";
import { HERO_SPOTS } from "./spots";
import styles from "./Hero.module.css";

/**
 * Puntos sobre la ropa del hero: tocas la prenda y se abre para elegir talla.
 * Solo aparecen las que están publicadas en el catálogo.
 */
export function HeroSpots() {
  const { catalog, allowReference, openQuickView } = useStore();

  return (
    <div className={styles.spots} data-hero-spots>
      {HERO_SPOTS.map((spot) => {
        const product = productById(catalog, spot.productId);
        if (!product || product.status !== "published") return null;
        const color = colorOf(product, spot.colorId);
        const price = priceOf(product, null, allowReference);
        const text = price.cents !== null ? formatMXN(price.cents) : "Ver talla";
        const style = {
          "--hx": spot.h ? `${spot.h.x}%` : undefined,
          "--hy": spot.h ? `${spot.h.y}%` : undefined,
          "--vx": spot.v ? `${spot.v.x}%` : undefined,
          "--vy": spot.v ? `${spot.v.y}%` : undefined,
        } as CSSProperties;
        return (
          <button
            key={`${spot.productId}-${spot.colorId}`}
            type="button"
            className={styles.spot}
            style={style}
            data-h={spot.h ? "" : undefined}
            data-v={spot.v ? "" : undefined}
            data-side={spot.v && spot.v.x > 50 ? "izq" : "der"}
            aria-haspopup="dialog"
            aria-label={`${spot.label}, ${text}. Abrir para elegir talla`}
            data-testid="hero-spot"
            onClick={(e) => openQuickView({ productId: product.id, colorId: color.id }, e.currentTarget)}
          >
            <span className={styles.spotDot}>
              <PlusIcon size={19} />
            </span>
            <span className={styles.spotTag}>
              <span>{spot.label}</span>
              <strong>{text}</strong>
            </span>
          </button>
        );
      })}
    </div>
  );
}
