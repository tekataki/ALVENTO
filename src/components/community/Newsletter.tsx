import type { SiteSettings } from "@/lib/catalog/types";
import { SIGNUP_PROMO } from "@/lib/checkout/promo";
import { confirmedWhatsApp } from "./channels";
import { NewsletterForm } from "./NewsletterForm";
import styles from "./Newsletter.module.css";

/** "15 %" sin que el signo se quede solo en otra línea. */
const NBSP = String.fromCharCode(0xa0);

/**
 * Registro (#registro): 15 % en la primera compra a cambio del correo. Regresa la pared del
 * estudio con la cifra pintada, y enfrente cuelga la etiqueta de la prenda: por un lado se
 * escribe el correo y por el otro sale el código.
 */
export function Newsletter({ settings }: { settings: SiteSettings }) {
  return (
    <section id="registro" className={styles.section} aria-labelledby="registro-title" data-testid="newsletter">
      <div className={`container ${styles.grid}`}>
        <h2 id="registro-title" className={styles.title}>
          <span className={styles.figure}>
            {SIGNUP_PROMO.percent}
            {NBSP}%
          </span>{" "}
          <span className={styles.rest}>en tu primera compra.</span>
        </h2>
        <NewsletterForm whatsappPhone={confirmedWhatsApp(settings)} source="home" />
      </div>
    </section>
  );
}
