// Marco del escáner: cuatro esquinas de doble anillo (turquesa sobre oscuro con un halo
// oscuro 2 dp más grueso) para que se vea sobre papel blanco y sobre cámara oscura.
// Con `pulso` la opacidad late (0.6 a 1, 1.6 s); sin él queda fijo. Es solo la forma:
// no captura toques ni lee la cámara. El bucle se detiene al apagar `pulso` y al desmontar.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useMovimientoReducido } from '../animaciones/useMovimientoReducido';
import { colores } from '../tokens/colores';
import { OPACIDAD_REDUCIDA } from '../tokens/movimiento';

export type MarcoEscanerProps = {
  lado?: number;
  // Activar solo cuando no hay ficha a la vista y la pestaña está enfocada.
  pulso?: boolean;
  style?: StyleProp<ViewStyle>;
};

const BRAZO = 36;
const GROSOR = 5;
const HALO = 2;
const RADIO_ESQUINA = 14;
const OPACIDAD_MINIMA = 0.6;
const MEDIO_CICLO = 800;

type Esquina = 'superiorIzquierda' | 'superiorDerecha' | 'inferiorIzquierda' | 'inferiorDerecha';

const ESQUINAS: Esquina[] = [
  'superiorIzquierda',
  'superiorDerecha',
  'inferiorIzquierda',
  'inferiorDerecha',
];

// Una esquina es una caja con solo dos bordes (los de su ángulo) y el radio exterior.
function estiloEsquina(
  esquina: Esquina,
  grosor: number,
  brazo: number,
  color: string,
  desborde: number,
): ViewStyle {
  const base: ViewStyle = {
    position: 'absolute',
    width: brazo,
    height: brazo,
    borderColor: color,
  };
  const radio = RADIO_ESQUINA + desborde;

  switch (esquina) {
    case 'superiorIzquierda':
      return {
        ...base,
        top: -desborde,
        left: -desborde,
        borderTopWidth: grosor,
        borderLeftWidth: grosor,
        borderTopLeftRadius: radio,
      };
    case 'superiorDerecha':
      return {
        ...base,
        top: -desborde,
        right: -desborde,
        borderTopWidth: grosor,
        borderRightWidth: grosor,
        borderTopRightRadius: radio,
      };
    case 'inferiorIzquierda':
      return {
        ...base,
        bottom: -desborde,
        left: -desborde,
        borderBottomWidth: grosor,
        borderLeftWidth: grosor,
        borderBottomLeftRadius: radio,
      };
    case 'inferiorDerecha':
      return {
        ...base,
        bottom: -desborde,
        right: -desborde,
        borderBottomWidth: grosor,
        borderRightWidth: grosor,
        borderBottomRightRadius: radio,
      };
  }
}

export function MarcoEscaner({ lado = 240, pulso = false, style }: MarcoEscanerProps) {
  const reducido = useMovimientoReducido();
  const opacidad = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!pulso) {
      opacidad.setValue(1);
      return undefined;
    }
    if (reducido) {
      opacidad.setValue(OPACIDAD_REDUCIDA);
      return undefined;
    }

    opacidad.setValue(1);
    const bucle = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidad, {
          toValue: OPACIDAD_MINIMA,
          duration: MEDIO_CICLO,
          useNativeDriver: true,
        }),
        Animated.timing(opacidad, {
          toValue: 1,
          duration: MEDIO_CICLO,
          useNativeDriver: true,
        }),
      ]),
    );
    bucle.start();
    return () => bucle.stop();
  }, [pulso, reducido, opacidad]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: lado, height: lado, opacity: opacidad }, style]}
    >
      <View style={StyleSheet.absoluteFill}>
        {/* Halo oscuro: 2 dp más grueso por cada lado que el trazo turquesa. */}
        {ESQUINAS.map((esquina) => (
          <View
            key={`halo-${esquina}`}
            style={estiloEsquina(esquina, GROSOR + 2 * HALO, BRAZO + 2 * HALO, colores.haloMarco, HALO)}
          />
        ))}
        {ESQUINAS.map((esquina) => (
          <View
            key={esquina}
            style={estiloEsquina(esquina, GROSOR, BRAZO, colores.acentoSobreOscuro, 0)}
          />
        ))}
      </View>
    </Animated.View>
  );
}
