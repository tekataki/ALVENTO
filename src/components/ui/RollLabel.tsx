/**
 * Texto que "rueda" en hover dentro de un .btn (o de un elemento con .roll-host).
 * La copia inferior es aria-hidden: el nombre accesible no se duplica.
 */
export function RollLabel({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll__inner">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </span>
  );
}
