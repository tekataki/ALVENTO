"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { dropOf, isUpcoming, publishedProducts } from "@/lib/catalog/queries";
import { ScrollTrigger } from "@/lib/motion";
import { catalogItems, matchesCategory, parseCategory, piecesLabel, writeCategory, type CategoryFilter } from "./filters";
import { ProductCard } from "./ProductCard";
import styles from "./CatalogGrid.module.css";

/** Lee el filtro de la URL. Vive en su propio Suspense: la retícula queda en el HTML estático. */
function UrlFilter({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => {
    onChange(search);
  }, [search, onChange]);
  return null;
}

/** Retícula de /tienda: primero lo que se puede pedir hoy y después lo que se aparta. */
export function CatalogGrid({ headingId }: { headingId: string }) {
  const { catalog } = useStore();
  const [category, setCategory] = useState<CategoryFilter>("todo");
  const products = useMemo(() => publishedProducts(catalog), [catalog]);
  const visible = useMemo(() => catalogItems(products), [products]).filter((item) => matchesCategory(item, category));
  const now = visible.filter((i) => !isUpcoming(dropOf(catalog, i.product)));
  const later = visible.filter((i) => isUpcoming(dropOf(catalog, i.product)));
  const laterCodes = [...new Set(later.map((i) => dropOf(catalog, i.product)?.code))];
  const categories = catalog.categories.filter((c) => products.some((p) => p.category === c.id));

  const onUrl = useCallback((search: string) => setCategory(parseCategory(search, catalog.categories)), [catalog.categories]);

  const apply = (next: CategoryFilter) => {
    setCategory(next);
    try {
      window.history.replaceState(null, "", writeCategory(new URL(window.location.href), next));
    } catch {
      /* sin History API el filtro sigue funcionando */
    }
  };

  // Al filtrar cambia el alto de la página: los efectos de scroll se vuelven a medir.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(frame);
  }, [category]);

  if (!products.length) {
    return (
      <div className={styles.empty} data-testid="catalog-empty">
        <p className={styles.emptyTitle}>Las prendas se publican pronto.</p>
        <p>Estamos confirmando precios, tallas y existencias. Aquí van a aparecer en cuanto se puedan pedir.</p>
        <Link href="/#registro" className="btn">
          Avísame cuando salgan
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Suspense fallback={null}>
        <UrlFilter onChange={onUrl} />
      </Suspense>

      <div className={styles.tabs} role="group" aria-label="Filtrar por tipo de prenda" data-testid="catalog-filters">
        {(["todo", ...categories.map((c) => c.id)] as CategoryFilter[]).map((id) => (
          <button key={id} type="button" className={styles.tab} aria-pressed={category === id} data-testid={`filter-${id}`} onClick={() => apply(id)}>
            <span>{id === "todo" ? "Todo" : categories.find((c) => c.id === id)?.label}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" role="status" data-testid="catalog-count">
        {piecesLabel(visible.length)}
      </p>

      {now.length ? (
        <ul key={`a-${category}`} className={styles.grid} aria-labelledby={headingId}>
          {now.map(({ key, product, color }, i) => (
            <li key={key} className={styles.cell} style={{ animationDelay: `${i * 70}ms` }}>
              <ProductCard product={product} color={color} index={i} priority={i < 2} titleAs="h2" entrance />
            </li>
          ))}
        </ul>
      ) : null}

      {later.length ? (
        <section className={now.length ? styles.later : styles.solo} aria-labelledby="viene-title">
          <div className={styles.laterHead}>
            <h2 id="viene-title" className="titulo">
              {laterCodes.length === 1 && laterCodes[0] ? laterCodes[0] : "Lo que viene"}
            </h2>
            <p>Siguen en diseño y las fotos son de IA. Aparta la tuya sin pagar nada.</p>
          </div>
          <ul key={`b-${category}`} className={styles.grid}>
            {later.map(({ key, product, color }, i) => (
              <li key={key} className={styles.cell} style={{ animationDelay: `${(now.length + i) * 70}ms` }}>
                <ProductCard product={product} color={color} index={i} entrance />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
