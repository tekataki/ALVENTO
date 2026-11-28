import type { SVGProps } from "react";
import { WORDMARK } from "@/data/wordmark.generated";

type WordmarkProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "children"> & {
  /** Decorativo (otra referencia semántica nombra la marca). */
  decorative?: boolean;
  title?: string;
  [key: `data-${string}`]: string | undefined;
};

/** Wordmark ALVENTO en trazos (Archivo ExtraBold), color = currentColor. */
export function Wordmark({ decorative = false, title = "ALVENTO", ...rest }: WordmarkProps) {
  return (
    <svg
      viewBox={WORDMARK.viewBox}
      preserveAspectRatio="xMidYMid meet"
      fill="currentColor"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      focusable="false"
      {...rest}
    >
      <path d={WORDMARK.d} />
    </svg>
  );
}

export const WORDMARK_RATIO = WORDMARK.width / WORDMARK.height;
