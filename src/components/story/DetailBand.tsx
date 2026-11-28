import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, LayersIcon, ScissorsIcon, SparkleIcon } from "@/components/ui/icons";
import { detailStory } from "@/data/story";
import { getCatalog } from "@/lib/catalog";
import { productById } from "@/lib/catalog/queries";
import { productHref } from "@/lib/routes";
import { ScrollScene } from "./ScrollScene";
import styles from "./DetailBand.module.css";

/** Acabados confirmados (ficha técnica): puff print, firma bordada y flatlock. */
const DETAILS = [
  { Icon: SparkleIcon, label: "Puff print" },
  { Icon: ScissorsIcon, label: "Firma bordada" },
  { Icon: LayersIcon, label: "Costuras flatlock" },
] as const;

const SHOTS = [
  { id: "detalle-puff-negro", chip: "Negro", side: "a", drift: "-9", chipTone: "chip--light" },
  { id: "detalle-puff-gris", chip: "Gris jaspe", side: "b", drift: "9", chipTone: "" },
] as const;

/**
 * "Nada que gritar." Dos detalles del wordmark en relieve que flotan en sentidos
 * opuestos con el scroll, el texto de detalle y el CTA a la prenda (solo si su ficha
 * está publicada; si no, a la historia).
 */
export async function DetailBand() {
  const catalog = await getCatalog();
  const hoodie = productById(catalog, "prd_hoodie_estructura_01");
  const cta =
    hoodie && hoodie.status === "published"
      ? { href: productHref(hoodie.slug), label: "Ver la prenda" }
      : { href: "/historia/", label: "Conoce la historia" };

  // El <figcaption> debe ser hijo directo del <figure>: la figura es el bloque que flota.
  const shot = (s: (typeof SHOTS)[number]) => (
    <div key={s.id} className={styles.shot} data-side={s.side}>
      <figure className={styles.drift} data-drift={s.drift}>
        <div className={styles.frame}>
          <Photo id={s.id} sizes="(max-width: 899px) 46vw, 30vw" focal={[50, 34]} imgClassName={styles.img} />
        </div>
        <figcaption className={`chip ${s.chipTone} ${styles.chip}`}>{s.chip}</figcaption>
      </figure>
    </div>
  );

  return (
    <ScrollScene id="detalle" className={`section ${styles.band}`} aria-labelledby="detalle-title">
      <div className={`container ${styles.grid}`}>
        {shot(SHOTS[0])}

        <div className={styles.copy}>
          <p className={`eyebrow ${styles.kicker}`} data-reveal>
            {detailStory.kicker}
          </p>
          <h2 id="detalle-title" className={styles.title} data-reveal>
            <span className={styles.lead}>{detailStory.title.lead}</span> <span className={`serif ${styles.accent}`}>{detailStory.title.accent}</span>
          </h2>
          <p className={styles.text} data-reveal>
            {detailStory.text}
          </p>
          <ul className={styles.details} data-reveal>
            {DETAILS.map(({ Icon, label }) => (
              <li key={label} className={styles.detail}>
                <Icon size={18} />
                {label}
              </li>
            ))}
          </ul>
          <div className={styles.cta} data-reveal>
            <Link href={cta.href} className="btn btn--lg" data-magnetic data-testid="detail-cta">
              <RollLabel>{cta.label}</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        </div>

        {shot(SHOTS[1])}
      </div>
    </ScrollScene>
  );
}
