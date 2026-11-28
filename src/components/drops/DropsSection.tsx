import Link from "next/link";
import { Photo } from "@/components/Photo";
import { ArrowIcon } from "@/components/ui/icons";
import { visibleDrops } from "@/lib/catalog/queries";
import type { Catalog, Drop } from "@/lib/catalog/types";
import { dropHref } from "@/lib/routes";
import { Countdown } from "./Countdown";
import { WindStroke } from "./WindStroke";
import styles from "./DropsSection.module.css";

export function pickDrops(catalog: Catalog): { current: Drop | null; next: Drop | null } {
  const drops = visibleDrops(catalog);
  const current = drops.find((d) => d.status === "live") ?? null;
  const next =
    drops.find((d) => d.id !== current?.id && (d.status === "announced" || d.status === "scheduled")) ??
    (catalog.settings.nextDropId ? (drops.find((d) => d.id === catalog.settings.nextDropId && d.id !== current?.id) ?? null) : null);
  return { current, next };
}

export function DropsSection({ catalog, headingLevel = "h2", showHead = true }: { catalog: Catalog; headingLevel?: "h1" | "h2"; showHead?: boolean }) {
  const { current, next } = pickDrops(catalog);
  const Heading = headingLevel;
  if (!current && !next) return null;

  return (
    <section id="drops" className={styles.section} aria-labelledby="drops-title">
      <div className="container">
        {showHead ? (
          <div className="section-head">
            <Heading id="drops-title" className="section-title">
              Drops
            </Heading>
            <Link href="/drops/" className="link">
              Calendario de drops
            </Link>
          </div>
        ) : (
          <Heading id="drops-title" className="sr-only">
            Drops
          </Heading>
        )}

        <div className={styles.grid} data-single={!current || !next ? "" : undefined}>
          {current ? (
            <article className={styles.current} aria-labelledby={`drop-${current.slug}`}>
              <Link href={dropHref(current.slug)} className={styles.currentMedia} tabIndex={-1} aria-hidden="true">
                <Photo id={current.heroImage ?? "campana-jardin-cerca"} sizes="(max-width: 899px) 100vw, 56vw" imgClassName={styles.img} />
              </Link>
              <div className={styles.currentMeta}>
                <p className="label">Drop actual</p>
                <h3 id={`drop-${current.slug}`} className={styles.code}>
                  {current.code}
                  {current.name ? <span className={styles.dropName}> · {current.name}</span> : null}
                </h3>
                <p className={`status ${styles.live}`} data-state="available">
                  Disponible
                </p>
                <p className={styles.summary}>{current.summary}</p>
                <Link href={dropHref(current.slug)} className="btn">
                  Ver drop <ArrowIcon />
                </Link>
              </div>
            </article>
          ) : null}

          {next ? (
            <article className={styles.next} aria-labelledby={`drop-${next.slug}`}>
              <p className="label">Próximo drop</p>
              <WindStroke className={styles.wind} />
              <h3 id={`drop-${next.slug}`} className={`${styles.nextCode} mono`}>
                {next.code}
              </h3>
              <Countdown drop={next} />
              <p className={`${styles.summary} muted`}>{next.summary}</p>
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
}
