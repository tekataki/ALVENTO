import Link from "next/link";
import { Photo } from "@/components/Photo";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, WhatsAppIcon } from "@/components/ui/icons";
import styles from "./HelpTile.module.css";

/** "523412187008" → "341 218 7008" (México); otros números, con prefijo. */
export function displayPhone(phone: string): string {
  const national = phone.length === 12 && phone.startsWith("52") ? phone.slice(2) : null;
  if (national) return `${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
  return `+${phone}`;
}

/**
 * Ayuda dentro de la retícula de /tienda: llena el hueco de la última fila con algo
 * útil (WhatsApp para dudas de talla) en lugar de dejarlo vacío. Cuando es una franja
 * ancha suma una foto de la silueta; en celda o en móvil queda solo el texto.
 */
export function HelpTile({ whatsappUrl, phone }: { whatsappUrl: string | null; phone: string | null }) {
  return (
    <div className={styles.tile} data-testid="help-tile">
      <div className={styles.inner}>
        <div className={styles.content}>
          <span className={styles.icon} aria-hidden="true">
            <WhatsAppIcon size={26} />
          </span>
          <div className={styles.copy}>
            <p className="eyebrow">¿Dudas con tu talla?</p>
            <p className={styles.title}>Te ayudamos a elegir.</p>
            <p className={styles.text}>
              Escríbenos por WhatsApp{phone ? ` al ${displayPhone(phone)}` : ""}. Talla, precio y envío se confirman contigo antes de
              pagar.
            </p>
          </div>
          <div className={styles.actions}>
            {whatsappUrl ? (
              <a className="btn" href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-testid="help-whatsapp">
                <WhatsAppIcon size={18} />
                <RollLabel>Escribir por WhatsApp</RollLabel>
              </a>
            ) : null}
            <Link href="/lookbook/" className="btn btn--ghost">
              <RollLabel>Ver looks</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        </div>
        <div className={styles.media} aria-hidden="true">
          <Photo id="look-gris-perfil" sizes="(max-width: 899px) 50vw, 34vw" alt="" imgClassName={styles.img} />
          <span className={`chip chip--light ${styles.mediaChip}`}>Silueta amplia · hombro caído</span>
        </div>
      </div>
    </div>
  );
}
