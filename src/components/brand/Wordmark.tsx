import type { SVGProps } from "react";
import { WORDMARK } from "@/data/marca.generated";

type WordmarkProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "children"> & {
  /** Decorativo (otra referencia semántica nombra la marca). */
  decorative?: boolean;
  title?: string;
  [key: `data-${string}`]: string | undefined;
};

/** Logotipo ALVENTO con la punta de la estrella que lo atraviesa. Color = currentColor. */
export function Wordmark({ decorative = false, title = "ALVENTO", ...rest }: WordmarkProps) {
  return (
    <svg
      viewBox={`0 0 ${WORDMARK.w} ${WORDMARK.h}`}
      preserveAspectRatio="xMidYMid meet"
      fill="currentColor"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      focusable="false"
      {...rest}
    >
      <path d={WORDMARK.letras} fillRule="evenodd" data-letras="" />
      <path d={WORDMARK.puntas} data-puntas="" />
    </svg>
  );
}
