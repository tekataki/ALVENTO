"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { noopSubscribe } from "@/lib/drops/clock";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { publishedProducts } from "@/lib/catalog/queries";
import type { CategoryId } from "@/lib/catalog/types";
import { Flip, gsap, prefersReducedMotion } from "@/lib/motion";
import { ProductCard } from "./ProductCard";
import styles from "./CatalogGrid.module.css";

type Filter = "todo" | CategoryId;

/**
 * Retícula del catálogo: una ficha por color, filtros solo para categorías con
 * prendas publicadas y reacomodo con Flip al filtrar.
 */
export function CatalogGrid({ headingId, priorityFirst = false, syncUrl = false }: { headingId?: string; priorityFirst?: boolean; syncUrl?: boolean }) {
  const { catalog } = useStore();
  const products = useMemo(() => publishedProducts(catalog), [catalog]);
  // Filtro compartible por URL (?categoria=hoodies) en la página de tienda.
  const search = useSyncExternalStore(noopSubscribe, () => window.location.search, () => "");
  const urlFilter = useMemo<Filter | null>(() => {
    if (!syncUrl || !search) return null;
    const param = new URLSearchParams(search).get("categoria");
    return param && catalog.categories.some((c) => c.id === param) ? (param as CategoryId) : null;
  }, [syncUrl, search, catalog.categories]);
  const [chosen, setChosen] = useState<Filter | null>(null);
  const filter: Filter = chosen ?? urlFilter ?? "todo";
  const gridRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const categories = catalog.categories.filter((c) => products.some((p) => p.category === c.id));
  const items = products
    .filter((p) => filter === "todo" || p.category === filter)
    .flatMap((p) => p.colors.map((color) => ({ product: p, color })));

  useLayoutEffect(() => {
    const state = flipState.current;
    flipState.current = null;
    if (!state || !gridRef.current) return;
    Flip.from(state, {
      targets: gridRef.current.querySelectorAll("[data-flip-card]"),
      duration: 0.5,
      ease: "alvento",
      scale: false,
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }),
      onLeave: (els) => gsap.to(els, { opacity: 0, duration: 0.2, ease: "power2.in" }),
    });
  }, [filter]);

  const choose = (next: Filter) => {
    if (next === filter) return;
    if (gridRef.current && !prefersReducedMotion()) flipState.current = Flip.getState(gridRef.current.querySelectorAll("[data-flip-card]"));
    setChosen(next);
    if (syncUrl) {
      const url = new URL(window.location.href);
      if (next === "todo") url.searchParams.delete("categoria");
      else url.searchParams.set("categoria", next);
      window.history.replaceState(window.history.state, "", url);
    }
  };

  if (!products.length) {
    return (
      <div className={styles.empty} data-testid="catalog-empty">
        <p className={styles.emptyTitle}>La colección se publica pronto.</p>
        <p className="muted">Estamos confirmando precios, tallas y existencias del DROP 001. Las prendas aparecerán aquí en cuanto se puedan pedir.</p>
        <div className={styles.emptyActions}>
          <Link href="/drops/" className="btn">
            Ver drops <ArrowIcon />
          </Link>
          <Link href="/lookbook/" className="btn btn--ghost">
            Ver lookbook
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      {categories.length > 1 ? (
        <div className={styles.toolbar}>
          <div className={styles.filters} role="group" aria-label="Filtrar por categoría">
            {(["todo", ...categories.map((c) => c.id)] as Filter[]).map((id) => {
              const label = id === "todo" ? "Todo" : catalog.categories.find((c) => c.id === id)!.label;
              return (
                <button key={id} type="button" className={styles.filter} aria-pressed={filter === id} onClick={() => choose(id)}>
                  {label}
                </button>
              );
            })}
          </div>
          <p className={`${styles.count} muted`} aria-live="polite">
            {items.length} {items.length === 1 ? "pieza" : "piezas"}
          </p>
        </div>
      ) : null}
      <ul ref={gridRef} className={styles.grid} aria-labelledby={headingId}>
        {items.map(({ product, color }, i) => (
          <li key={`${product.id}-${color.id}`} data-flip-card data-flip-id={`${product.id}-${color.id}`}>
            <ProductCard product={product} color={color} priority={priorityFirst && i < 2} />
          </li>
        ))}
      </ul>
    </div>
  );
}
