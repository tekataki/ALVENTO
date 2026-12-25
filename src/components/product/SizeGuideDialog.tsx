"use client";

import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon, WhatsAppIcon } from "@/components/ui/icons";
import { productById } from "@/lib/catalog/queries";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import styles from "./SizeGuideDialog.module.css";

/** Guía de tallas: medidas de la ficha técnica, solo de las tallas que ya se midieron. */
export function SizeGuideDialog() {
  const { panel, closePanel, sizeGuideProductId, catalog } = useStore();
  const product = sizeGuideProductId ? productById(catalog, sizeGuideProductId) : null;
  const guide = product?.sizeGuide ?? null;
  const open = panel === "sizeguide" && guide !== null;
  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = product ? whatsappLink(phone, `Hola, ALVENTO 👋 Tengo una duda de talla con ${product.name}.`) : null;

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="sizeguide-title" placement="center" className={styles.panel} testId="size-guide">
      <div className={styles.head}>
        <h2 id="sizeguide-title" className={styles.title}>
          Guía de tallas
        </h2>
        <button type="button" className={styles.close} aria-label="Cerrar guía de tallas" onClick={() => closePanel()} data-autofocus>
          <CloseIcon />
        </button>
      </div>
      {guide ? (
        <div className={styles.body}>
          <p className={styles.how}>Extiende en una mesa una prenda que te quede bien, mídela y compárala con esta.</p>
          <table className={styles.table}>
            <caption>{guide.title}</caption>
            <thead>
              <tr>
                <th scope="col">Medida</th>
                {guide.measuredSizes.map((s) => (
                  <th key={s} scope="col">
                    Talla {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {guide.rows.map((row) => (
                <tr key={row.code}>
                  <th scope="row">{row.label}</th>
                  {guide.measuredSizes.map((s) => (
                    <td key={s}>{row.values[s] ?? "Por confirmar"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.note}>Las medidas de las demás tallas se publican al confirmar la producción. Si dudas entre dos, escríbenos y te ayudamos.</p>
          {askUrl ? (
            <a className="btn btn--lg btn--block" href={askUrl} target="_blank" rel="noopener noreferrer" data-testid="size-guide-whatsapp">
              <WhatsAppIcon size={20} />
              Ayúdenme con mi talla
              <span className="sr-only"> (abre WhatsApp en otra pestaña)</span>
            </a>
          ) : null}
        </div>
      ) : null}
    </Sheet>
  );
}
