import Link from "next/link";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { hero, slogan } from "@/data/story";
import { asset } from "@/lib/site";
import { HeroMotion } from "./HeroMotion";
import { HeroVideo } from "./HeroVideo";
import styles from "./Hero.module.css";

/** Celular y tableta vertical usan la escena vertical. */
export const HERO_MOBILE = "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)";

const set = (kind: "pc" | "cel", ext: "avif" | "webp", widths: number[]) => widths.map((w) => `${asset(`/media/video/hero-${kind}-${w}.${ext}`)} ${w}w`).join(", ");
const PC = "(min-aspect-ratio: 16/9) 100vw, 178vh";

/**
 * Hero de Dalí: los cuatro modelos de espaldas al atardecer con "El viento marca el camino."
 *
 * El póster (primer cuadro del video) viene en el HTML y es lo primero que se pinta; el video
 * se enciende encima cuando ya puede correr. El texto está en el HTML; HeroMotion pone la entrada.
 */
export function Hero() {
  return (
    <HeroMotion className={styles.hero}>
      <div className={styles.media} data-header-overlay="hero">
        <div className={styles.stage} data-hero-stage>
          <div className={styles.photo} data-hero-photo>
            <picture className={styles.picture}>
              <source media={HERO_MOBILE} type="image/avif" srcSet={set("cel", "avif", [720, 1080])} sizes="100vw" />
              <source media={HERO_MOBILE} type="image/webp" srcSet={set("cel", "webp", [720, 1080])} sizes="100vw" />
              <source type="image/avif" srcSet={set("pc", "avif", [1280, 1920])} sizes={PC} />
              <img
                className={styles.img}
                src={asset("/media/video/hero-pc-1280.webp")}
                srcSet={set("pc", "webp", [1280, 1920])}
                sizes={PC}
                alt="Cuatro amigos de espaldas en un jardín al atardecer, con hoodies y pants ALVENTO en gris jaspe y negro. Una estrella de luz les da la vuelta."
                width={1920}
                height={1080}
                fetchPriority="high"
                decoding="async"
              />
            </picture>
            <HeroVideo mobile={HERO_MOBILE} className={styles.video} />
          </div>
        </div>
        <div className={styles.scrim} aria-hidden="true" />
        <div className={styles.shade} data-hero-shade aria-hidden="true" />
      </div>

      <div className={styles.content}>
        <div className={styles.copy} data-hero-copy>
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
          <p className={styles.tagline} data-hero-tagline>
            {hero.text}
          </p>
        </div>

        <div className={styles.actions} data-hero-actions>
          <span className={styles.ctaSlot} data-hero-cta>
            <Link href={hero.ctaPrimary.href} className="btn btn--light btn--lg" data-testid="hero-cta">
              <RollLabel>{hero.ctaPrimary.label}</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </span>
          <span className={`${styles.ctaSlot} ${styles.second}`} data-hero-cta>
            <Link href={hero.ctaSecondary.href} className="btn btn--glass btn--lg" data-testid="hero-cta-secondary">
              <RollLabel>{hero.ctaSecondary.label}</RollLabel>
            </Link>
          </span>
        </div>
      </div>
    </HeroMotion>
  );
}
