// Chip de filtro: píldora de 40 dp con objetivo táctil de 48 dp (hitSlop vertical de 4).
// Inactivo: plano (o cristal claro sobre el mapa). Activo: arcilla pequeña índigo. La
// transición cruza dos capas con `opacity` (no se anima `backgroundColor`).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { colores } from '../tokens/colores';
import { alturas, espacio, radios } from '../tokens/espaciado';
import { duracion } from '../tokens/movimiento';
import { arcilla, cristal } from '../tokens/sombras';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import { Teselado } from './Teselado';
import type { NombreIcono } from './tipos';

export type ChipProps = {
  texto: string;
  activo: boolean;
  onPress: () => void;
  icono?: NombreIcono;
  // Color de la categoría (base de datos): se muestra como teselado de 14 dp.
  colorCategoria?: string | null;
  // Cristal claro para flotar sobre el mapa.
  sobreMapa?: boolean;
  // Deshabilitado: no responde y baja a opacidad 0.45 (como el resto de controles del kit).
  deshabilitado?: boolean;
  compacto?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const HIT_SLOP = { top: 4, bottom: 4 };

export function Chip({
  texto,
  activo,
  onPress,
  icono,
  colorCategoria,
  sobreMapa = false,
  deshabilitado = false,
  compacto = false,
  accessibilityLabel,
  style,
}: ChipProps) {
  // Capa activa: su opacidad sigue a `activo` con un fundido corto.
  const capaActiva = useRef(new Animated.Value(activo ? 1 : 0)).current;

  useEffect(() => {
    const animacion = Animated.timing(capaActiva, {
      toValue: activo ? 1 : 0,
      duration: duracion.rapida,
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [activo, capaActiva]);

  const materialInactivo: ViewStyle = sobreMapa
    ? cristal.claro
    : { backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde };

  const contenido = (colorTexto: string) => (
    <View style={[estilos.contenido, compacto && estilos.contenidoCompacto]}>
      {colorCategoria !== undefined ? (
        <Teselado color={colorCategoria} tamano={14} />
      ) : null}
      {icono ? <MaterialCommunityIcons name={icono} size={16} color={colorTexto} /> : null}
      <Text
        numberOfLines={1}
        style={[compacto ? tipografia.etiquetaChica : tipografia.etiqueta, { color: colorTexto }]}
        maxFontSizeMultiplier={escalaFuenteMax.control}
      >
        {texto}
      </Text>
    </View>
  );

  return (
    <Presionable
      onPress={onPress}
      disabled={deshabilitado}
      hitSlop={HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? texto}
      accessibilityState={{ selected: activo, disabled: deshabilitado }}
      style={[
        { minHeight: alturas.chip, borderRadius: radios.pill },
        deshabilitado && estilos.deshabilitado,
        style,
      ]}
      estiloInterior={{ minHeight: alturas.chip, borderRadius: radios.pill }}
    >
      {/* Capa inactiva: define el tamaño del chip. */}
      <View style={[estilos.capa, compacto && estilos.capaCompacta, materialInactivo, { borderRadius: radios.pill }]}>
        {contenido(colores.texto)}
      </View>

      {/* Capa activa: encima, ocupa lo mismo y entra con opacidad. */}
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          StyleSheet.absoluteFill,
          estilos.capa,
          compacto && estilos.capaCompacta,
          arcilla.suave,
          { backgroundColor: colores.primario, borderRadius: radios.pill, opacity: capaActiva },
        ]}
      >
        {contenido(colores.textoSobreOscuro)}
      </Animated.View>
    </Presionable>
  );
}

const estilos = StyleSheet.create({
  capa: {
    minHeight: alturas.chip,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  deshabilitado: { opacity: 0.45 },
  capaCompacta: { paddingHorizontal: espacio.sm },
  contenidoCompacto: { gap: espacio.xs },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.s,
  },
});
