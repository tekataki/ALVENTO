import type { Metadata } from "next";
import Link from "next/link";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { HelpTile } from "@/components/catalog/HelpTile";
import { ReceiptIcon, TagIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/catalog";
import { publishedProducts } from "@/lib/catalog/queries";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { absoluteUrl } from "@/lib/site";
import styles from "./tienda.module.css";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Hoodies y pants de ALVENTO: siluetas amplias y estructuradas en felpa de 400 g/m². Negro y gris jaspe. Elige color y talla.",
  alternates: { canonical: absoluteUrl("/tienda/") },
  openGraph: { url: absoluteUrl("/tienda/") },
};

export default async function TiendaPage() {
  const catalog = await getCatalog();
  const drop = catalog.drops.find((d) => d.status === "live") ?? null;
  const pieces = publishedProducts(catalog).reduce((n, p) => n + p.colors.length, 0);
  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = whatsappLink(phone, "Hola, ALVENTO 👋 Tengo una duda sobre las prendas del DROP 001.");

  return (
    <div className={styles.page}>
      <header className={`container ${styles.head}`}>
        <div className={styles.headMain}>
          <p className="eyebrow">{drop ? `${drop.code} · Tienda` : "ALVENTO · Tienda"}</p>
          <h1 id="tienda-title" className={styles.title}>
            Tienda
            {pieces ? (
              <span className={`${styles.count} mono`} aria-hidden="true">
                ({pieces})
              </span>
            ) : null}
          </h1>
        </div>
        <div className={styles.headAside}>
          <p className={styles.lead}>Hoodies y pants de silueta amplia en felpa de 400 g/m². Negro y gris jaspe, para ella y para él.</p>
          <ul className={styles.facts}>
            <li>
              <WhatsAppIcon size={18} aria-hidden="true" />
              Pedidos y dudas por WhatsApp
            </li>
            <li>
              <ReceiptIcon size={18} aria-hidden="true" />
              Ticket de tu pedido y factura si la necesitas
            </li>
            <li>
              <TagIcon size={18} aria-hidden="true" />
              <Link href="/#registro" className="link-wind">
                15 % en tu primera compra al registrar tu correo
              </Link>
            </li>
          </ul>
        </div>
      </header>
      <div className={`container ${styles.body}`}>
        <CatalogGrid headingId="tienda-title" priorityFirst syncUrl cardTitleAs="h2" tile={pieces ? <HelpTile whatsappUrl={askUrl} phone={phone} /> : undefined} />
      </div>
    </div>
  );
}
