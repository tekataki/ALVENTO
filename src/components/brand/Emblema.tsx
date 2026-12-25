import type { SVGProps } from "react";
import { EMBLEMA } from "@/data/marca.generated";

type EmblemaProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "children">;

/** Estrella asimétrica con su órbita. Decorativo; color = currentColor. */
export function Emblema(props: EmblemaProps) {
  return (
    <svg viewBox={`0 0 ${EMBLEMA.w} ${EMBLEMA.h}`} fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d={EMBLEMA.arc1} data-arco="1" />
      <path d={EMBLEMA.arc2} data-arco="2" />
      <path d={EMBLEMA.star} data-estrella="" />
    </svg>
  );
}

/** Solo la estrella (marcadores sobre foto, viñetas). */
export function Estrella(props: EmblemaProps) {
  return (
    <svg viewBox="20 0 870 860" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d={EMBLEMA.star} />
    </svg>
  );
}
