// Dock de las pantallas de detalle (lugar, evento, visor), que no tienen barra de
// pestañas: cristal claro de radio 28, margen de 16 dp y anclado a `useEspacioDock()`.
// Los hijos (botones) se reparten en fila; para repartir el ancho se les da `flex: 1`.
import type { ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { useEspacioDock } from '../hooks/useEspacioDock';
import { zIndex } from '../tokens/capas';
import { alturas, espacio, MARGEN_PANTALLA, radios } from '../tokens/espaciado';
import { cristal } from '../tokens/sombras';

export type BarraAccionesProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onLayout?: (evento: LayoutChangeEvent) => void;
};

// Alto del dock con botones de 52 dp: sirve a las pantallas para reservar espacio
// debajo del contenido (se suma a `useEspacioDock()`).
export const ALTURA_BARRA_ACCIONES = alturas.control + espacio.s * 2;

export function BarraAcciones({ children, style, onLayout }: BarraAccionesProps) {
  const inferior = useEspacioDock();

  return (
    <View
      style={[cristal.claro, estilos.barra, { bottom: inferior }, style]}
      accessibilityRole="toolbar"
      onLayout={onLayout}
    >
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: MARGEN_PANTALLA,
    right: MARGEN_PANTALLA,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    padding: espacio.s,
    borderRadius: radios.xl,
    zIndex: zIndex.barra,
  },
});
