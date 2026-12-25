"use client";

import { useRef, useState } from "react";
import { Recorte } from "@/components/garment/Recorte";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, CheckIcon } from "@/components/ui/icons";
import { availabilityOf, checkPurchasable, colorOf, priceOf, productById, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, SizeCode } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import { formatMXN } from "@/lib/money";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./Fit.module.css";

const HOODIE = "prd_hoodie_estructura_01";
const PANTS = "prd_pants_estructura_01";

const LOOKS = [
  { colorId: "negro", label: "Negro", image: "fit-negro" },
  { colorId: "gris-jaspe", label: "Gris jaspe", image: "fit-gris" },
] as const;

type Pick = Record<"hoodie" | "pants", SizeCode | null>;

/**
 * El conjunto completo: hoodie y pants del mismo color, dos tallas y un botón. Es la compra más
 * corta para quien quiere el conjunto que vio en la foto.
 */
export function Fit() {
  const { catalog, allowReference, addToCart, openPanel, announce } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const [look, setLook] = useState(0);
  const [pick, setPick] = useState<Pick>({ hoodie: null, pants: null });
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const hoodie = productById(catalog, HOODIE);
  const pants = productById(catalog, PANTS);
  const current = LOOKS[look]!;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const media = rootRef.current?.querySelector("[data-fit-foto]");
        if (!media) return;
        gsap.fromTo(media, { yPercent: 0 }, { yPercent: -3.6, ease: "none", scrollTrigger: { trigger: rootRef.current, start: "top bottom", end: "bottom top", scrub: 0.4 } });
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  const sellable = (p: Product | null) => {
    if (!p || p.status !== "published" || !p.variants[0]) return false;
    const check = checkPurchasable(catalog, p, p.variants[0], allowReference);
    return check.ok || (check.reason !== "drop_not_live" && check.reason !== "not_published");
  };
  if (!hoodie || !pants || !sellable(hoodie) || !sellable(pants)) return null;

  const choose = (index: number) => {
    setLook(index);
    setPick({ hoodie: null, pants: null });
    setMessage("");
    setDone(false);
  };

  const pieces = [
    { key: "hoodie" as const, product: hoodie, name: "Hoodie" },
    { key: "pants" as const, product: pants, name: "Pants" },
  ];
  const prices = pieces.map((p) => priceOf(p.product, null, allowReference).cents);
  const total = prices.every((c) => c !== null) ? prices.reduce<number>((a, b) => a + (b ?? 0), 0) : null;
  const ready = pick.hoodie !== null && pick.pants !== null;

  const add = () => {
    if (!ready) {
      const missing = !pick.hoodie ? "hoodie" : "pants";
      setMessage(`Falta la talla de tu ${missing}.`);
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-fit="${missing}"] button:not(:disabled)`)?.focus();
      return;
    }
    let failed = "";
    for (const piece of pieces) {
      const variant = variantsOfColor(piece.product, current.colorId).find((v) => v.size === pick[piece.key]);
      const result = variant ? addToCart(variant.id, 1) : null;
      if (!result?.ok) failed = `Ya tienes en tu carrito todo lo que hay de ${piece.name.toLowerCase()} en ${pick[piece.key]}.`;
    }
    void flyToCart(rootRef.current?.querySelector("[data-fit-mini] img"));
    setMessage(failed);
    setDone(true);
    announce(failed || "El conjunto completo está en tu carrito.");
  };

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="fit-title">
      <div className={styles.media}>
        <div className={styles.mover} data-fit-foto>
          {LOOKS.map((l, i) => (
            <Photo
              key={l.colorId}
              id={l.image}
              sizes="(max-width: 899px) 150vw, 72vw"
              alt={i === look ? undefined : ""}
              className={styles.picture}
              imgClassName={styles.img}
              style={{ opacity: i === look ? 1 : 0 }}
            />
          ))}
        </div>
      </div>

      <div className={styles.panel}>
        <h2 id="fit-title" className="titulo">
          Llévate el conjunto completo.
        </h2>
        <p className={styles.lead}>Hoodie y pants del mismo color. Elige tus dos tallas y se agregan juntos.</p>

        <div className={styles.colors} role="group" aria-label="Color del conjunto">
          {LOOKS.map((l, i) => (
            <button key={l.colorId} type="button" className={styles.color} aria-pressed={i === look} onClick={() => choose(i)} data-testid={`fit-${l.colorId}`}>
              <span style={{ background: colorOf(hoodie, l.colorId).swatch }} aria-hidden="true" />
              {l.label}
            </button>
          ))}
        </div>

        <div className={styles.pieces}>
          {pieces.map((piece, n) => {
            const color = colorOf(piece.product, current.colorId);
            const price = prices[n];
            return (
              <div key={piece.key} className={styles.piece} data-fit={piece.key} role="group" aria-label={`Talla de ${piece.name}`}>
                <span className={styles.mini} data-fit-mini aria-hidden="true">
                  {color.cutout ? <Recorte id={color.cutout.front} sizes="96px" /> : null}
                </span>
                <div className={styles.pieceText}>
                  <p className={styles.pieceName}>
                    {piece.name}
                    <span>{price !== null && price !== undefined ? formatMXN(price) : "Por cotizar"}</span>
                  </p>
                  <div className={styles.sizes}>
                    {variantsOfColor(piece.product, current.colorId).map((v) => {
                      const state = availabilityOf(v);
                      const off = state === "sold_out" || state === "unavailable";
                      return (
                        <button
                          key={v.id}
                          type="button"
                          className={styles.size}
                          disabled={off}
                          aria-pressed={pick[piece.key] === v.size}
                          aria-label={off ? `${piece.name}, talla ${v.size}, agotada` : `${piece.name}, talla ${v.size}`}
                          data-testid={`fit-${piece.key}-${v.size}`}
                          onClick={() => {
                            setPick((p) => ({ ...p, [piece.key]: v.size }));
                            setMessage("");
                            setDone(false);
                          }}
                        >
                          {v.size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.actions}>
          {done && !message ? (
            <button type="button" className="btn btn--lg btn--block" onClick={(e) => openPanel("cart", e.currentTarget)} data-testid="fit-cart">
              <CheckIcon size={20} /> Listo, ver mi carrito
              <ArrowIcon className="btn__arrow" />
            </button>
          ) : (
            <button type="button" className="btn btn--lg btn--block" onClick={add} data-testid="fit-add">
              Agregar los dos{total !== null ? `, ${formatMXN(total)}` : ""}
            </button>
          )}
          <p className={styles.message} role="status">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}
