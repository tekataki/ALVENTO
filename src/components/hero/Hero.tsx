import Link from "next/link";
import { Photo } from "@/components/Photo";
import { ArrowIcon } from "@/components/ui/icons";
import type { Drop } from "@/lib/catalog/types";
import { HeroMotion } from "./HeroMotion";
import styles from "./Hero.module.css";

export type HeroVariant = "jardin" | "blanco";

/**
 * Campaña. La foto presenta el drop y el CTA lleva directo al catálogo. El texto vive
 * en una banda propia para no tapar caras ni prendas (también en móvil).
 * - "jardin": jardín al atardecer, recorte horizontal y vertical dirigidos.
 * - "blanco": toma grupal sobre blanco; continúa el blanco del final de la intro.
 */
export function Hero({ variant, drop }: { variant: HeroVariant; drop: Drop | null }) {
  const kicker = drop ? `${drop.code}${drop.name ? ` · ${drop.name}` : ""}` : "ALVENTO";
  return (
    <section className={styles.hero} data-variant={variant} aria-labelledby="hero-title">
      <Link
        href="#coleccion"
        className={styles.media}
        tabIndex={-1}
        aria-hidden="true"
        data-header-overlay={variant === "jardin" ? "" : undefined}
      >
        <div className={styles.photo} data-hero-photo>
          {variant === "jardin" ? (
            <Photo
              id="campana-jardin-h"
              mobile={{ id: "campana-jardin-v", media: "(max-width: 767px)", sizes: "100vw" }}
              sizes="100vw"
              priority
              imgClassName={styles.img}
            />
          ) : (
            <Photo id="campana-grupo-blanco" sizes="(max-width: 767px) 180vw, 100vw" priority imgClassName={styles.img} />
          )}
        </div>
      </Link>

      <div className={styles.band}>
        <div className={styles.copy}>
          <p className={`${styles.kicker} mono`} data-hero-fade>
            {kicker}
          </p>
          <h1 id="hero-title" className={`${styles.headline} serif`} data-hero-headline>
            El viento marca el camino
          </h1>
        </div>
        <div className={styles.cta}>
          <p className={styles.sub} data-hero-fade>
            Hoodies y pants de siluetas amplias y estructuradas. Felpa de 400 g en negro y gris jaspe.
          </p>
          <Link href="#coleccion" className="btn btn--lg" data-hero-fade data-testid="hero-cta">
            Ver colección <ArrowIcon />
          </Link>
        </div>
      </div>
      <HeroMotion />
    </section>
  );
}
