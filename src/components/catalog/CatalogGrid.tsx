"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { dropOf, publishedProducts } from "@/lib/catalog/queries";
import type { Edit } from "@/lib/catalog/types";
import { ScrollTrigger } from "@/lib/motion";
import { catalogItems, DEFAULT_FILTER, matchesCategory, parseFilter, piecesLabel, writeFilter, type CatalogFilter, type CategoryFilter } from "./filters";
import { ProductCard } from "./ProductCard";
import styles from "./CatalogGrid.module.css";

const VIEWS: Array<{ id: Edit | null; label: string }> = [
  { id: null, label: "La prenda" },
  { id: "ella", label: "Puesta en ella" },
  { id: "el", label: "Puesta en él" },
];

/** Lee el filtro de la URL. Vive en su propio Suspense: la retícula queda en el HTML estático. */
function UrlFilter({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => {
    onChange(search);
  }, [search, onChange]);
  return null;
}

/**
 * Retícula de /tienda: primero lo que se puede pedir hoy y después lo que viene.
 */
export function CatalogGrid({ headingId }: { headingId: string }) {
  const { catalog } = useStore();
  const [filter, setFilter] = useState<CatalogFilter>(DEFAULT_FILTER);
  const products = useMemo(() => publishedProducts(catalog), [catalog]);
  const items = useMemo(() => catalogItems(products), [products]);
  const visible = items.filter((item) => matchesCategory(item, filter.category));
  const isLive = (id: string) => {
    const product = products.find((p) => p.id === id);
    const drop = product ? dropOf(catalog, product) : null;
    return !drop || drop.status === "live";
  };
  const now = visible.filter((i) => isLive(i.product.id));
  const later = visible.filter((i) => !isLive(i.product.id));
  const categories = catalog.categories.filter((c) => products.some((p) => p.category === c.id));

  const onUrl = useCallback((search: string) => setFilter(parseFilter(search, catalog.categories)), [catalog.categories]);

  const apply = (next: CatalogFilter) => {
    setFilter(next);
    try {
      window.history.replaceState(null, "", writeFilter(new URL(window.location.href), next));
    } catch {
      /* sin History API el filtro sigue funcionando */
    }
  };

  // Al filtrar cambia el alto de la página: los efectos de scroll se vuelven a medir.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(frame);
  }, [filter]);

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

      <div className={styles.toolbar}>
        <div className={styles.pills} role="group" aria-label="Filtrar por tipo de prenda" data-testid="catalog-filters">
          {(["todo", ...categories.map((c) => c.id)] as CategoryFilter[]).map((id) => (
            <button
              key={id}
              type="button"
              className={styles.pill}
              aria-pressed={filter.category === id}
              data-testid={`filter-${id}`}
              onClick={() => apply({ ...filter, category: id })}
            >
              {id === "todo" ? "Todo" : categories.find((c) => c.id === id)?.label}
            </button>
          ))}
        </div>
        <div className={styles.views} role="group" aria-label="Cómo quieres ver las prendas">
          {VIEWS.map((v) => (
            <button key={v.label} type="button" className={styles.view} aria-pressed={filter.edit === v.id} data-testid={`filter-${v.id ?? "prenda"}`} onClick={() => apply({ ...filter, edit: v.id })}>
              {v.label}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status" data-testid="catalog-count">
        {piecesLabel(visible.length)}
      </p>

      {now.length ? (
        <ul key={`a-${filter.category}`} className={styles.grid} aria-labelledby={headingId}>
          {now.map(({ key, product, color }, i) => (
            <li key={key} className={styles.cell} style={{ animationDelay: `${i * 60}ms` }}>
              <ProductCard product={product} color={color} index={i} priority={i < 2} titleAs="h2" photo={filter.edit ? (color.edits?.[filter.edit] ?? null) : null} />
            </li>
          ))}
        </ul>
      ) : null}

      {later.length ? (
        <section className={styles.later} aria-labelledby="viene-title">
          <h2 id="viene-title" className={styles.laterTitle}>
            Lo que viene
          </h2>
          <p className={styles.laterText}>Siguen en diseño y las fotos están hechas con IA. Dinos cuál quieres y te avisamos cuando se pueda pedir.</p>
          <ul key={`b-${filter.category}`} className={styles.grid}>
            {later.map(({ key, product, color }, i) => (
              <li key={key} className={styles.cell} style={{ animationDelay: `${(now.length + i) * 60}ms` }}>
                <ProductCard product={product} color={color} index={i} photo={filter.edit ? (color.edits?.[filter.edit] ?? null) : null} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
