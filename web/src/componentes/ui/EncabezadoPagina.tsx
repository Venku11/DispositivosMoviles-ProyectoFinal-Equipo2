import type { ReactNode } from 'react';

/** Encabezado de página: título (h1), insignia opcional, subtítulo y acciones a la derecha. */
export function EncabezadoPagina({
  titulo,
  subtitulo,
  acciones,
  insignia,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  acciones?: ReactNode;
  insignia?: ReactNode;
}) {
  return (
    <header className="encabezado encabezado-barra">
      <div className="encabezado-texto">
        <div className="encabezado-titulo">
          <h1>{titulo}</h1>
          {insignia}
        </div>
        {subtitulo && <p className="suave">{subtitulo}</p>}
      </div>
      {acciones && <div className="encabezado-acciones">{acciones}</div>}
    </header>
  );
}
