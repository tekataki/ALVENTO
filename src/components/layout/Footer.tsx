import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { confirmedWhatsApp, formatWhatsAppDisplay, whatsappHref } from "@/components/community/channels";
import { SocialLinks } from "@/components/community/SocialLinks";
import { WhatsAppIcon } from "@/components/ui/icons";
import { footerLinks } from "@/data/navigation";
import type { Catalog } from "@/lib/catalog/types";
import { asset, SITE } from "@/lib/site";
import { FooterMark } from "./FooterMark";
import styles from "./Footer.module.css";

/** Año del build (fecha del catálogo, hora del centro de México): nada de reloj en el render. */
function buildYear(generatedAt: string): string | null {
  const date = new Date(generatedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-MX", { year: "numeric", timeZone: SITE.timeZone }).format(date);
}

/** Cierre: la frase de la marca escrita a mano, los enlaces y el logo a todo lo ancho. */
export function Footer({ catalog }: { catalog: Catalog }) {
  const { settings } = catalog;
  const phone = confirmedWhatsApp(settings);
  const wa = whatsappHref(settings);
  const year = buildYear(catalog.generatedAt);

  return (
    <footer className={`${styles.footer} on-dark`} data-tone="dark" data-header-dark="">
      <div className={`container ${styles.inner}`}>
        <div className={styles.top}>
          {/* eslint-disable-next-line @next/next/no-img-element -- trazo propio en SVG. */}
          <img className={styles.phrase} src={asset("/media/frase.svg")} alt="Let the wind carry you" width={1000} height={234} loading="lazy" />

          <div className={styles.cols}>
            <nav aria-label="Tienda">
              <ul className={styles.list}>
                {footerLinks.shop.map((link) => (
                  <li key={link.id}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Ayuda e historia">
              <ul className={styles.list}>
                {footerLinks.about.map((link) => (
                  <li key={link.id}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className={styles.contact}>
              {phone && wa ? (
                <a href={wa} target="_blank" rel="noopener noreferrer" className={styles.wa} data-testid="footer-whatsapp">
                  <WhatsAppIcon size={22} />
                  {formatWhatsAppDisplay(phone)}
                  <span className="sr-only"> (abre WhatsApp en otra pestaña)</span>
                </a>
              ) : null}
              <SocialLinks social={settings.social} variant="icons" tone="dark" />
            </div>
          </div>
        </div>

        <FooterMark className={styles.mark}>
          <Wordmark decorative className={styles.wordmark} />
        </FooterMark>

        <div className={styles.bottom}>
          <p>
            © {year ? `${year} ` : ""}
            {SITE.name}, streetwear mexicano
          </p>
          <p>El carrito solo recuerda prendas y tallas; tus datos no se guardan aquí.</p>
          <p data-testid="footer-signature">{SITE.signature}</p>
        </div>
      </div>
    </footer>
  );
}
