// Espera sin forma conocida (para listas y tarjetas se prefieren los esqueletos).
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { espacio } from '../tokens/espaciado';
import { tipografia } from '../tokens/tipografia';

export type CargandoProps = {
  mensaje?: string;
  style?: StyleProp<ViewStyle>;
};

export function Cargando({ mensaje, style }: CargandoProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={mensaje ?? 'Cargando'}
      accessibilityLiveRegion="polite"
      style={[estilos.base, style]}
    >
      <ActivityIndicator size="large" color={colores.primario} />
      {mensaje ? <Text style={[tipografia.cuerpoChico, estilos.mensaje]}>{mensaje}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espacio.sm, padding: espacio.l },
  mensaje: { color: colores.textoSuave, textAlign: 'center' },
});
