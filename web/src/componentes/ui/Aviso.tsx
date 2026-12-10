import type { ReactNode } from 'react';

export type TipoAviso = 'error' | 'exito' | 'aviso' | 'info';

/** Mensaje con ícono y texto (nunca solo color). `accion` pinta un botón de texto, p. ej. "Reintentar". */
export function Aviso({
  tipo,
  children,
  accion,
}: {
  tipo: TipoAviso;
  children: ReactNode;
  accion?: { texto: string; alPulsar: () => void };
}) {
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <span className="aviso-texto">{children}</span>
      {accion && (
        <button type="button" className="boton-texto aviso-accion" onClick={accion.alPulsar}>
          {accion.texto}
        </button>
      )}
    </div>
  );
}
