import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import styles from "./CampaignTile.module.css";

interface Props {
  href: string;
  image: string;
  eyebrow: string;
  title: string;
  text?: string;
  cta: string;
  testId?: string;
}

/**
 * Tarjeta de campaña que llena el espacio de la retícula: franja a todo lo ancho
 * cuando la fila está completa, o celda junto a las prendas cuando queda hueco.
 * Toda la tarjeta es el enlace; el botón es solo visual.
 */
export function CampaignTile({ href, image, eyebrow, title, text, cta, testId }: Props) {
  return (
    <Link href={href} className={`${styles.tile} roll-host`} data-testid={testId}>
      <Photo id={image} sizes="(max-width: 899px) 100vw, 60vw" alt="" className={styles.photo} imgClassName={styles.img} />
      <span className={styles.shade} aria-hidden="true" />
      <span className={styles.body}>
        <span className={`eyebrow ${styles.eyebrow}`}>{eyebrow}</span>
        <span className={styles.title}>{title}</span>
        {text ? <span className={styles.text}>{text}</span> : null}
        <span className={styles.cta}>
          <RollLabel>{cta}</RollLabel>
          <ArrowIcon className={styles.arrow} />
        </span>
      </span>
    </Link>
  );
}
