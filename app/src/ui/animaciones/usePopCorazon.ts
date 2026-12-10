// "Pop" del corazón de favoritos: la escala pasa de 1 a 1.28 y vuelve a 1 con resorte
// cada vez que cambia `activo`. La vista reacciona a la prop; la lógica de favoritos no
// cambia. Con "reducir movimiento" no hay escala. No se anima en el primer render.
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

import { duracion, resorte } from '../tokens/movimiento';
import { useMovimientoReducido } from './useMovimientoReducido';

const ESCALA_POP = 1.28;

export function usePopCorazon(activo: boolean) {
  const reducido = useMovimientoReducido();
  const escala = useRef(new Animated.Value(1)).current;
  const anterior = useRef(activo);

  useEffect(() => {
    if (anterior.current === activo) return undefined;
    anterior.current = activo;
    if (reducido) return undefined;

    escala.setValue(1);
    const animacion = Animated.sequence([
      Animated.timing(escala, {
        toValue: ESCALA_POP,
        duration: duracion.presion,
        useNativeDriver: true,
      }),
      Animated.spring(escala, {
        toValue: 1,
        stiffness: resorte.pop.stiffness,
        damping: resorte.pop.damping,
        mass: resorte.pop.mass,
        useNativeDriver: true,
      }),
    ]);
    animacion.start();
    return () => {
      animacion.stop();
      escala.setValue(1);
    };
  }, [activo, reducido, escala]);

  // Estilo para el Animated.View que envuelve el ícono del corazón.
  return { transform: [{ scale: escala }] };
}
