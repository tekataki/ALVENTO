/**
 * STUB (agente B la reemplaza): cinta en movimiento con los textos de marca.
 * Props acordadas: items, tone ("dark" | "light"), speed (px/s aprox.).
 */
export function Marquee({ items }: { items: readonly string[]; tone?: "dark" | "light"; speed?: number }) {
  return (
    <div aria-hidden="true" style={{ overflow: "hidden", whiteSpace: "nowrap", padding: "18px 0", background: "var(--black)", color: "var(--white)" }}>
      {items.join("  ·  ")}
    </div>
  );
}
