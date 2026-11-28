import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, MailIcon } from "@/components/ui/icons";
import type { Catalog } from "@/lib/catalog/types";
import { pickDrops } from "@/lib/drops/pick";
import { dropHref } from "@/lib/routes";
import { Countdown } from "./Countdown";
import { WindStroke } from "./WindStroke";
import styles from "./DropsSection.module.css";

export { pickDrops };

/**
 * Estado de los drops: el que está disponible (foto, ficha y enlace) y el siguiente
 * con su contador y el registro. Solo drops que el catálogo publica (no borradores).
 * Hay un solo contador por página: el del siguiente drop.
 */
export function DropsSection({
  catalog,
  tone = "light",
  showHead = true,
}: {
  catalog: Catalog;
  tone?: "light" | "dark";
  showHead?: boolean;
}) {
  const { current, next } = pickDrops(catalog);
  if (!current && !next) return null;
  const dark = tone === "dark";

  return (
    <section id="estado-drops" className={styles.section} data-tone={tone} aria-labelledby="estado-drops-title">
      <div className="container">
        {showHead ? (
          <div className={styles.head}>
            <h2 id="estado-drops-title" className={styles.headTitle}>
              Drops
            </h2>
            <Link href="/drops/" className="arrow-link">
              <span className="link-wind">Calendario de drops</span>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        ) : (
          <h2 id="estado-drops-title" className="sr-only">
            Estado de los drops
          </h2>
        )}

        <div className={styles.grid} data-single={!current || !next ? "" : undefined}>
          {current ? (
            <article className={styles.current} aria-labelledby={`drop-${current.slug}`}>
              <Link href={dropHref(current.slug)} className={styles.currentMedia} tabIndex={-1} aria-hidden="true">
                <Photo id={current.heroImage ?? "campana-jardin-h"} sizes="(max-width: 899px) 100vw, 52vw" imgClassName={styles.img} />
              </Link>
              <div className={styles.currentMeta}>
                <p className={`eyebrow ${styles.kicker}`}>Drop actual</p>
                <h3 id={`drop-${current.slug}`} className={`mono ${styles.code}`}>
                  {current.code}
                  {current.name ? <span className={styles.dropName}> · {current.name}</span> : null}
                </h3>
                <p className={`status ${styles.live}`} data-state="available">
                  Disponible
                </p>
                <p className={styles.summary}>{current.summary}</p>
                <Link href={dropHref(current.slug)} className={`btn ${dark ? "btn--light" : ""}`} data-magnetic>
                  <RollLabel>Ver drop</RollLabel>
                  <ArrowIcon className="btn__arrow" />
                </Link>
              </div>
            </article>
          ) : null}

          {next ? (
            <article className={styles.next} aria-labelledby={`drop-${next.slug}`}>
              <WindStroke className={styles.wind} />
              <p className={`eyebrow ${styles.kicker}`}>Próximo drop</p>
              <h3 id={`drop-${next.slug}`} className={`mono ${styles.nextCode}`}>
                {next.code}
              </h3>
              <Countdown drop={next} tone={tone} />
              <p className={styles.summary}>{next.summary}</p>
              <Link href="/#registro" className={`btn ${dark ? "btn--outline-light" : "btn--ghost"}`} data-testid="drop-notify">
                <MailIcon size={18} />
                <RollLabel>Avísame</RollLabel>
                <ArrowIcon className="btn__arrow" />
              </Link>
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
}
