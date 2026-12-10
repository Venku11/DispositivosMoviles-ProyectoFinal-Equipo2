// Escala tipográfica: una sola familia (la del sistema: Roboto en Android) con pesos
// 400, 500 y 700. Los tamaños están en sp por omisión (siguen la fuente del sistema).
// Una pantalla usa como máximo cuatro de estos roles.
import type { TextStyle } from 'react-native';

export const tipografia = {
  titulo: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.2 },
  encabezado: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  subtitulo: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  cuerpo: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  cuerpoChico: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  etiqueta: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  boton: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  // Mínimo absoluto: 12 sp.
  etiquetaChica: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.3 },
} satisfies Record<string, TextStyle>;

// Porcentajes, fechas y "1 / 3": los dígitos no bailan al cambiar.
export const numerosTabulares = {
  fontVariant: ['tabular-nums'],
} satisfies TextStyle;

// Donde la altura del control es fija se limita cuánto crece la fuente del sistema.
export const escalaFuenteMax = {
  control: 1.3,
  barra: 1.15,
  insignia: 1.15,
} as const;
