"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { ChevronDownIcon, CloseIcon, SparkleIcon, TagIcon } from "@/components/ui/icons";
import { findPromo, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatMXN } from "@/lib/money";
import { settle } from "./settle";
import styles from "./PromoField.module.css";

const SIGNUP_HREF = "/#registro";
const NOT_FOUND = "Ese cupón no existe.";

type FocusTarget = "input" | "applied" | "toggle" | null;

/**
 * Cupón del carrito: "¿Tienes cupón?" se despliega en un campo con "Aplicar".
 * Aplicado, se muestra como chip (VIENTO15 · −15 %) con botón para quitarlo.
 * Sin cupón, invita al registro (15 %). Solo se guarda el código, nunca el correo.
 */
export function PromoField({ onNavigate }: { onNavigate?: () => void }) {
  const { promoCode, applyPromo, clearPromo, discount } = useStore();
  const promo = findPromo(promoCode);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const appliedRef = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<FocusTarget>(null);
  const closing = useRef(false);

  const uid = useId();
  const formId = `${uid}-form`;
  const inputId = `${uid}-input`;
  const errorId = `${uid}-error`;

  // Contexto para las animaciones de eventos (se revierten si el componente se desmonta).
  const { context } = useGSAP({ scope: rootRef });

  // Tras abrir el campo, aplicar o quitar el cupón: foco al control que queda y entrada animada.
  useGSAP(
    () => {
      const target = focusAfter.current;
      focusAfter.current = null;
      const motion = !prefersReducedMotion();
      if (target === "input" && formRef.current) {
        const form = formRef.current;
        inputRef.current?.focus({ preventScroll: motion });
        if (motion) {
          gsap.fromTo(
            form,
            { height: 0, opacity: 0, overflow: "hidden" },
            {
              height: "auto",
              opacity: 1,
              duration: 0.42,
              ease: "alvento",
              clearProps: "height,opacity,overflow",
              onComplete: () => form.scrollIntoView({ block: "nearest", behavior: "smooth" }),
            },
          );
        }
      } else if (target === "applied" && appliedRef.current) {
        appliedRef.current.focus({ preventScroll: true });
        const chip = appliedRef.current.querySelector("[data-chip]");
        if (motion && chip) {
          gsap.fromTo(chip, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(2.2)", clearProps: "transform,opacity" });
        }
      } else if (target === "toggle") {
        toggleRef.current?.focus({ preventScroll: true });
      }
    },
    { dependencies: [open, promo?.code], scope: rootRef },
  );

  const shake = () => {
    const field = fieldRef.current;
    if (!field || prefersReducedMotion()) return;
    context.add(() => {
      gsap.fromTo(field, { x: 0 }, { keyframes: { x: [0, -7, 6, -4, 3, 0] }, duration: 0.45, ease: "power1.out", clearProps: "transform" });
    });
  };

  const toggle = () => {
    if (!open) {
      focusAfter.current = "input";
      setOpen(true);
      return;
    }
    const form = formRef.current;
    if (!form || prefersReducedMotion()) {
      setOpen(false);
      setError("");
      return;
    }
    if (closing.current) return;
    closing.current = true;
    const done = settle(800, () => {
      closing.current = false;
      setOpen(false);
      setError("");
    });
    context.add(() => {
      gsap.to(form, { height: 0, opacity: 0, overflow: "hidden", duration: 0.3, ease: "power2.inOut", onComplete: done });
    });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = value.trim();
    if (!code) {
      setError("Escribe tu código.");
      shake();
      inputRef.current?.focus();
      return;
    }
    if (applyPromo(code)) {
      focusAfter.current = "applied";
      setValue("");
      setError("");
      setOpen(false);
      return;
    }
    setError(NOT_FOUND);
    shake();
    inputRef.current?.select();
  };

  const remove = () => {
    focusAfter.current = "toggle";
    clearPromo();
  };

  if (promo) {
    return (
      <div ref={rootRef} className={styles.root}>
        <div ref={appliedRef} className={styles.applied} tabIndex={-1} data-testid="promo-applied">
          <span className={`${styles.icon} ${styles.iconOn}`} aria-hidden="true">
            <TagIcon size={17} />
          </span>
          <div className={styles.appliedText}>
            <p className={styles.title}>Cupón aplicado</p>
            <p className={styles.hint}>
              {discount ? `Ahorras ${formatMXN(discount.amountCents)} en este pedido.` : "ALVENTO lo aplica al confirmar el precio."}
            </p>
            <span className={styles.chip} data-chip data-testid="promo-chip">
              <span className={styles.chipCode}>
                {promo.code} · −{promo.percent}
                {" "}%
              </span>
              <button type="button" className={styles.chipRemove} onClick={remove} aria-label={`Quitar cupón ${promo.code}`} data-testid="promo-remove">
                <CloseIcon size={14} />
              </button>
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={toggleRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={formId}
        onClick={toggle}
        data-testid="promo-toggle"
      >
        <span className={styles.icon} aria-hidden="true">
          <TagIcon size={17} />
        </span>
        <span className={styles.toggleText}>¿Tienes cupón?</span>
        <ChevronDownIcon size={18} className={styles.chev} />
      </button>

      {open ? (
        <form ref={formRef} id={formId} className={styles.form} onSubmit={submit} noValidate>
          <div ref={fieldRef} className={styles.field} data-invalid={error ? "" : undefined}>
            <label htmlFor={inputId} className="sr-only">
              Código de cupón
            </label>
            <input
              ref={inputRef}
              id={inputId}
              className={styles.input}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError("");
              }}
              placeholder="Escribe tu código"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={32}
              aria-invalid={error ? true : undefined}
              aria-describedby={errorId}
              data-testid="promo-input"
            />
            <button type="submit" className={`btn btn--sm ${styles.apply}`} data-testid="promo-apply">
              Aplicar
            </button>
          </div>
          <p id={errorId} className={styles.error} aria-live="polite" data-testid="promo-error">
            {error}
          </p>
        </form>
      ) : null}

      <p className={styles.invite}>
        <SparkleIcon size={15} />
        <span>
          ¿Sin cupón?{" "}
          <Link href={SIGNUP_HREF} className={styles.inviteLink} onClick={onNavigate} data-testid="promo-signup">
            Regístrate y obtén {SIGNUP_PROMO.percent}
            {" "}%
          </Link>
        </span>
      </p>
    </div>
  );
}
