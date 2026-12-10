// Contenedor con tres materiales: arcilla (lo que se toca), plana (agrupa filas) y
// cristal (lo que flota). El contenedor con sombra no recorta; con `onPress` usa
// `Presionable` (escala nativa) y el Pressable interior recorta con el mismo radio.
import type { ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { colores } from '../tokens/colores';
import { espacio, radios } from '../tokens/espaciado';
import { arcilla, arcillaLigera, cristal } from '../tokens/sombras';

export type VarianteTarjeta = 'clay' | 'plana' | 'cristalClaro' | 'cristalOscuro';

export type TarjetaProps = Pick<
  ViewProps,
  'accessibilityLabel' | 'accessibilityHint' | 'accessible' | 'onLayout' | 'testID'
> & {
  variante?: VarianteTarjeta;
  onPress?: () => void;
  // Relleno interior. Por omisión: 6 en arcilla (bandeja), 0 en plana, 16 en cristal.
  padding?: number;
  radio?: number;
  // Usa el respaldo de arcilla ligera (sin degradado ni sombra interior) en esta tarjeta.
  ligera?: boolean;
  // Arcilla de nivel 2 (elemento flotante de arcilla, como la tarjeta elegida del mapa).
  alta?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const PADDING_POR_VARIANTE: Record<VarianteTarjeta, number> = {
  clay: 6,
  plana: 0,
  cristalClaro: espacio.m,
  cristalOscuro: espacio.m,
};

function materialDe(variante: VarianteTarjeta, ligera: boolean, alta: boolean): ViewStyle {
  switch (variante) {
    case 'clay':
      if (ligera) return arcillaLigera.tarjeta;
      return alta ? arcilla.tarjetaAlta : arcilla.tarjeta;
    case 'plana':
      return {
        backgroundColor: colores.superficie,
        borderWidth: 1,
        borderColor: colores.borde,
      };
    case 'cristalClaro':
      return cristal.claro;
    case 'cristalOscuro':
      return cristal.oscuro;
  }
}

export function Tarjeta({
  variante = 'clay',
  onPress,
  padding,
  radio = radios.l,
  ligera = false,
  alta = false,
  children,
  style,
  accessibilityLabel,
  accessibilityHint,
  accessible,
  onLayout,
  testID,
}: TarjetaProps) {
  const relleno = padding ?? PADDING_POR_VARIANTE[variante];
  const material = materialDe(variante, ligera, alta);
  const forma: ViewStyle = { borderRadius: radio };

  if (onPress) {
    return (
      <Presionable
        onPress={onPress}
        // En la web "button" se dibuja como <button>, y una tarjeta con botones dentro (el
        // corazón de favoritos) quedaría con <button> anidados, que el navegador no permite.
        accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        testID={testID}
        style={[material, forma, style]}
        estiloInterior={[forma, { padding: relleno, overflow: 'hidden' }]}
      >
        {children}
      </Presionable>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessible={accessible}
      onLayout={onLayout}
      testID={testID}
      style={[material, forma, { padding: relleno }, style]}
    >
      {children}
    </View>
  );
}