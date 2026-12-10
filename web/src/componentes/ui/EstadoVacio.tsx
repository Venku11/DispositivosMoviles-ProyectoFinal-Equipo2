import type { ReactNode } from 'react';
import { Teselado } from './Teselado';

/** Estado vacío: tesela, título, texto que enseña qué hacer y una acción opcional. */
export function EstadoVacio({
  titulo,
  texto,
  accion,
  color,
}: {
  titulo: string;
  texto?: ReactNode;
  accion?: ReactNode;
  color?: string | null;
}) {
  return (
    <div className="estado-vacio">
      <Teselado color={color} tam={28} />
      <h2>{titulo}</h2>
      {texto && <p className="suave">{texto}</p>}
      {accion}
    </div>
  );
}
