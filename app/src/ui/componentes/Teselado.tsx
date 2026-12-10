// Firma de la app: mosaico de 2 x 2 celdas redondeadas. La diagonal principal va en el
// color pleno y la opuesta al 55 % de opacidad. Marca la categoría de un lugar y late en
// esqueletos y esperas con el pulso compartido (un solo bucle para toda la app).
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePulso } from '../animaciones/PulsoProvider';
import { colorCategoriaSeguro } from '../tokens/colores';

export type TamanoTeselado = 14 | 20 | 28;

export type TeseladoProps = {
  // Color de la categoría (viene de la base de datos). Ausente o inválido: índigo.
  color?: string | null;
  tamano?: TamanoTeselado;
  // Las diagonales alternan opacidad con el pulso compartido.
  animado?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SEPARACION = 2;
const OPACIDAD_DIAGONAL = 0.55;
const PROPORCION_RADIO = 0.3;

export function Teselado({ color, tamano = 14, animado = false, style }: TeseladoProps) {
  const relleno = colorCategoriaSeguro(color);
  const celda = (tamano - SEPARACION) / 2;
  const estiloCelda = {
    width: celda,
    height: celda,
    borderRadius: celda * PROPORCION_RADIO,
    backgroundColor: relleno,
  };

  return (
    <View
      style={[{ width: tamano, height: tamano, gap: SEPARACION }, estilos.fila, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {animado ? (
        <TeseladoAnimado estiloCelda={estiloCelda} />
      ) : (
        <>
          <View style={estiloCelda} />
          <View style={[estiloCelda, estilos.diagonalSecundaria]} />
          <View style={[estiloCelda, estilos.diagonalSecundaria]} />
          <View style={estiloCelda} />
        </>
      )}
    </View>
  );
}

// Una diagonal sigue el valor `v` del pulso y la otra `1.55 - v`.
function TeseladoAnimado({ estiloCelda }: { estiloCelda: ViewStyle }) {
  const pulso = usePulso();
  const contraria = pulso.interpolate({
    inputRange: [0.5, 1],
    outputRange: [1.05, OPACIDAD_DIAGONAL],
    extrapolate: 'clamp',
  });

  return (
    <>
      <Animated.View style={[estiloCelda, { opacity: pulso }]} />
      <Animated.View style={[estiloCelda, { opacity: contraria }]} />
      <Animated.View style={[estiloCelda, { opacity: contraria }]} />
      <Animated.View style={[estiloCelda, { opacity: pulso }]} />
    </>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap' },
  diagonalSecundaria: { opacity: OPACIDAD_DIAGONAL },
});
