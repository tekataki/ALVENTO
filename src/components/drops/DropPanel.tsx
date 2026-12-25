import Link from "next/link";
import { Photo } from "@/components/Photo";
import { ArrowIcon } from "@/components/ui/icons";
import type { Drop } from "@/lib/catalog/types";
import { dropHref } from "@/lib/routes";
import { Countdown } from "./Countdown";
import styles from "./DropPanel.module.css";

/** Celular y tableta parada usan la foto vertical de cada campaña. */
const VERTICAL = "(max-width: 767px), (orientation: portrait) and (max-width: 1199px)";
const vertical = (id: string) => (id.endsWith("-h") ? { id: id.replace(/-h$/, "-v"), media: VERTICAL, sizes: "100vw" } : undefined);

/**
 * Un drop a pantalla completa: su foto de campaña, su número y qué se puede hacer hoy con
 * él. La foto se apaga hacia la noche, así un drop sigue al otro sin que se vea un corte.
 * `page` = es el encabezado de su propia página.
 */
export function DropPanel({ drop, page = false }: { drop: Drop; page?: boolean }) {
  const Title = page ? "h1" : "h2";
  const live = drop.status === "live";
  const upcoming = drop.status === "announced" || drop.status === "scheduled";
  const id = `drop-${drop.slug}`;

  return (
    <section className={styles.panel} data-header-overlay="" aria-labelledby={id}>
      {drop.heroImage ? (
        <Photo
          id={drop.heroImage}
          mobile={vertical(drop.heroImage)}
          sizes="(min-aspect-ratio: 16/9) 100vw, 178vh"
          priority={page}
          className={styles.picture}
          imgClassName={styles.img}
        />
      ) : null}
      <div className={`container ${styles.content}`}>
        <Title id={id} className={styles.code}>
          {drop.code}
          {drop.name ? <span>{drop.name}</span> : null}
        </Title>
        <p className={styles.summary}>{drop.summary}</p>
        {live ? null : (
          <div className={styles.countdown}>
            <Countdown drop={drop} />
          </div>
        )}
        <div className={styles.actions}>
          <Link href={page ? "#prendas-del-drop" : dropHref(drop.slug)} className="btn btn--lg">
            {upcoming ? "Aparta la tuya" : "Ver las prendas"}
            <ArrowIcon className="btn__arrow" />
          </Link>
          {upcoming ? (
            <Link href="/#registro" className="btn btn--glass btn--lg" data-testid="drop-notify">
              Avísame
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
