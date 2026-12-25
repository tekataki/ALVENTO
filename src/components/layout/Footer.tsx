import Link from "next/link";
import { confirmedWhatsApp, formatWhatsAppDisplay, whatsappHref } from "@/components/community/channels";
import { SocialLinks } from "@/components/community/SocialLinks";
import { WhatsAppIcon } from "@/components/ui/icons";
import { footerLinks } from "@/data/navigation";
import type { Catalog } from "@/lib/catalog/types";
import { SITE } from "@/lib/site";
import { FooterStar } from "./FooterStar";
import styles from "./Footer.module.css";

/** Año del build (fecha del catálogo, hora del centro de México): nada de reloj en el render. */
function buildYear(generatedAt: string): string | null {
  const date = new Date(generatedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-MX", { year: "numeric", timeZone: SITE.timeZone }).format(date);
}

/** Cierre: la estrella girando, los enlaces y ya. */
export function Footer({ catalog }: { catalog: Catalog }) {
  const { settings } = catalog;
  const phone = confirmedWhatsApp(settings);
  const wa = whatsappHref(settings);
  const year = buildYear(catalog.generatedAt);

  return (
    <footer className={styles.footer}>
      <FooterStar />

      <div className={`container ${styles.inner}`}>
        <nav className={styles.links} aria-label="Pie de página">
          <ul>
            {[...footerLinks.shop, ...footerLinks.about].map((link) => (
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

        <div className={styles.bottom}>
          <p>
            © {year ? `${year} ` : ""}
            {SITE.name}, streetwear mexicano
          </p>
          <p>Tu carrito se guarda solo en este aparato.</p>
          <p data-testid="footer-signature">{SITE.signature}</p>
        </div>
      </div>
    </footer>
  );
}
