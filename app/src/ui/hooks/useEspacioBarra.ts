// Espacio que ocupa la barra de pestañas flotante, calculado a partir de los insets del
// sistema (navegación por gestos o por tres botones). Ninguna pantalla escribe 100, 110
// o 112: usa estos valores.
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ALTURA_BARRA, MARGEN_BARRA } from '../tokens/espaciado';

// Separación entre la barra y lo que flota justo encima, y entre eso y el contenido.
const SEPARACION_SOBRE_BARRA = 8;

export type EspacioBarra = {
  // Distancia de la barra al borde físico de la pantalla (`bottom` de la barra).
  inferiorBarra: number;
  // `bottom` de lo que flota justo encima de la barra (tarjeta del mapa, píldora o
  // panel de código, ficha fija).
  anclaSobreBarra: number;
  // `paddingBottom` de listas y scrolls de pestaña.
  rellenoContenido: number;
};

export function useEspacioBarra(): EspacioBarra {
  const { bottom } = useSafeAreaInsets();

  return useMemo(() => {
    const inferiorBarra = bottom + MARGEN_BARRA;
    const anclaSobreBarra = inferiorBarra + ALTURA_BARRA + SEPARACION_SOBRE_BARRA;
    const rellenoContenido = anclaSobreBarra + SEPARACION_SOBRE_BARRA;
    return { inferiorBarra, anclaSobreBarra, rellenoContenido };
  }, [bottom]);
}
