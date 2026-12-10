// Corazón de favoritos de 48 dp en cristal claro (sobre una foto o en la cabecera). El
// "pop" reacciona a `esFavorito`; la lógica de favoritos vive en la pantalla que lo usa.
// El lugar donde flota (esquina de la foto, cabecera) lo decide la pantalla con `style`.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Animated, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { usePopCorazon } from '../animaciones/usePopCorazon';
import { colores } from '../tokens/colores';
import { ALTURA_TACTIL } from '../tokens/espaciado';
import { cristal } from '../tokens/sombras';

export type BotonCorazonProps = {
  esFavorito: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function BotonCorazon({ esFavorito, onPress, style }: BotonCorazonProps) {
  const pop = usePopCorazon(esFavorito);

  return (
    <Presionable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={esFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      style={[cristal.claro, estilos.corazon, style]}
      estiloInterior={estilos.interior}
    >
      <Animated.View style={pop}>
        <MaterialCommunityIcons
          name={esFavorito ? 'heart' : 'heart-outline'}
          size={24}
          color={esFavorito ? colores.secundario : colores.primario}
        />
      </Animated.View>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  corazon: {
    width: ALTURA_TACTIL,
    height: ALTURA_TACTIL,
    borderRadius: ALTURA_TACTIL / 2,
  },
  interior: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ALTURA_TACTIL / 2,
  },
});
