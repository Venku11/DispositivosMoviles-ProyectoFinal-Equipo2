// Duraciones, curvas y resortes. Se anima con `Animated` de React Native y
// `useNativeDriver: true`, solo `opacity` y `transform` (nada de sombras, colores ni tamaños).
import { Easing } from 'react-native';

export const duracion = {
  presion: 90,
  rapida: 150,
  normal: 220,
  lenta: 320,
  // Cada sentido del pulso de esqueletos (0.5 a 1 y de regreso).
  pulso: 900,
  // Con "reducir movimiento" toda entrada se reduce a un fundido de esta duración.
  reducida: 120,
} as const;

export const curva = {
  // Exponencial de salida: todo lo que aparece.
  entrada: Easing.bezier(0.16, 1, 0.3, 1),
  // Todo lo que desaparece (más corta que la entrada).
  salida: Easing.bezier(0.7, 0, 0.84, 0),
};

export const resorte = {
  presion: { stiffness: 420, damping: 28, mass: 0.8 },
  indicador: { stiffness: 180, damping: 22, mass: 0.8 },
  pop: { stiffness: 260, damping: 10, mass: 0.7 },
} as const;

// Entrada escalonada: el índice se recorta a este tope y cada paso retrasa 45 ms.
export const ESCALONADO_MAX = 7;
export const RETRASO_ESCALONADO = 45;

// Opacidad fija de esqueletos y marco del escáner con "reducir movimiento".
export const OPACIDAD_REDUCIDA = 0.7;
