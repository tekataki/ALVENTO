"use client";

import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon, InfoIcon, RulerIcon, WhatsAppIcon } from "@/components/ui/icons";
import { productById } from "@/lib/catalog/queries";
import type { SizeCode } from "@/lib/catalog/types";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import styles from "./SizeGuideDialog.module.css";

const SIZES: SizeCode[] = ["S", "M", "L", "XL"];

/** Guía de tallas: medidas de la ficha técnica (solo lo medido; el resto, por confirmar). */
export function SizeGuideDialog() {
  const { panel, closePanel, sizeGuideProductId, catalog } = useStore();
  const product = sizeGuideProductId ? productById(catalog, sizeGuideProductId) : null;
  const guide = product?.sizeGuide ?? null;
  const open = panel === "sizeguide" && guide !== null;
  const measured = new Set(guide?.measuredSizes ?? []);
  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = product ? whatsappLink(phone, `Hola, ALVENTO 👋 Tengo una duda de talla con ${product.name}.`) : null;

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="sizeguide-title" placement="center" className={styles.panel} testId="size-guide">
      <div className={styles.head}>
        <span className={styles.badge} aria-hidden="true">
          <RulerIcon size={22} />
        </span>
        <div className={styles.titles}>
          <p className="label muted">Guía de tallas</p>
          <h2 id="sizeguide-title" className={styles.title}>
            {guide?.title ?? "Guía de tallas"}
          </h2>
        </div>
        <button type="button" className={styles.close} aria-label="Cerrar guía de tallas" onClick={() => closePanel()} data-autofocus>
          <CloseIcon />
        </button>
      </div>
      {guide ? (
        <div className={styles.body}>
          <p className={styles.how}>
            <InfoIcon size={18} aria-hidden="true" />
            <span>Mide una prenda que te quede bien, extendida sobre una superficie plana, y compárala con estas medidas.</span>
          </p>
          <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Medidas por talla">
            <table className={styles.table}>
              <caption className="sr-only">Medidas de {guide.title} en centímetros, con la prenda extendida</caption>
              <thead>
                <tr>
                  <th scope="col">Medida</th>
                  {SIZES.map((s) => (
                    <th key={s} scope="col" data-measured={measured.has(s) ? "" : undefined}>
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {guide.rows.map((row) => (
                  <tr key={row.code}>
                    <th scope="row">
                      <span className={`${styles.code} mono`}>{row.code}</span>
                      {row.label}
                    </th>
                    {SIZES.map((s) => (
                      <td key={s} data-pending={row.values[s] ? undefined : ""} data-measured={measured.has(s) ? "" : undefined}>
                        {row.values[s] ?? (
                          <>
                            <span aria-hidden="true">—</span>
                            <span className="sr-only">Por confirmar</span>
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${styles.note} muted`}>{guide.note}</p>
          {askUrl ? (
            <a className={`btn btn--ghost ${styles.ask}`} href={askUrl} target="_blank" rel="noopener noreferrer" data-testid="size-guide-whatsapp">
              <WhatsAppIcon size={18} />
              ¿Dudas? Pregunta por WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}
    </Sheet>
  );
}
