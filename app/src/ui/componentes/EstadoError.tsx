// Estado de error: ícono, mensaje y botón secundario "Reintentar". Un solo patrón en
// catálogo, perfil, mapa, evento, lugar y visor. Nunca solo color: siempre ícono y texto.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { espacio, radios } from '../tokens/espaciado';
import { tipografia } from '../tokens/tipografia';
import { Boton } from './Boton';
import type { NombreIcono } from './tipos';

export type EstadoErrorProps = {
  mensaje: string;
  onReintentar?: () => void;
  icono?: NombreIcono;
  // Rótulo del botón; por omisión "Reintentar".
  tituloAccion?: string;
  compacto?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function EstadoError({
  mensaje,
  onReintentar,
  icono = 'alert-circle-outline',
  tituloAccion = 'Reintentar',
  compacto = false,
  style,
}: EstadoErrorProps) {
  return (
    <View style={[estilos.base, compacto ? estilos.compacto : estilos.completo, style]}>
      <View style={estilos.icono}>
        <MaterialCommunityIcons name={icono} size={28} color={colores.error} />
      </View>
      <Text
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[tipografia.cuerpo, estilos.mensaje]}
      >
        {mensaje}
      </Text>
      {onReintentar ? (
        <Boton
          variante="secundario"
          titulo={tituloAccion}
          onPress={onReintentar}
          style={estilos.accion}
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', gap: espacio.s },
  completo: { flex: 1, padding: espacio.l },
  compacto: { paddingVertical: espacio.m, paddingHorizontal: espacio.m },
  icono: {
    width: 56,
    height: 56,
    borderRadius: radios.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.errorClaro,
  },
  mensaje: { color: colores.texto, textAlign: 'center' },
  accion: { marginTop: espacio.s },
});
