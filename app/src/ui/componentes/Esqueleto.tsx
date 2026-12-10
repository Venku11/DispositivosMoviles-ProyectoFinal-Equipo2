// Esqueletos de carga: formas `esqueleto` con los mismos radios que el contenido real y un
// único pulso compartido (PulsoProvider) para toda la app. Son decorativos para lectores
// de pantalla: el estado de carga lo anuncia quien los usa.
import { Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { usePulso } from '../animaciones/PulsoProvider';
import { colores } from '../tokens/colores';
import { alturas, espacio, radios } from '../tokens/espaciado';
import { Teselado } from './Teselado';
import { Tarjeta } from './Tarjeta';

export type EsqueletoProps = {
  ancho?: DimensionValue;
  alto?: DimensionValue;
  radio?: number;
  style?: StyleProp<ViewStyle>;
};

export function Esqueleto({ ancho = '100%', alto = 16, radio = radios.s, style }: EsqueletoProps) {
  const pulso = usePulso();

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: ancho, height: alto, borderRadius: radio, backgroundColor: colores.esqueleto },
        { opacity: pulso },
        style,
      ]}
    />
  );
}

// Replica la tarjeta de lugar: bandeja de arcilla, foto de 144 dp, dos líneas y teselado.
export function EsqueletoTarjeta({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Tarjeta variante="clay" style={style}>
      <Esqueleto alto={144} radio={14} />
      <View style={estilos.cuerpoTarjeta}>
        <Esqueleto ancho="70%" alto={17} />
        <View style={estilos.lineaCategoria}>
          <Teselado tamano={14} color={colores.esqueleto} animado />
          <Esqueleto ancho="40%" alto={14} />
        </View>
        <Esqueleto ancho="55%" alto={14} />
      </View>
    </Tarjeta>
  );
}

// Replica una fila plana de 64 dp con miniatura.
export function EsqueletoFila({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[estilos.fila, style]}>
      <Esqueleto ancho={52} alto={52} radio={radios.m} />
      <View style={estilos.textosFila}>
        <Esqueleto ancho="60%" alto={16} />
        <Esqueleto ancho="35%" alto={14} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cuerpoTarjeta: {
    gap: espacio.s,
    paddingHorizontal: espacio.m,
    paddingTop: espacio.sm,
    paddingBottom: espacio.sm,
  },
  lineaCategoria: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  fila: {
    minHeight: alturas.fila,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
  },
  textosFila: { flex: 1, gap: espacio.s },
});
