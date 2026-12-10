// Insignia de 24 dp: AR (turquesa), borrador (aviso), rol y evento (guinda suave).
// Reserva la insignia AR para lugares que realmente tienen modelo 3D.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { alturas, espacio, radios } from '../tokens/espaciado';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import type { NombreIcono } from './tipos';

export type VarianteInsignia = 'ar' | 'borrador' | 'rol' | 'evento';

export type InsigniaProps = {
  variante: VarianteInsignia;
  texto: string;
  icono?: NombreIcono;
  style?: StyleProp<ViewStyle>;
};

const COLORES: Record<VarianteInsignia, { fondo: string; tinta: string }> = {
  ar: { fondo: colores.acento, tinta: colores.acentoTexto },
  borrador: { fondo: colores.avisoClaro, tinta: colores.aviso },
  rol: { fondo: colores.secundarioClaro, tinta: colores.secundario },
  evento: { fondo: colores.secundarioClaro, tinta: colores.secundario },
};

export function Insignia({ variante, texto, icono, style }: InsigniaProps) {
  const { fondo, tinta } = COLORES[variante];

  return (
    <View
      accessible
      accessibilityLabel={texto}
      style={[estilos.base, { backgroundColor: fondo }, style]}
    >
      {icono ? <MaterialCommunityIcons name={icono} size={14} color={tinta} /> : null}
      <Text
        numberOfLines={1}
        style={[tipografia.etiquetaChica, { color: tinta }]}
        maxFontSizeMultiplier={escalaFuenteMax.insignia}
      >
        {texto}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: alturas.insignia,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: espacio.xs,
    paddingHorizontal: espacio.s,
    borderRadius: radios.pill,
  },
});
