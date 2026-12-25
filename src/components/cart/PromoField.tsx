"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { celebrar } from "@/components/community/Celebracion";
import { useStore } from "@/components/store/StoreProvider";
import { CloseIcon } from "@/components/ui/icons";
import { findPromo, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatMXN } from "@/lib/money";
import styles from "./PromoField.module.css";

type FocusTarget = "input" | "applied" | null;

/**
 * Código de atleta o de descuento, siempre a la vista. Aplicado, el emblema da una vuelta y
 * se lee a quién se apoya y cuánto se ahorra. Solo se guarda el código, nunca el correo.
 */
export function PromoField({ onNavigate }: { onNavigate?: () => void }) {
  const { promoCode, applyPromo, clearPromo, discount } = useStore();
  const promo = findPromo(promoCode);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const appliedRef = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<FocusTarget>(null);
  const uid = useId();

  const { contextSafe } = useGSAP({ scope: rootRef });

  // Al aplicar o quitar, el foco va a lo que reemplaza al control que se fue.
  useGSAP(
    () => {
      const target = focusAfter.current;
      focusAfter.current = null;
      if (target === "input") inputRef.current?.focus({ preventScroll: true });
      if (target !== "applied" || !appliedRef.current) return;
      appliedRef.current.focus({ preventScroll: true });
      if (prefersReducedMotion()) return;
      gsap
        .timeline()
        .fromTo(appliedRef.current, { scale: 0.96 }, { scale: 1, duration: 0.6, ease: "back.out(2.4)", clearProps: "transform" }, 0)
        .fromTo("[data-promo-emblema]", { rotationY: -300, scale: 0.6 }, { rotationY: 0, scale: 1, duration: 1.1, ease: "alvento", clearProps: "transform" }, 0);
    },
    { dependencies: [promo?.code], scope: rootRef },
  );

  const shake = contextSafe(() => {
    if (prefersReducedMotion()) return;
    gsap.fromTo("[data-promo-campo]", { x: 0 }, { keyframes: { x: [0, -7, 6, -4, 3, 0] }, duration: 0.45, ease: "power1.out", clearProps: "transform" });
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim()) {
      setError("Escribe tu código.");
      inputRef.current?.focus();
      return;
    }
    if (applyPromo(value)) {
      const nuevo = findPromo(value);
      if (nuevo) void celebrar(nuevo.percent, rootRef.current);
      focusAfter.current = "applied";
      setValue("");
      setError("");
      return;
    }
    setError("Ese código no existe. Revísalo con quien te lo pasó.");
    shake();
    inputRef.current?.select();
  };

  const remove = () => {
    focusAfter.current = "input";
    clearPromo();
  };

  return (
    <div ref={rootRef} className={styles.root}>
      {promo ? (
        <div ref={appliedRef} className={styles.applied} tabIndex={-1} data-testid="promo-applied">
          <Emblema className={styles.emblem} data-promo-emblema="" />
          <div className={styles.text}>
            <p className={styles.code} data-testid="promo-chip">
              {promo.code}, −{promo.percent} %
            </p>
            <p>
              {promo.athlete ? `Apoyas a ${promo.athlete.name}. ` : ""}
              {discount ? `Ahorras ${formatMXN(discount.amountCents)}.` : "Lo aplicamos cuando te demos el precio."}
            </p>
          </div>
          <button type="button" className={styles.remove} onClick={remove} aria-label={`Quitar el código ${promo.code}`} data-testid="promo-remove">
            <CloseIcon size={19} />
          </button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <label htmlFor={uid}>Código de atleta o de descuento</label>
          <div className={styles.field} data-promo-campo="" data-invalid={error ? "" : undefined}>
            <input
              ref={inputRef}
              id={uid}
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError("");
              }}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={24}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${uid}-msg`}
              data-testid="promo-input"
            />
            <button type="submit" className="btn btn--sm" data-testid="promo-apply">
              Aplicar
            </button>
          </div>
          <p id={`${uid}-msg`} className={styles.message} data-error={error ? "" : undefined} aria-live="polite" data-testid="promo-error">
            {error || (
              <>
                ¿No tienes?{" "}
                <Link href="/#registro" onClick={onNavigate} data-testid="promo-signup">
                  Te damos {SIGNUP_PROMO.percent} % en tu primera compra
                </Link>
              </>
            )}
          </p>
        </form>
      )}
    </div>
  );
}
