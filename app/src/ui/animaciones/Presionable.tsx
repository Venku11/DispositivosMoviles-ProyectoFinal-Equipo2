// Pressable con respuesta de escala (0.97, resorte nativo). Con "reducir movimiento" no
// hay escala: la respuesta es un fundido corto de opacidad.
//
// Estructura: un envoltorio animado (lleva `style`: tamaño, margen y material, incluida
// la sombra) y un Pressable interior que recorta (lleva `estiloInterior`: relleno y
// disposición de los hijos). Así el contenedor con `boxShadow` nunca lleva
// `overflow: 'hidden'` y la onda de Android sigue la forma redondeada.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colores } from '../tokens/colores';
import { duracion, resorte } from '../tokens/movimiento';
import { useMovimientoReducido } from './useMovimientoReducido';

const OPACIDAD_PRESIONADO_REDUCIDO = 0.85;

type EstiloEnvoltorio = StyleProp<ViewStyle> | ((estado: { pressed: boolean }) => StyleProp<ViewStyle>);

export type PresionableProps = Omit<PressableProps, 'style' | 'children'> & {
  // Escala al presionar. Por omisión 0.97.
  escala?: number;
  // Estilo del envoltorio animado. Puede ser una función para cambiar el material al
  // presionar (por ejemplo, la sombra `hundido` de un botón).
  style?: EstiloEnvoltorio;
  // Estilo del Pressable interior (relleno, flexDirection, alineación de los hijos).
  estiloInterior?: StyleProp<ViewStyle>;
  // Onda de Android para piezas planas.
  conOnda?: boolean;
  // Opacidad en reposo (por ejemplo 0.45 deshabilitado). Se combina con la de la presión.
  opacidad?: number;
  children?: ReactNode | ((estado: PressableStateCallbackType) => ReactNode);
};

const estiloBaseInterior: ViewStyle = { flexGrow: 1 };
// La onda se recorta con el radio del Pressable; el envoltorio (con la sombra) no recorta.
const estiloConOnda: ViewStyle = { overflow: 'hidden' };

export function Presionable({
  escala = 0.97,
  style,
  estiloInterior,
  conOnda = false,
  opacidad = 1,
  disabled,
  onPressIn,
  onPressOut,
  children,
  ...resto
}: PresionableProps) {
  const reducido = useMovimientoReducido();
  const valorEscala = useRef(new Animated.Value(1)).current;
  const valorOpacidad = useRef(new Animated.Value(1)).current;
  const [presionado, setPresionado] = useState(false);
  const estiloEsFuncion = typeof style === 'function';
  const opacidadFinal = useMemo(
    () => (opacidad === 1 ? valorOpacidad : Animated.multiply(valorOpacidad, opacidad)),
    [opacidad, valorOpacidad],
  );

  const animar = useCallback(
    (presionando: boolean) => {
      if (reducido) {
        Animated.timing(valorOpacidad, {
          toValue: presionando ? OPACIDAD_PRESIONADO_REDUCIDO : 1,
          duration: duracion.presion,
          useNativeDriver: true,
        }).start();
        return;
      }
      Animated.spring(valorEscala, {
        toValue: presionando ? escala : 1,
        stiffness: resorte.presion.stiffness,
        damping: resorte.presion.damping,
        mass: resorte.presion.mass,
        useNativeDriver: true,
      }).start();
    },
    [escala, reducido, valorEscala, valorOpacidad],
  );

  // Si la pieza se deshabilita o se desmonta con el dedo encima, se deja en reposo.
  useEffect(() => {
    return () => {
      valorEscala.stopAnimation();
      valorOpacidad.stopAnimation();
    };
  }, [valorEscala, valorOpacidad]);

  useEffect(() => {
    if (disabled) {
      animar(false);
      setPresionado(false);
    }
  }, [disabled, animar]);

  const alPresionar = (evento: GestureResponderEvent) => {
    animar(true);
    if (estiloEsFuncion) setPresionado(true);
    onPressIn?.(evento);
  };

  const alSoltar = (evento: GestureResponderEvent) => {
    animar(false);
    if (estiloEsFuncion) setPresionado(false);
    onPressOut?.(evento);
  };

  const estiloExterior = estiloEsFuncion ? style({ pressed: presionado }) : style;

  return (
    <Animated.View
      style={[estiloExterior, { opacity: opacidadFinal, transform: [{ scale: valorEscala }] }]}
    >
      <Pressable
        {...resto}
        disabled={disabled}
        onPressIn={alPresionar}
        onPressOut={alSoltar}
        android_ripple={conOnda ? { color: colores.ondaToque, borderless: false } : undefined}
        style={[estiloBaseInterior, conOnda && estiloConOnda, estiloInterior]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
