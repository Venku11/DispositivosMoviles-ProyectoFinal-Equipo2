// Cuadrícula de 8 dp con medios pasos de 4.
export const espacio = {
  xxs: 2,
  xs: 4,
  s: 8,
  sm: 12,
  m: 16,
  ml: 20,
  l: 24,
  xl: 32,
  xxl: 48,
};

// Compatibilidad: `radio` sigue siendo el NÚMERO 12 (las pantallas hacen `radio - 4`,
// `radio * 2`). El resto de la escala va en `radios`.
export const radio = 12;

export const radios = {
  s: 8,
  m: 12,
  campo: 14,
  l: 20,
  xl: 28,
  pill: 999,
};

// Objetivo táctil mínimo de Android (Material): 48 x 48 dp.
export const ALTURA_TACTIL = 48;

// Barra de pestañas flotante: alto y distancia al borde físico (más el inset inferior).
export const ALTURA_BARRA = 64;
export const MARGEN_BARRA = 12;

// Medidas de los controles del kit.
export const MARGEN_PANTALLA = 16;
export const alturas = {
  control: 52,
  controlCompacto: 48,
  chip: 40,
  campo: 52,
  insignia: 24,
  fila: 64,
} as const;
