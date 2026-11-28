import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Countdown } from "@/components/drops/Countdown";
import { dropDotState, dropNumber, dropPieces, dropStateText } from "@/components/drops/dropLabels";
import { WindStroke } from "@/components/drops/WindStroke";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, MailIcon } from "@/components/ui/icons";
import { dropChapters } from "@/data/drops";
import { dropsStory } from "@/data/story";
import { visibleDrops } from "@/lib/catalog/queries";
import type { Catalog, Drop } from "@/lib/catalog/types";
import { pickDrops } from "@/lib/drops/pick";
import { CATALOG_HREF, dropHref } from "@/lib/routes";
import { ScrollScene } from "./ScrollScene";
import styles from "./DropStory.module.css";

const SHOT_SIZES = [
  "(max-width: 639px) 100vw, (max-width: 1023px) 42vw, 28vw",
  "(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 22vw",
  "(max-width: 639px) 50vw, (max-width: 1023px) 25vw, 17vw",
];

/**
 * DROP 001 si el catálogo lo publica (el capítulo "Hecho para moverte" habla solo de
 * él). Si no, `null`: se cuenta la historia sin ficha y sin prestarle datos de otro drop.
 */
export function firstDrop(catalog: Catalog): Drop | null {
  return visibleDrops(catalog).find((d) => d.sequence === 1) ?? null;
}

/**
 * Capítulo de un drop: fotos redondeadas con chip y parallax leve, texto y ficha
 * (número, estado según el catálogo, piezas y colores). Sin drop publicado se
 * cuenta la historia sin ficha.
 */
export function DropChapter({
  catalog,
  drop,
  headingLevel = "h3",
  showDetailsLink = true,
}: {
  catalog: Catalog;
  drop: Drop | null;
  headingLevel?: "h2" | "h3";
  showDetailsLink?: boolean;
}) {
  const Heading = headingLevel;
  // Fotos y colores del capítulo: los de ese drop (las de DROP 001 nunca se prestan a otro).
  const chapter = drop ? (dropChapters[drop.id] ?? (drop.sequence === 1 ? dropChapters.drp_001 : undefined)) : dropChapters.drp_001;
  const pieces = drop ? dropPieces(catalog, drop) : null;
  const titleId = `capitulo-${drop?.slug ?? "drop-001"}`;

  return (
    <article className={styles.chapter} aria-labelledby={titleId}>
      <div className={styles.meta}>
        <p className={`mono ${styles.code}`} data-reveal>
          {drop?.code ?? "DROP 001"}
        </p>
        <Heading id={titleId} className={styles.chapterTitle} data-reveal>
          {dropsStory.first.title}
        </Heading>
        <p className={styles.chapterText} data-reveal>
          {dropsStory.first.text}
        </p>

        {drop ? (
          <dl className={styles.facts} data-reveal>
            <div>
              <dt>Drop</dt>
              <dd className="mono">{dropNumber(drop)}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>
                <span className="status" data-state={dropDotState(drop)}>
                  {dropStateText(drop)}
                </span>
              </dd>
            </div>
            {pieces ? (
              <div>
                <dt>Piezas</dt>
                <dd>{pieces}</dd>
              </div>
            ) : null}
            {chapter ? (
              <div>
                <dt>Colores</dt>
                <dd>{chapter.colors}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className={styles.actions} data-reveal>
          <Link href={CATALOG_HREF} className="btn" data-magnetic data-testid="drop-story-cta">
            <RollLabel>Ver las piezas</RollLabel>
            <ArrowIcon className="btn__arrow" />
          </Link>
          {drop && showDetailsLink ? (
            <Link href={dropHref(drop.slug)} className={`arrow-link ${styles.more}`}>
              <span className="link-wind">Detalles del drop</span>
              <ArrowIcon className="btn__arrow" size={16} />
            </Link>
          ) : null}
        </div>
      </div>

      {chapter ? (
        <ul className={styles.shots}>
          {chapter.shots.map((shot, i) => (
            <li key={shot.image} className={styles.shot}>
              <figure className={styles.frame} data-clip>
                <div className={styles.layer} data-parallax="6">
                  <Photo id={shot.image} sizes={SHOT_SIZES[i] ?? SHOT_SIZES[2]!} focal={shot.focal} imgClassName={styles.img} />
                </div>
                <figcaption className={`chip chip--light ${styles.chip}`}>{shot.chip}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/**
 * Siguiente drop: si el catálogo publica uno (anunciado o programado) muestra su
 * código y el contador; si no, un adelanto sin fecha. CTA al registro (#registro).
 */
export function NextDropCard({ next }: { next: Drop | null }) {
  return (
    <aside className={styles.next} aria-labelledby="proximo-drop-title" data-tone="dark" data-reveal>
      <WindStroke className={styles.nextWind} />
      <div className={styles.nextCopy}>
        <p className={`eyebrow ${styles.nextKicker}`}>{next ? "Próximo drop" : "Lo que viene"}</p>
        <h3 id="proximo-drop-title" className={styles.nextTitle}>
          {next ? <span className={`mono ${styles.nextCode}`}>{next.code}</span> : null}{" "}
          <span>{dropsStory.next.title}</span>
        </h3>
        {next?.summary ? <p className={styles.nextSummary}>{next.summary}</p> : null}
        <p className={styles.nextText}>{dropsStory.next.text}</p>
      </div>
      <div className={styles.nextAction}>
        {next ? (
          <div className={styles.countdown}>
            <Countdown drop={next} tone="dark" />
          </div>
        ) : null}
        <Link href="/#registro" className="btn btn--light btn--lg" data-magnetic data-testid="drop-notify">
          <MailIcon size={18} />
          <RollLabel>Avísame</RollLabel>
          <ArrowIcon className="btn__arrow" />
        </Link>
      </div>
    </aside>
  );
}

/**
 * "Cada drop es una dirección." Reemplaza los bloques de drops y lookbook de la
 * portada: el capítulo del DROP 001 con fotos y estado real, y el siguiente drop
 * (solo si el catálogo lo publica) con contador y registro.
 */
export function DropStory({ catalog }: { catalog: Catalog }) {
  const first = firstDrop(catalog);
  const { next } = pickDrops(catalog);

  return (
    <ScrollScene id="drops" className={`section ${styles.section}`} aria-labelledby="drop-story-title">
      <div className="container">
        <header className={styles.head}>
          <p className={`eyebrow ${styles.kicker}`} data-reveal>
            {dropsStory.kicker}
          </p>
          <h2 id="drop-story-title" className={styles.title} data-reveal>
            {dropsStory.title}
          </h2>
          <p className={styles.body} data-reveal>
            {dropsStory.body}
          </p>
        </header>

        <DropChapter catalog={catalog} drop={first} />
        <NextDropCard next={next} />
      </div>
    </ScrollScene>
  );
}
