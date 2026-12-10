// Materiales: plano (sin sombra), arcilla (lo que se toca) y cristal (lo que flota).
// Recetas de DESIGN.md "Elevation & Depth", con `boxShadow` (con `inset`) y
// `backgroundImage` de React Native 0.88. No hay BlurView ni librerías de degradado.
//
// Reglas: (a) toda sombra lleva desplazamiento y desenfoque; (b) el contenedor con
// `boxShadow` no lleva `overflow: 'hidden'` (se usa un envoltorio y un interior que
// recorta); (c) máximo tres capas por elemento; (d) las sombras no se animan; (e) nunca
// `elevation` en cristal (mancha el vidrio translúcido en Android).
import type { ViewStyle } from 'react-native';

import { colores } from './colores';

// Interruptor único. En `true` toda la app cambia a `arcillaLigera` (sin degradado ni
// sombra interior) por si `boxShadow`/`inset` se ve mal o va lento en un Android de gama baja.
export const MODO_ARCILLA_LIGERA = false;

export const clay = {
  // Nivel 1: tarjeta de lista (la sombra interior no se pinta bajo los hijos opacos).
  tarjeta: {
    backgroundColor: '#FFFFFF',
    backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #F6F8FD 100%)',
    boxShadow: [
      { offsetX: 0, offsetY: 8, blurRadius: 20, spreadDistance: -4, color: 'rgba(38, 53, 122, 0.18)' },
      { offsetX: 0, offsetY: 2, blurRadius: 2, color: 'rgba(255, 255, 255, 0.95)', inset: true },
      { offsetX: 0, offsetY: -3, blurRadius: 6, color: 'rgba(38, 53, 122, 0.08)', inset: true },
    ],
  },
  // Nivel 2: tarjeta elegida en el mapa, elemento flotante de arcilla.
  tarjetaAlta: {
    backgroundColor: '#FFFFFF',
    backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #F6F8FD 100%)',
    boxShadow: [
      { offsetX: 0, offsetY: 14, blurRadius: 30, spreadDistance: -6, color: 'rgba(38, 53, 122, 0.26)' },
      { offsetX: 0, offsetY: 2, blurRadius: 2, color: 'rgba(255, 255, 255, 0.95)', inset: true },
      { offsetX: 0, offsetY: -3, blurRadius: 6, color: 'rgba(38, 53, 122, 0.08)', inset: true },
    ],
  },
  // Botón primario (índigo): más caída, luz y sombra interiores más marcadas.
  botonPrimario: {
    backgroundColor: '#26357A',
    backgroundImage: 'linear-gradient(180deg, #33459B 0%, #26357A 100%)',
    boxShadow: [
      { offsetX: 0, offsetY: 8, blurRadius: 16, spreadDistance: -2, color: 'rgba(38, 53, 122, 0.38)' },
      { offsetX: 0, offsetY: 2, blurRadius: 2, color: 'rgba(255, 255, 255, 0.30)', inset: true },
      { offsetX: 0, offsetY: -3, blurRadius: 6, color: 'rgba(10, 16, 52, 0.35)', inset: true },
    ],
  },
  // Botón AR (turquesa): texto #032B27; el pie del degradado sigue en 4.84:1 o más.
  botonAR: {
    backgroundColor: '#00B8A9',
    backgroundImage: 'linear-gradient(180deg, #19C6B8 0%, #00B8A9 55%, #00A396 100%)',
    boxShadow: [
      { offsetX: 0, offsetY: 8, blurRadius: 16, spreadDistance: -2, color: 'rgba(0, 120, 110, 0.38)' },
      { offsetX: 0, offsetY: 2, blurRadius: 2, color: 'rgba(255, 255, 255, 0.35)', inset: true },
      { offsetX: 0, offsetY: -3, blurRadius: 6, color: 'rgba(0, 70, 64, 0.30)', inset: true },
    ],
  },
  // Botón tonal y chips activos pequeños: una caída y una luz.
  suave: {
    boxShadow: [
      { offsetX: 0, offsetY: 4, blurRadius: 10, spreadDistance: -2, color: 'rgba(38, 53, 122, 0.16)' },
      { offsetX: 0, offsetY: 1, blurRadius: 1, color: 'rgba(255, 255, 255, 0.9)', inset: true },
    ],
  },
  // Estado presionado de botones: la pieza "se hunde" (se cambia el arreglo al presionar).
  hundido: {
    boxShadow: [
      { offsetX: 0, offsetY: 2, blurRadius: 4, spreadDistance: -1, color: 'rgba(38, 53, 122, 0.30)' },
      { offsetX: 0, offsetY: 3, blurRadius: 6, color: 'rgba(10, 16, 52, 0.35)', inset: true },
    ],
  },
} satisfies Record<string, ViewStyle>;

// Respaldo para Android de gama baja: sombra nativa teñida (Android 9+), sin degradado
// ni sombra interior.
export const arcillaLigera = {
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    elevation: 3,
    shadowColor: '#26357A',
  },
  boton: { elevation: 3, shadowColor: '#26357A' },
} satisfies Record<string, ViewStyle>;

// Cristal sin desenfoque real (decisión de diseño): alfa + degradado superior + borde claro
// + filo interior. Nunca `elevation`; el orden se resuelve con `zIndex`.
export const cristal = {
  claro: {
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 60%)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    boxShadow: [
      { offsetX: 0, offsetY: 8, blurRadius: 24, spreadDistance: -6, color: 'rgba(20, 26, 51, 0.22)' },
      { offsetX: 0, offsetY: 1, blurRadius: 0, color: 'rgba(255, 255, 255, 0.9)', inset: true },
    ],
  },
  oscuro: {
    backgroundColor: 'rgba(20, 26, 51, 0.78)',
    backgroundImage: 'linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 55%)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    boxShadow: [
      { offsetX: 0, offsetY: 10, blurRadius: 28, spreadDistance: -8, color: 'rgba(5, 8, 25, 0.45)' },
      { offsetX: 0, offsetY: 1, blurRadius: 0, color: 'rgba(255, 255, 255, 0.22)', inset: true },
    ],
  },
} satisfies Record<string, ViewStyle>;

// Lo que usa el kit: las recetas de arcilla ya resueltas según `MODO_ARCILLA_LIGERA`.
// `hundido` y `suave` son capas que se suman al fondo propio del componente.
export const arcilla = {
  tarjeta: (MODO_ARCILLA_LIGERA ? arcillaLigera.tarjeta : clay.tarjeta) as ViewStyle,
  tarjetaAlta: (MODO_ARCILLA_LIGERA
    ? { ...arcillaLigera.tarjeta, elevation: 6 }
    : clay.tarjetaAlta) as ViewStyle,
  botonPrimario: (MODO_ARCILLA_LIGERA
    ? { backgroundColor: colores.primario, ...arcillaLigera.boton }
    : clay.botonPrimario) as ViewStyle,
  botonAR: (MODO_ARCILLA_LIGERA
    ? { backgroundColor: colores.acento, ...arcillaLigera.boton }
    : clay.botonAR) as ViewStyle,
  suave: (MODO_ARCILLA_LIGERA ? { elevation: 2, shadowColor: colores.primario } : clay.suave) as ViewStyle,
  hundido: (MODO_ARCILLA_LIGERA ? { elevation: 0 } : clay.hundido) as ViewStyle,
};

export const sombras = { clay, cristal, arcillaLigera, arcilla };
