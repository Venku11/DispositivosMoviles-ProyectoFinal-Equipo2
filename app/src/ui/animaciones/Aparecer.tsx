// Entrada de un bloque: `opacity` 0 a 1 y `translateY` `distancia` a 0, con retraso
// escalonado por índice (tope: ESCALONADO_MAX). Con "reducir movimiento" solo hay un
// fundido corto, sin desplazamiento ni retraso.
//
// Si se da un `id`, cada id se anima una sola vez en toda la vida de la app (un Set a
// nivel de módulo): al volver a montar la misma celda ya aparece en su lugar.
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { curva, duracion, ESCALONADO_MAX, RETRASO_ESCALONADO } from '../tokens/movimiento';
import { useMovimientoReducido } from './useMovimientoReducido';

const idsAnimados = new Set<string>();

export type AparecerProps = {
  // Posición del bloque en su grupo; define el retraso (máximo ESCALONADO_MAX pasos).
  indice?: number;
  // Identificador estable (por ejemplo, el id del lugar) para animar solo la primera vez.
  id?: string;
  // Desplazamiento vertical inicial en dp.
  distancia?: number;
  // Permite a la pantalla apagar la entrada (por ejemplo, celdas que llegan por scroll).
  animar?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Aparecer({
  indice = 0,
  id,
  distancia = 14,
  animar = true,
  style,
  children,
}: AparecerProps) {
  const reducido = useMovimientoReducido();

  // Se decide una sola vez, en el primer render, para que no haya un destello visible.
  const debeAnimar = useRef(animar && (id === undefined || !idsAnimados.has(id))).current;
  const opacidad = useRef(new Animated.Value(debeAnimar ? 0 : 1)).current;
  const desplazamiento = useRef(new Animated.Value(debeAnimar ? distancia : 0)).current;

  useEffect(() => {
    if (!debeAnimar) return undefined;
    if (id !== undefined) idsAnimados.add(id);

    const retraso = Math.min(indice, ESCALONADO_MAX) * RETRASO_ESCALONADO;

    // Sin movimiento no hay desplazamiento: el bloque nace en su lugar y solo se funde.
    if (reducido) desplazamiento.setValue(0);

    const animacion = reducido
      ? Animated.timing(opacidad, {
          toValue: 1,
          duration: duracion.reducida,
          useNativeDriver: true,
        })
      : Animated.parallel([
          Animated.timing(opacidad, {
            toValue: 1,
            duration: duracion.lenta,
            delay: retraso,
            easing: curva.entrada,
            useNativeDriver: true,
          }),
          Animated.timing(desplazamiento, {
            toValue: 0,
            duration: duracion.lenta,
            delay: retraso,
            easing: curva.entrada,
            useNativeDriver: true,
          }),
        ]);

    animacion.start();
    return () => animacion.stop();
    // La entrada ocurre una sola vez al montar; los cambios posteriores no la repiten.
  }, []);

  return (
    <Animated.View
      style={[style, { opacity: opacidad, transform: [{ translateY: desplazamiento }] }]}
    >
      {children}
    </Animated.View>
  );
}
