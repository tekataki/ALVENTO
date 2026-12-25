"use client";

import { useId, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { PlusIcon } from "@/components/ui/icons";
import styles from "./Entrega.module.css";

/**
 * Datos opcionales que ahorran mensajes: nombre, ciudad, factura y nota. Van dentro del
 * mensaje de WhatsApp y no se guardan en ningún lado. Si solo se aparta (`reserveOnly`), basta
 * el nombre: todavía no hay nada que enviar ni que facturar.
 */
export function Entrega({ reserveOnly = false }: { reserveOnly?: boolean }) {
  const { customer, setCustomer, invoiceRequested, setInvoiceRequested } = useStore();
  const id = useId();
  const [noting, setNoting] = useState(false);
  const showNote = !reserveOnly && (noting || customer.note !== "");

  return (
    <fieldset className={styles.root} data-testid="cart-entrega">
      <legend>
        {reserveOnly ? "¿A nombre de quién?" : "¿A dónde va?"} <span>Opcional</span>
      </legend>
      <div className={styles.pair} data-solo={reserveOnly ? "" : undefined}>
        <div>
          <label htmlFor={`${id}-n`}>Tu nombre</label>
          <input
            id={`${id}-n`}
            value={customer.name}
            onChange={(e) => setCustomer({ name: e.target.value })}
            autoComplete="given-name"
            autoCapitalize="words"
            enterKeyHint={reserveOnly ? "done" : "next"}
            maxLength={60}
            data-testid="customer-name"
          />
        </div>
        {reserveOnly ? null : (
          <div>
            <label htmlFor={`${id}-c`}>Tu ciudad</label>
            <input
              id={`${id}-c`}
              value={customer.city}
              onChange={(e) => setCustomer({ city: e.target.value })}
              autoComplete="address-level2"
              autoCapitalize="words"
              enterKeyHint="done"
              maxLength={60}
              data-testid="customer-city"
            />
          </div>
        )}
      </div>

      {reserveOnly ? null : (
        <div className={styles.extras}>
          <button
            type="button"
            role="switch"
            aria-checked={invoiceRequested}
            className={styles.switch}
            onClick={() => setInvoiceRequested(!invoiceRequested)}
            data-testid="invoice-toggle"
          >
            <span className={styles.track} aria-hidden="true" />
            Necesito factura
          </button>
          {showNote ? null : (
            <button type="button" className={styles.addNote} onClick={() => setNoting(true)} data-testid="note-toggle">
              <PlusIcon size={16} /> Agregar nota
            </button>
          )}
        </div>
      )}

      {showNote ? (
        <div className={styles.note}>
          <label htmlFor={`${id}-t`}>Nota para tu pedido</label>
          <textarea
            id={`${id}-t`}
            rows={2}
            value={customer.note}
            onChange={(e) => setCustomer({ note: e.target.value })}
            maxLength={240}
            // Aparece porque la persona tocó "Agregar nota": el foco va directo a escribir.
            autoFocus={noting}
            data-testid="customer-note"
          />
        </div>
      ) : null}
    </fieldset>
  );
}
