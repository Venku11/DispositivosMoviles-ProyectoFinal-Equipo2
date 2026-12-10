// Píldora de cristal oscuro para avisos sobre la cámara o el mapa ("Apunta al código QR
// del lugar", "Este código no pertenece a la guía"). No captura toques (la cámara sigue
// libre) y se anuncia a los lectores de pantalla.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { useMovimientoReducido } from '../animaciones/useMovimientoReducido';
import { colores } from '../tokens/colores';
import { espacio, radios } from '../tokens/espaciado';
import { curva, duracion } from '../tokens/movimiento';
import { cristal } from '../tokens/sombras';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import type { NombreIcono } from './tipos';

export type AvisoFlotanteProps = {
  texto: string;
  icono?: NombreIcono;
  style?: StyleProp<ViewStyle>;
};

const DESPLAZAMIENTO_ENTRADA = 8;

export function AvisoFlotante({ texto, icono, style }: AvisoFlotanteProps) {
  const reducido = useMovimientoReducido();
  const opacidad = useRef(new Animated.Value(0)).current;
  const desplazamiento = useRef(new Animated.Value(reducido ? 0 : DESPLAZAMIENTO_ENTRADA)).current;

  // Entrada corta al montar y cada vez que cambia el texto.
  useEffect(() => {
    opacidad.setValue(0);
    desplazamiento.setValue(reducido ? 0 : DESPLAZAMIENTO_ENTRADA);

    const animacion = Animated.parallel([
      Animated.timing(opacidad, {
        toValue: 1,
        duration: reducido ? duracion.reducida : duracion.rapida,
        easing: curva.entrada,
        useNativeDriver: true,
      }),
      Animated.timing(desplazamiento, {
        toValue: 0,
        duration: duracion.rapida,
        easing: curva.entrada,
        useNativeDriver: true,
      }),
    ]);
    animacion.start();
    return () => animacion.stop();
  }, [texto, reducido, opacidad, desplazamiento]);

  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={texto}
      style={[
        estilos.pildora,
        cristal.oscuro,
        { opacity: opacidad, transform: [{ translateY: desplazamiento }] },
        style,
      ]}
    >
      {icono ? (
        <MaterialCommunityIcons name={icono} size={18} color={colores.textoSuaveSobreOscuro} />
      ) : null}
      <Text
        style={[tipografia.cuerpoChico, estilos.texto]}
        maxFontSizeMultiplier={escalaFuenteMax.control}
      >
        {texto}
      </Text>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  pildora: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    minHeight: 40,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
    borderRadius: radios.pill,
  },
  texto: { flexShrink: 1, color: colores.textoSobreOscuro, fontWeight: '500' },
});
