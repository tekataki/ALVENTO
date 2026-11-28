"use client";

import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon } from "@/components/ui/icons";
import { productById } from "@/lib/catalog/queries";
import type { SizeCode } from "@/lib/catalog/types";
import styles from "./SizeGuideDialog.module.css";

const SIZES: SizeCode[] = ["S", "M", "L", "XL"];

export function SizeGuideDialog() {
  const { panel, closePanel, sizeGuideProductId, catalog } = useStore();
  const product = sizeGuideProductId ? productById(catalog, sizeGuideProductId) : null;
  const guide = product?.sizeGuide ?? null;
  const open = panel === "sizeguide" && guide !== null;

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="sizeguide-title" placement="center" className={styles.panel} testId="size-guide">
      <div className={styles.head}>
        <div>
          <p className="label muted">Guía de tallas</p>
          <h2 id="sizeguide-title" className={styles.title}>
            {guide?.title ?? "Guía de tallas"}
          </h2>
        </div>
        <button type="button" className="icon-btn" aria-label="Cerrar guía de tallas" onClick={() => closePanel()} data-autofocus>
          <CloseIcon />
        </button>
      </div>
      {guide ? (
        <div className={styles.body}>
          <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Medidas por talla">
            <table className={styles.table}>
              <caption className="sr-only">Medidas de {guide.title} en centímetros, con la prenda extendida</caption>
              <thead>
                <tr>
                  <th scope="col">Medida</th>
                  {SIZES.map((s) => (
                    <th key={s} scope="col">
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
                      <td key={s} data-pending={row.values[s] ? undefined : ""}>
                        {row.values[s] ?? <span aria-label="Por confirmar">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${styles.note} muted`}>{guide.note}</p>
        </div>
      ) : null}
    </Sheet>
  );
}
