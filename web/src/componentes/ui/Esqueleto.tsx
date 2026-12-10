/** Bloque que late con opacidad mientras carga. Decorativo: el aviso de carga va en `EsqueletoFilas`. */
export function Esqueleto({
  alto,
  ancho,
  className,
}: {
  alto?: number | string;
  ancho?: number | string;
  className?: string;
}) {
  return (
    <span
      className={`esqueleto${className ? ` ${className}` : ''}`}
      style={{ height: alto, width: ancho }}
      aria-hidden="true"
    />
  );
}

/** Filas de esqueleto del alto de una fila de tabla, con aviso para lectores de pantalla. */
export function EsqueletoFilas({ filas = 5 }: { filas?: number }) {
  return (
    <div className="esqueleto-grupo" role="status" aria-busy="true">
      <span className="solo-lector">Cargando…</span>
      {Array.from({ length: filas }, (_, i) => (
        <Esqueleto key={i} className="esqueleto-fila" />
      ))}
    </div>
  );
}
