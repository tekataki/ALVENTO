import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { hero, slogan } from "@/data/story";
import type { Drop } from "@/lib/catalog/types";
import { HeroMotion } from "./HeroMotion";
import { ENTRANCE_GUST, SCROLL_GUSTS, gustPath } from "./wind";
import styles from "./Hero.module.css";

export type HeroVariant = "jardin" | "blanco";

/** Lienzo de referencia de los trazos en el HTML estático (el cliente los recalcula a su tamaño). */
const CANVAS = { w: 1440, h: 900 } as const;

/**
 * Campaña con el eslogan encima de la foto.
 * - "jardin": jardín al atardecer a sangre (recorte vertical propio en celular y tableta
 *   vertical), header transparente encima y gradiente para leer el texto.
 * - "blanco": toma grupal sobre blanco; la foto queda contenida y el texto va debajo, en tinta.
 *
 * El texto completo está en el HTML (sin JavaScript se ve todo). HeroMotion hace la entrada
 * (tras la intro o al cargar), el eslogan que se reduce al bajar, el parallax de la foto y los
 * trazos de viento. El <h1> se lee entero gracias a la copia sr-only; la versión visual está
 * partida en dos registros y es aria-hidden.
 */
export function Hero({ variant }: { variant: HeroVariant; drop?: Drop | null }) {
  const overlay = variant === "jardin";
  const primary = overlay ? "btn btn--light btn--lg" : "btn btn--lg";
  const secondary = overlay ? "btn btn--glass btn--lg" : "btn btn--ghost btn--lg";

  return (
    <HeroMotion className={styles.hero} variant={variant}>
      <div className={styles.media} data-header-overlay={overlay ? "" : undefined}>
        <div className={styles.parallax} data-hero-parallax>
          <div className={styles.photo} data-hero-photo>
            {overlay ? (
              <Photo
                id="campana-jardin-h"
                mobile={{ id: "campana-jardin-v", media: "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)", sizes: "100vw" }}
                sizes="100vw"
                priority
                imgClassName={styles.img}
              />
            ) : (
              <Photo id="campana-grupo-blanco" sizes="(max-width: 767px) 180vw, 100vw" priority imgClassName={styles.img} />
            )}
          </div>
        </div>
        <div className={styles.scrim} aria-hidden="true" />
        <div className={styles.shade} data-hero-shade aria-hidden="true" />
      </div>

      <svg
        className={styles.wind}
        data-hero-wind
        viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        {SCROLL_GUSTS.map((gust, i) => (
          <path key={i} className={styles.gust} data-hero-gust={i} d={gustPath(gust, CANVAS.w, CANVAS.h)} strokeWidth={gust.width} />
        ))}
        <path className={styles.gust} data-hero-gust-entrance d={gustPath(ENTRANCE_GUST, CANVAS.w, CANVAS.h)} strokeWidth={ENTRANCE_GUST.width} />
      </svg>

      <div className={styles.content}>
        <div className={styles.copy} data-hero-copy>
          <p className={`eyebrow ${styles.kicker}`} data-hero-kicker>
            {hero.kicker}
          </p>
          <h1 id="hero-title" className={styles.title} data-testid="hero-title">
            <span className="sr-only">{`${slogan.lead} ${slogan.rest}`}</span>
            <span className={styles.titleVisual} aria-hidden="true">
              <span className={styles.lead} data-hero-lead>
                {slogan.lead}
              </span>{" "}
              <span className={styles.rest} data-hero-rest>
                {slogan.rest}
              </span>
            </span>
          </h1>
          <p className={styles.tagline} lang="en" data-hero-tagline>
            {slogan.tagline}
          </p>
        </div>

        <div className={styles.actions} data-hero-actions>
          <span className={styles.ctaSlot} data-hero-cta>
            <Link href={hero.ctaPrimary.href} className={primary} data-magnetic data-testid="hero-cta">
              <RollLabel>{hero.ctaPrimary.label}</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </span>
          <span className={styles.ctaSlot} data-hero-cta>
            <Link href={hero.ctaSecondary.href} className={secondary} data-testid="hero-cta-secondary">
              <RollLabel>{hero.ctaSecondary.label}</RollLabel>
            </Link>
          </span>
        </div>

        <div className={styles.cue} data-hero-cue aria-hidden="true">
          <span className={styles.cueInner} data-hero-cue-inner>
            <span className={styles.cueLabel}>Desliza</span>
            <span className={styles.cueTrack} />
          </span>
        </div>
      </div>
    </HeroMotion>
  );
}
