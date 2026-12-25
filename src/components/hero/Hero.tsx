import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { EMBLEMA } from "@/data/marca.generated";
import { hero, slogan } from "@/data/story";
import { asset } from "@/lib/site";
import { HeroMotion } from "./HeroMotion";
import { HeroSpots } from "./HeroSpots";
import styles from "./Hero.module.css";

/** Celular y tableta vertical usan la foto vertical. */
export const HERO_MOBILE = "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)";

/**
 * La órbita del emblema, a la escala del grupo: un arco pasa por detrás de los cuatro y el
 * otro por delante. Lienzo = píxeles de cada foto; `center` = centro de la órbita en % de la
 * foto (HeroMotion la descubre girando alrededor de ese punto).
 */
const ORBITS = {
  h: { box: "0 0 1672 941", at: "translate(112 -34) scale(1.42 1.2)", center: "49.2 47.8" },
  v: { box: "0 0 941 1672", at: "rotate(8 474 760) translate(-40 420) scale(1.03 0.8)", center: "50.4 45.4" },
} as const;

/**
 * En pantallas muy altas el cuarto modelo queda cortado en la orilla: la punta del arco pasa
 * por detrás de su hombro y sale por enfrente abajo de su logo, para no taparlo. Zona de
 * enfrente, en píxeles de la foto. Si él se ve completo, el arco lo rodea sin corte.
 */
const FRENTE_V = "M-60 722H1000V1672H-60Z";

function Orbit({ kind, part, behind = false }: { kind: "h" | "v"; part: "atras" | "frente"; behind?: boolean }) {
  const id = `orbita-${kind}-${part}${behind ? "-fondo" : ""}`;
  const cut = kind === "v" && part === "frente" && !behind;
  const arc = part === "atras" ? EMBLEMA.arc2 : EMBLEMA.arc1;
  return (
    <svg className={styles.orbit} data-orbita={part} data-centro={ORBITS[kind].center} data-kind={kind} viewBox={ORBITS[kind].box} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        {/* Estela: brilla donde pasa cerca del sol y se apaga antes de tocar el texto. */}
        {part === "atras" ? (
          <linearGradient id={`${id}-luz`} gradientUnits="userSpaceOnUse" x1="564" y1="196" x2="20" y2="560">
            <stop offset="0" stopColor="#fff4e0" />
            <stop offset="0.5" stopColor="#ffe3b4" stopOpacity="0.9" />
            <stop offset="0.8" stopColor="#ffcf8a" stopOpacity="0.34" />
            <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
          </linearGradient>
        ) : (
          <linearGradient id={`${id}-luz`} gradientUnits="userSpaceOnUse" x1="960" y1="250" x2="258" y2="642">
            <stop offset="0" stopColor="#ffe3b4" />
            <stop offset="0.3" stopColor="#fff4e0" />
            <stop offset="0.72" stopColor="#fff0d6" stopOpacity="0.82" />
            <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
          </linearGradient>
        )}
        {cut ? (
          <clipPath id={`${id}-corte`}>
            <path d={FRENTE_V} />
          </clipPath>
        ) : null}
      </defs>
      <g clipPath={cut ? `url(#${id}-corte)` : undefined} className={cut ? styles.orillado : undefined}>
        <path transform={ORBITS[kind].at} d={arc} fill={`url(#${id}-luz)`} />
      </g>
      {cut ? (
        <g className={styles.completo}>
          <path transform="rotate(8 474 760) translate(-34 428) scale(1.045 0.8)" d={arc} fill={`url(#${id}-luz)`} />
        </g>
      ) : null}
    </svg>
  );
}

/**
 * Hero de Dalí: los cuatro modelos de espaldas al atardecer con "El viento marca el camino."
 *
 * Capas, de atrás para adelante: foto · arco de órbita · los modelos recortados · el otro
 * arco · puntos para comprar · texto. Todas viven en un escenario con la proporción de la
 * foto, así nada se desfasa al recortar. El texto está en el HTML; HeroMotion pone la entrada.
 */
export function Hero() {
  return (
    <HeroMotion className={styles.hero}>
      <div className={styles.media} data-header-overlay="hero">
        <div className={styles.stage} data-hero-stage>
          <div className={styles.photo} data-hero-photo>
            <Photo
              id="campana-jardin-h"
              mobile={{ id: "campana-jardin-v", media: HERO_MOBILE, sizes: "100vw" }}
              sizes="(min-aspect-ratio: 16/9) 100vw, 178vh"
              priority
              className={styles.picture}
              imgClassName={styles.img}
            />
            <Orbit kind="h" part="atras" />
            <Orbit kind="v" part="atras" />
            <Orbit kind="v" part="frente" behind />
            <picture className={styles.people} data-hero-people>
              <source media={HERO_MOBILE} srcSet={`${asset("/media/capas/jardin-v-640.webp")} 640w, ${asset("/media/capas/jardin-v-941.webp")} 941w`} sizes="100vw" />
              <img
                src={asset("/media/capas/jardin-h-1672.webp")}
                srcSet={`${asset("/media/capas/jardin-h-1100.webp")} 1100w, ${asset("/media/capas/jardin-h-1672.webp")} 1672w`}
                sizes="(min-aspect-ratio: 16/9) 100vw, 178vh"
                alt=""
                width={1672}
                height={941}
                decoding="async"
                fetchPriority="low"
              />
            </picture>
            <Orbit kind="h" part="frente" />
            <Orbit kind="v" part="frente" />
          </div>
          <HeroSpots />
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
          <span className={styles.ctaSlot} data-hero-cta>
            <Link href={hero.ctaSecondary.href} className="btn btn--glass btn--lg" data-testid="hero-cta-secondary">
              <RollLabel>{hero.ctaSecondary.label}</RollLabel>
            </Link>
          </span>
        </div>
      </div>
    </HeroMotion>
  );
}
