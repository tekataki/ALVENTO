"use client";

import Link from "next/link";
import { useMemo, type MouseEvent } from "react";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, EyeIcon, SparkleIcon } from "@/components/ui/icons";
import { hero } from "@/data/story";
import { priceOf, publishedProducts } from "@/lib/catalog/queries";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { SIGNUP_PROMO } from "@/lib/checkout/promo";
import { formatMXN } from "@/lib/money";
import { productHref } from "@/lib/routes";
import styles from "./CartEmpty.module.css";

const MAX_SUGGESTIONS = 4;

/** Prenda × color con foto, intercalando colores (negro de cada prenda, luego gris…). */
function pickSuggestions(products: Product[]): Array<{ product: Product; color: ProductColor }> {
  const out: Array<{ product: Product; color: ProductColor }> = [];
  const maxColors = products.reduce((n, p) => Math.max(n, p.colors.length), 0);
  for (let c = 0; c < maxColors && out.length < MAX_SUGGESTIONS; c++) {
    for (const product of products) {
      const color = product.colors[c];
      if (color?.images[0]) out.push({ product, color });
      if (out.length >= MAX_SUGGESTIONS) break;
    }
  }
  return out;
}

/** Bolsa con ráfagas de viento que se dibujan en bucle (CSS; quieta con movimiento reducido). */
function EmptyArt() {
  return (
    <svg className={styles.artSvg} viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false">
      <circle className={styles.disc} cx="60" cy="60" r="58" />
      <path className={`${styles.gust} ${styles.g1}`} pathLength={1} d="M10 64h29c6 0 9.4-3.6 9.4-8s-3.4-7.6-7.6-7.6" />
      <path className={`${styles.gust} ${styles.g2}`} pathLength={1} d="M70 78h33c5 0 8 3.2 8 7.2s-3.2 7.3-7.3 7.3" />
      <path className={`${styles.gust} ${styles.g3}`} pathLength={1} d="M16 92h20" />
      <g className={styles.bag}>
        <path className={styles.bagBody} d="M39.2 49.2h41.6l-3.2 40H42.4z" />
        <path d="M50.4 49.2v-4.8a9.6 9.6 0 0 1 19.2 0v4.8" />
      </g>
    </svg>
  );
}

/**
 * Carrito vacío útil: mensaje, sugerencias del catálogo publicado (con vista rápida)
 * y CTA al drop. Sin prendas publicadas solo queda el CTA.
 */
export function CartEmpty({ onNavigate }: { onNavigate: () => void }) {
  const { catalog, allowReference, openQuickView, promoCode } = useStore();
  const suggestions = useMemo(() => pickSuggestions(publishedProducts(catalog)), [catalog]);

  const quickView = (event: MouseEvent<HTMLButtonElement>, product: Product, color: ProductColor) => {
    const media = event.currentTarget.closest("[data-suggestion]")?.querySelector<HTMLElement>("picture") ?? null;
    // Al cerrar la vista rápida, el foco vuelve al carrito del encabezado.
    const back = document.querySelector<HTMLElement>('[data-testid="header-cart"]');
    openQuickView({ productId: product.id, colorId: color.id, sourceImage: media }, back ?? event.currentTarget);
  };

  return (
    <div className={styles.empty} data-testid="cart-empty">
      <div className={styles.art} data-cart-enter>
        <EmptyArt />
      </div>
      <p className={styles.title} data-cart-enter>
        Tu carrito está vacío.
      </p>
      <p className={styles.text} data-cart-enter>
        Nada por aquí todavía. Elige tu pieza del DROP 001 y deja que el viento haga lo demás.
      </p>

      {suggestions.length ? (
        <div className={styles.suggest}>
          <p className={`eyebrow ${styles.kicker}`} data-cart-enter>
            Para empezar
          </p>
          <ul className={styles.grid}>
            {suggestions.map(({ product, color }) => {
              const href = productHref(product.slug, color.id);
              const price = priceOf(product, null, allowReference);
              return (
                <li key={`${product.id}:${color.id}`} className={styles.item} data-suggestion data-cart-enter data-testid="cart-suggestion">
                  <div className={styles.media}>
                    <Link href={href} className={styles.mediaLink} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
                      <Photo id={color.images[0] ?? ""} sizes="(max-width: 767px) 45vw, 200px" alt="" />
                    </Link>
                    <button
                      type="button"
                      className={styles.quick}
                      onClick={(event) => quickView(event, product, color)}
                      aria-label={`Vista rápida de ${product.name} en ${color.name}`}
                      aria-haspopup="dialog"
                      data-testid="cart-suggestion-quick"
                    >
                      <EyeIcon size={15} />
                      <span>Vista rápida</span>
                    </button>
                  </div>
                  {/* Nombre y color · precio en un mismo enlace: área táctil de 44 px o más. */}
                  <Link href={href} className={styles.info} onClick={onNavigate}>
                    <span className={styles.name}>{product.name}</span>{" "}
                    <span className={styles.meta}>
                      {color.name} · {price.cents !== null ? formatMXN(price.cents) : "Por cotizar"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className={styles.ctaWrap} data-cart-enter>
        {/* A todo lo ancho del panel: fuerza magnética baja para que no se salga del borde. */}
        <Link href={hero.ctaPrimary.href} className="btn btn--lg btn--block" onClick={onNavigate} data-magnetic="0.1" data-testid="cart-explore">
          <RollLabel>{hero.ctaPrimary.label}</RollLabel>
          <ArrowIcon className="btn__arrow" />
        </Link>
      </div>

      {!promoCode ? (
        <p className={styles.invite} data-cart-enter>
          <SparkleIcon size={15} />
          <span>
            ¿Primera compra?{" "}
            <Link href="/#registro" className={styles.inviteLink} onClick={onNavigate} data-testid="cart-empty-signup">
              Regístrate y obtén {SIGNUP_PROMO.percent}
              {" "}%
            </Link>
          </span>
        </p>
      ) : null}
    </div>
  );
}
