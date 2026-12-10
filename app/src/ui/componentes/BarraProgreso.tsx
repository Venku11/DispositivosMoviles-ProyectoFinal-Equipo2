// Progreso de carga del modelo 3D: pastilla de cristal oscuro con la etiqueta
// ("Cargando modelo 3D… 42 %") y una barra turquesa que crece con `scaleX` desde la
// izquierda (`transformOrigin: 'left'`), así corre con el driver nativo.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useMovimientoReducido } from '../animaciones/useMovimientoReducido';
import { colores } from '../tokens/colores';
import { espacio, radios } from '../tokens/espaciado';
import { curva, duracion } from '../tokens/movimiento';
import { cristal } from '../tokens/sombras';
import { numerosTabulares, tipografia } from '../tokens/tipografia';

export type BarraProgresoProps = {
  // De 0 a 1.
  valor: number;
  etiqueta?: string;
  // Sin la pastilla de cristal (para ponerla dentro de otra superficie oscura).
  sinCristal?: boolean;
  style?: StyleProp<ViewStyle>;
};

const GROSOR_PISTA = 6;

function acotar(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.min(1, Math.max(0, valor));
}

export function BarraProgreso({ valor, etiqueta, sinCristal = false, style }: BarraProgresoProps) {
  const reducido = useMovimientoReducido();
  const progreso = acotar(valor);
  const escala = useRef(new Animated.Value(progreso)).current;

  useEffect(() => {
    if (reducido) {
      escala.setValue(progreso);
      return undefined;
    }
    const animacion = Animated.timing(escala, {
      toValue: progreso,
      duration: duracion.rapida,
      easing: curva.entrada,
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [progreso, reducido, escala]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={etiqueta ?? 'Progreso'}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progreso * 100) }}
      style={[!sinCristal && cristal.oscuro, !sinCristal && estilos.pastilla, style]}
    >
      {etiqueta ? (
        <Text style={[tipografia.cuerpoChico, numerosTabulares, estilos.etiqueta]}>{etiqueta}</Text>
      ) : null}
      <View style={estilos.pista}>
        <Animated.View
          style={[estilos.relleno, { transform: [{ scaleX: escala }], transformOrigin: 'left' }]}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pastilla: {
    gap: espacio.s,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.sm,
    borderRadius: radios.l,
  },
  etiqueta: { color: colores.textoSobreOscuro, fontWeight: '500' },
  pista: {
    height: GROSOR_PISTA,
    borderRadius: radios.pill,
    overflow: 'hidden',
    backgroundColor: colores.pistaSobreOscuro,
  },
  relleno: {
    height: GROSOR_PISTA,
    width: '100%',
    borderRadius: radios.pill,
    backgroundColor: colores.acentoSobreOscuro,
  },
});
