"use client";

import { useId } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, ReceiptIcon } from "@/components/ui/icons";
import styles from "./InvoiceSwitch.module.css";

/**
 * "Necesito factura": interruptor accesible (role="switch") que viaja en el ticket de
 * WhatsApp. Toda la fila es el control (área táctil amplia). No se persiste.
 */
export function InvoiceSwitch() {
  const { invoiceRequested, setInvoiceRequested } = useStore();
  const uid = useId();
  const labelId = `${uid}-label`;
  const hintId = `${uid}-hint`;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={invoiceRequested}
      aria-labelledby={labelId}
      aria-describedby={hintId}
      className={styles.row}
      onClick={() => setInvoiceRequested(!invoiceRequested)}
      data-testid="invoice-toggle"
    >
      <span className={styles.icon} aria-hidden="true">
        <ReceiptIcon size={17} />
      </span>
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          Necesito factura
        </span>
        <span id={hintId} className={styles.hint}>
          Te pediremos tus datos fiscales por WhatsApp.
        </span>
      </span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb}>
          <CheckIcon size={12} />
        </span>
      </span>
    </button>
  );
}
