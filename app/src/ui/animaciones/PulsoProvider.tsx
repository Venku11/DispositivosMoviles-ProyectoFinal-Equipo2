// Un único bucle de pulso (opacidad 0.5 a 1) compartido por todos los esqueletos y por
// el teselado animado de la app. El bucle solo corre mientras haya al menos un consumidor
// activo y se detiene al desmontar; con "reducir movimiento" no hay bucle y el valor
// queda fijo en OPACIDAD_REDUCIDA.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { Animated } from 'react-native';

import { duracion, OPACIDAD_REDUCIDA } from '../tokens/movimiento';
import { useMovimientoReducido } from './useMovimientoReducido';

const PULSO_MIN = 0.5;
const PULSO_MAX = 1;

type ContextoPulso = {
  valor: Animated.Value;
  // Avisa que hay un consumidor activo; devuelve la función que lo retira.
  registrar: () => () => void;
};

// Sin proveedor (por ejemplo, en una prueba aislada) el valor queda fijo y no hay bucle.
const contextoPorOmision: ContextoPulso = {
  valor: new Animated.Value(OPACIDAD_REDUCIDA),
  registrar: () => () => undefined,
};

const Contexto = createContext<ContextoPulso>(contextoPorOmision);

export function PulsoProvider({ children }: { children: ReactNode }) {
  const reducido = useMovimientoReducido();
  const valor = useRef(new Animated.Value(PULSO_MAX)).current;
  const consumidores = useRef(0);
  const bucle = useRef<Animated.CompositeAnimation | null>(null);
  const reducidoRef = useRef(reducido);
  reducidoRef.current = reducido;

  const detener = () => {
    bucle.current?.stop();
    bucle.current = null;
  };

  const sincronizar = () => {
    detener();
    if (reducidoRef.current) {
      valor.setValue(OPACIDAD_REDUCIDA);
      return;
    }
    if (consumidores.current === 0) return;

    valor.setValue(PULSO_MAX);
    bucle.current = Animated.loop(
      Animated.sequence([
        Animated.timing(valor, {
          toValue: PULSO_MIN,
          duration: duracion.pulso,
          useNativeDriver: true,
        }),
        Animated.timing(valor, {
          toValue: PULSO_MAX,
          duration: duracion.pulso,
          useNativeDriver: true,
        }),
      ]),
    );
    bucle.current.start();
  };

  // Se vuelve a sincronizar cuando cambia "reducir movimiento".
  useEffect(() => {
    sincronizar();
    return detener;
    // `sincronizar` y `detener` solo usan refs y `valor`, que son estables.
  }, [reducido]);

  const contexto = useMemo<ContextoPulso>(
    () => ({
      valor,
      registrar: () => {
        consumidores.current += 1;
        if (consumidores.current === 1) sincronizar();
        return () => {
          consumidores.current -= 1;
          if (consumidores.current === 0) detener();
        };
      },
    }),
    // `sincronizar` y `detener` solo usan refs y `valor`, que son estables.
    [valor],
  );

  return <Contexto.Provider value={contexto}>{children}</Contexto.Provider>;
}

// Devuelve el valor compartido (0.5 a 1). `activo = false` retira al consumidor del
// conteo: úsalo cuando la pantalla pierde el foco para que el bucle se detenga.
export function usePulso(activo: boolean = true): Animated.Value {
  const { valor, registrar } = useContext(Contexto);

  useEffect(() => {
    if (!activo) return undefined;
    return registrar();
  }, [activo, registrar]);

  return valor;
}
