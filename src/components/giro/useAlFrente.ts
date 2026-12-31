import { useEffect, useState, type RefObject } from "react";

/** La foto que está dando la cara en una vuelta. */
const DE_FRENTE = "[data-cara='front'] > [data-lado='front'] img, [data-cara='back'] > [data-lado='back'] img";

/**
 * En celular solo se ve una pieza a la vez. Al elegir otra, la anterior se queda en su lugar hasta
 * que la foto de la nueva está lista para pintarse: así el escenario nunca se queda vacío. Las
 * fotos de todas se bajan desde que la sección está cerca, aunque todavía no se vean.
 *
 * `piezas` es el selector de cada una dentro de `rootRef`, en el mismo orden que `activa`.
 */
export function useAlFrente(rootRef: RefObject<HTMLElement | null>, piezas: string, activa: number): number {
  const [alFrente, setAlFrente] = useState(activa);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const cerca = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        cerca.disconnect();
        root.querySelectorAll<HTMLImageElement>(DE_FRENTE).forEach((img) => (img.loading = "eager"));
      },
      { rootMargin: "800px 0px" },
    );
    cerca.observe(root);
    return () => cerca.disconnect();
  }, [rootRef]);

  useEffect(() => {
    const img = rootRef.current?.querySelectorAll(piezas)[activa]?.querySelector<HTMLImageElement>(DE_FRENTE);
    let vigente = true;
    const pasa = () => {
      if (vigente) setAlFrente(activa);
    };
    if (img) {
      img.loading = "eager";
      img.decode().then(pasa, pasa);
    } else pasa();
    return () => {
      vigente = false;
    };
  }, [rootRef, piezas, activa]);

  return alFrente;
}
