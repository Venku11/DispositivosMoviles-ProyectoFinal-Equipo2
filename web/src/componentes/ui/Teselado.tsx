import type { CSSProperties } from 'react';
import { colorCategoriaSeguro } from '../../lib/colorCategoria';

/**
 * Firma de la app: mosaico de 2 x 2 celdas. Diagonal principal en el color pleno y la opuesta al 55 %.
 * Sin color usa el índigo de la interfaz. Es decorativo (siempre va junto al nombre de la categoría).
 */
export function Teselado({ color, tam = 14 }: { color?: string | null; tam?: number }) {
  const estilo = { '--tesela-lado': `${tam}px` } as CSSProperties & Record<string, string>;
  if (color) estilo['--tesela-color'] = colorCategoriaSeguro(color);
  return (
    <span className="tesela" style={estilo} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
