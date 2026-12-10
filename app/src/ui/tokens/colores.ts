// Paleta B "Tinta Politécnica". Fuente de verdad de todos los colores de la app.
// Las pantallas y el kit nunca escriben hex ni rgba(): todo sale de aquí.
//
// Tres matices con rol fijo: índigo estructura y actúa, guinda es la identidad
// (favoritos, eventos, rol) y turquesa es únicamente la realidad aumentada.
export const colores = {
  // --- Claves históricas (mismos nombres que usan las pantallas actuales) ---
  primario: '#26357A',
  primarioTexto: '#FFFFFF',
  // Debe seguir siendo un hex de 6 dígitos: se inyecta en el CSS del visor 3D.
  fondo: '#F2F4FA',
  superficie: '#FFFFFF',
  texto: '#141A33',
  textoSuave: '#535B78',
  borde: '#DCE1F0',
  error: '#B3261E',
  exito: '#17714A',

  // --- Índigo ---
  primarioClaro: '#E1E6F8',
  primarioPresionado: '#1B2760',
  primarioBrillo: '#33459B',

  // --- Guinda IPN (identidad: favoritos, eventos, rol) ---
  secundario: '#742143',
  secundarioClaro: '#F6E6EC',

  // --- Turquesa (solo realidad aumentada) ---
  acento: '#00B8A9',
  acentoTexto: '#032B27',
  acentoSobreClaro: '#00776D',
  acentoSobreOscuro: '#5BE0D3',

  // --- Neutros tintados de índigo ---
  superficieSuave: '#E8ECF7',
  bordeCampo: '#737C9E',
  esqueleto: '#E4E8F4',

  // --- Semánticos ---
  exitoClaro: '#E3F3EA',
  errorClaro: '#FDECEA',
  aviso: '#8A5A00',
  avisoClaro: '#FFF3D6',

  // --- Sobre fondos oscuros (cristal oscuro, cámara, visor 3D) ---
  textoSobreOscuro: '#FFFFFF',
  textoSuaveSobreOscuro: '#D5DAF0',
  favoritoSobreOscuro: '#FFB3CA',

  // --- Cristal y velo ---
  cristalClaro: 'rgba(255, 255, 255, 0.86)',
  cristalOscuro: 'rgba(20, 26, 51, 0.78)',
  velo: 'rgba(10, 14, 36, 0.62)',

  // --- Auxiliares de interacción (valores de DESIGN.md, nombrados para no repetirlos) ---
  anilloFoco: 'rgba(38, 53, 122, 0.16)',
  ondaToque: 'rgba(38, 53, 122, 0.12)',
  haloMarco: 'rgba(20, 26, 51, 0.55)',
  indicadorSobreOscuro: 'rgba(255, 255, 255, 0.18)',
  pistaSobreOscuro: 'rgba(255, 255, 255, 0.18)',
  transparente: 'transparent',
};

export type NombreColor = keyof typeof colores;

// Los colores de categoría vienen de la base de datos: se muestran tal cual si son
// un hex válido (#RGB o #RRGGBB). Si falta o no es válido se usa el índigo primario.
const HEX_VALIDO = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function colorCategoriaSeguro(color?: string | null): string {
  if (typeof color !== 'string') return colores.primario;
  const limpio = color.trim();
  return HEX_VALIDO.test(limpio) ? limpio : colores.primario;
}
