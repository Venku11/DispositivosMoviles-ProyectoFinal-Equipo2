// Presentación: los colores de categoría vienen de la base de datos y se muestran tal cual si son
// un hex válido (#RGB o #RRGGBB). Si falta o no es válido se usa el índigo primario.
// Misma regla que colorCategoriaSeguro de app/src/ui/tokens/colores.ts.
const INDIGO_PRIMARIO = '#26357A';
const HEX_VALIDO = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function colorCategoriaSeguro(color?: string | null): string {
  if (typeof color !== 'string') return INDIGO_PRIMARIO;
  const limpio = color.trim();
  return HEX_VALIDO.test(limpio) ? limpio : INDIGO_PRIMARIO;
}
