"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { RollLabel } from "@/components/ui/RollLabel";
import { publishedProducts } from "@/lib/catalog/queries";
import { Flip, gsap, MOTION_OK, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import {
  catalogItems,
  DEFAULT_FILTER,
  EDIT_LABEL,
  EDIT_NOTE,
  EDITS,
  matchesCategory,
  parseFilter,
  piecesLabel,
  sameFilter,
  writeFilter,
  type CatalogFilter,
  type CategoryFilter,
} from "./filters";
import { ProductCard } from "./ProductCard";
import styles from "./CatalogGrid.module.css";

interface Props {
  /** id del título que nombra la retícula. */
  headingId?: string;
  /** Carga inmediata de las dos primeras fotos (primer pliegue). */
  priorityFirst?: boolean;
  /** Filtro compartible por URL (?categoria=hoodies&para=ella). */
  syncUrl?: boolean;
  /** Ancla del bloque (p. ej. "coleccion" en la portada). */
  id?: string;
  /** Tarjeta extra que llena el hueco de la última fila (campaña o ayuda). */
  tile?: ReactNode;
  /** Entrada escalonada al hacer scroll. */
  reveal?: boolean;
  /** Nivel de los nombres de las tarjetas. */
  cardTitleAs?: "h2" | "h3";
}

/**
 * Lee el filtro de la URL desde el router (también al navegar entre ?para=ella y
 * ?categoria=pants sin recargar). Vive en su propio Suspense para que la retícula
 * siga completa en el HTML estático.
 */
function UrlFilter({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => {
    onChange(search);
  }, [search, onChange]);
  return null;
}

/**
 * Retícula del catálogo: una tarjeta por color, filtros por categoría y por edición
 * ("Para ella" / "Para él": mismas piezas, otra foto) y reacomodo con Flip.
 */
export function CatalogGrid({ headingId, priorityFirst = false, syncUrl = false, id, tile, reveal = false, cardTitleAs = "h3" }: Props) {
  const { catalog } = useStore();
  const products = useMemo(() => publishedProducts(catalog), [catalog]);
  const [filter, setFilter] = useState<CatalogFilter>(DEFAULT_FILTER);
  const filterRef = useRef<CatalogFilter>(DEFAULT_FILTER);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const flipTimeline = useRef<gsap.core.Timeline | null>(null);
  const revealTriggers = useRef<ScrollTrigger[]>([]);
  const urlSynced = useRef(false);
  const mounted = useRef(false);

  const items = useMemo(() => catalogItems(products, filter.edit), [products, filter.edit]);
  const visible = items.filter((item) => matchesCategory(item, filter.category));
  const categories = catalog.categories.filter((c) => products.some((p) => p.category === c.id));
  const hasEdits = products.some((p) => p.colors.some((c) => c.edits && Object.keys(c.edits).length > 0));
  const countFor = (category: CategoryFilter) => items.filter((item) => matchesCategory(item, category)).length;

  const applyFilter = useCallback((next: CatalogFilter, options: { animate: boolean; writeUrl: boolean }) => {
    if (sameFilter(next, filterRef.current)) return;
    const grid = gridRef.current;
    if (grid) {
      // Lo que esperaba su entrada aparece ya: el filtro manda.
      revealTriggers.current.forEach((t) => t.kill());
      revealTriggers.current = [];
      const pending = Array.from(grid.querySelectorAll<HTMLElement>("[data-reveal-pending]"));
      if (pending.length) {
        gsap.killTweensOf(pending);
        gsap.set(pending, { clearProps: "opacity,transform" });
        pending.forEach((el) => el.removeAttribute("data-reveal-pending"));
      }
      flipTimeline.current?.progress(1);
      flipTimeline.current = null;
      if (options.animate && !prefersReducedMotion()) flipState.current = Flip.getState(grid.querySelectorAll("[data-flip-card]"));
    }
    filterRef.current = next;
    setFilter(next);
    if (options.writeUrl) {
      try {
        // `null` (no el estado interno de Next): así el router y useSearchParams se enteran.
        window.history.replaceState(null, "", writeFilter(new URL(window.location.href), next));
      } catch {
        /* sin History API el filtro sigue funcionando */
      }
    }
  }, []);

  const onUrl = useCallback(
    (routerSearch: string) => {
      const first = !urlSynced.current;
      urlSynced.current = true;
      // La URL real manda: con dos toques rápidos el router avisa tarde de la URL del
      // primero (ya reemplazada) y, leída tal cual, deshacía el segundo filtro.
      const search = typeof window === "undefined" ? routerSearch : window.location.search;
      applyFilter(parseFilter(search, catalog.categories), { animate: !first, writeUrl: false });
    },
    [applyFilter, catalog.categories],
  );

  // Reacomodo: las que quedan se mueven, las nuevas entran y las que salen se desvanecen.
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const state = flipState.current;
    flipState.current = null;
    const grid = gridRef.current;
    if (!grid) return;
    if (!state) {
      const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => window.cancelAnimationFrame(frame);
    }
    let leaving: Element[] = [];
    const timeline = Flip.from(state, {
      targets: grid.querySelectorAll("[data-flip-card]"),
      duration: 0.7,
      ease: "alvento",
      absoluteOnLeave: true,
      onEnter: (els) =>
        gsap.fromTo(els, { opacity: 0, y: 28, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.1, stagger: 0.06, ease: "alvento" }),
      onLeave: (els) => {
        leaving = els;
        return gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.3, ease: "power2.in" });
      },
      onComplete: () => {
        // Las que salieron quedan ocultas por display; sin opacidad/escala residual por si
        // vuelven a mostrarse sin animación (p. ej. con movimiento reducido).
        if (leaving.length) gsap.set(leaving, { clearProps: "opacity,scale,transform" });
        if (flipTimeline.current === timeline) flipTimeline.current = null;
        ScrollTrigger.refresh();
      },
    });
    flipTimeline.current = timeline;
    // Al desmontar a media animación se termina (sin estilos de Flip colgados).
    return () => {
      if (timeline.progress() < 1) timeline.progress(1);
      timeline.kill();
    };
  }, [filter]);

  // Entrada escalonada: solo lo que está bajo el pliegue (nada parpadea al hidratar).
  useGSAP(
    () => {
      if (!reveal) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const grid = gridRef.current;
        if (!grid) return;
        const cells = Array.from(grid.querySelectorAll<HTMLElement>("[data-flip-card]")).filter(
          (el) => el.offsetParent !== null && el.getBoundingClientRect().top > window.innerHeight * 0.9,
        );
        if (!cells.length) return;
        cells.forEach((el) => el.setAttribute("data-reveal-pending", ""));
        gsap.set(cells, { opacity: 0, y: 56 });
        const triggers = ScrollTrigger.batch(cells, {
          start: "top 94%",
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) => el.removeAttribute("data-reveal-pending"));
            gsap.to(batch, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: "alvento", overwrite: true, clearProps: "opacity,transform" });
          },
        });
        revealTriggers.current = triggers;
        return () => {
          triggers.forEach((t) => t.kill());
          cells.forEach((el) => el.removeAttribute("data-reveal-pending"));
          gsap.set(cells, { clearProps: "opacity,transform" });
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [reveal] },
  );

  if (!products.length) {
    return (
      <div className={styles.empty} data-testid="catalog-empty" id={id}>
        <p className={styles.emptyTitle}>La colección se publica pronto.</p>
        <p className="muted">
          Estamos confirmando precios, tallas y existencias del DROP 001. Las prendas aparecerán aquí en cuanto se puedan pedir.
        </p>
        <div className={styles.emptyActions}>
          <Link href="/drops/" className="btn">
            <RollLabel>Ver drops</RollLabel>
            <ArrowIcon className="btn__arrow" />
          </Link>
          <Link href="/lookbook/" className="btn btn--ghost">
            <RollLabel>Ver lookbook</RollLabel>
          </Link>
        </div>
      </div>
    );
  }

  const showCategories = categories.length > 1;
  const showToolbar = showCategories || hasEdits;

  return (
    <div ref={rootRef} id={id} className={styles.wrap}>
      {syncUrl ? (
        <Suspense fallback={null}>
          <UrlFilter onChange={onUrl} />
        </Suspense>
      ) : null}

      {showToolbar ? (
        <div className={styles.toolbar}>
          <div className={styles.scroller} data-testid="catalog-filters">
            {showCategories ? (
              <div className={styles.group} role="group" aria-label="Filtrar por categoría">
                {(["todo", ...categories.map((c) => c.id)] as CategoryFilter[]).map((cat) => {
                  const label = cat === "todo" ? "Todo" : (catalog.categories.find((c) => c.id === cat)?.label ?? cat);
                  const count = countFor(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={styles.pill}
                      aria-pressed={filter.category === cat}
                      data-testid={`filter-${cat}`}
                      onClick={() => applyFilter({ ...filterRef.current, category: cat }, { animate: true, writeUrl: syncUrl })}
                    >
                      <span>{label}</span>
                      <span className={styles.pillCount} aria-hidden="true">
                        {count}
                      </span>
                      <span className="sr-only">, {piecesLabel(count)}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {showCategories && hasEdits ? <span className={styles.divider} aria-hidden="true" /> : null}
            {hasEdits ? (
              <div className={styles.group} role="group" aria-label="Ver las piezas puestas">
                {EDITS.map((edit) => (
                  <button
                    key={edit}
                    type="button"
                    className={styles.pill}
                    data-kind="edit"
                    aria-pressed={filter.edit === edit}
                    data-testid={`filter-${edit}`}
                    onClick={() =>
                      applyFilter({ ...filterRef.current, edit: filterRef.current.edit === edit ? null : edit }, { animate: true, writeUrl: syncUrl })
                    }
                  >
                    <span>{EDIT_LABEL[edit]}</span>
                    <span className={styles.pillCount} aria-hidden="true">
                      {visible.length}
                    </span>
                    <span className="sr-only">, {piecesLabel(visible.length)}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <p className={styles.count} aria-live="polite" data-testid="catalog-count">
            {piecesLabel(visible.length)}
          </p>
        </div>
      ) : null}

      {filter.edit ? (
        <p key={filter.edit} className={`${styles.editNote} serif`} data-testid="edit-note">
          {EDIT_NOTE[filter.edit]}
        </p>
      ) : null}

      <ul ref={gridRef} className={styles.grid} aria-labelledby={headingId} data-rem2={visible.length % 2} data-rem4={visible.length % 4}>
        {items.map((item, i) => {
          const shown = matchesCategory(item, filter.category);
          return (
            <li
              key={item.key}
              className={styles.cell}
              data-flip-card
              data-flip-id={item.key}
              data-shown={shown ? "" : undefined}
              style={shown ? undefined : { display: "none" }}
            >
              <ProductCard product={item.product} color={item.color} images={item.images} priority={priorityFirst && i < 2} titleAs={cardTitleAs} />
            </li>
          );
        })}
        {tile ? (
          <li className={styles.tileCell} data-flip-card data-flip-id="tile">
            {tile}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
