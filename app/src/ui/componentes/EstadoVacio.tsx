// Estado vacío: teselado de 28 dp en gris azulado (o un ícono), título, texto y una
// acción opcional. Un solo patrón en toda la app.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { espacio } from '../tokens/espaciado';
import { tipografia } from '../tokens/tipografia';
import { Boton } from './Boton';
import { Teselado } from './Teselado';
import type { NombreIcono } from './tipos';

export type EstadoVacioProps = {
  // Sin ícono se usa el teselado de 28 dp.
  icono?: NombreIcono;
  titulo: string;
  texto?: string;
  accion?: { titulo: string; onPress: () => void };
  // Menos relleno, para vacíos dentro de una sección (Perfil).
  compacto?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function EstadoVacio({ icono, titulo, texto, accion, compacto = false, style }: EstadoVacioProps) {
  return (
    <View
      // Si hay acción, el grupo no se agrupa: el botón debe poder enfocarse por separado.
      accessible={!accion}
      accessibilityLabel={!accion ? (texto ? `${titulo}. ${texto}` : titulo) : undefined}
      style={[estilos.base, compacto ? estilos.compacto : estilos.completo, style]}
    >
      {icono ? (
        <MaterialCommunityIcons name={icono} size={28} color={colores.bordeCampo} />
      ) : (
        <Teselado tamano={28} color={colores.bordeCampo} />
      )}
      <Text style={[tipografia.subtitulo, estilos.titulo]}>{titulo}</Text>
      {texto ? <Text style={[tipografia.cuerpoChico, estilos.texto]}>{texto}</Text> : null}
      {accion ? (
        <Boton
          variante="secundario"
          titulo={accion.titulo}
          onPress={accion.onPress}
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
  titulo: { color: colores.texto, textAlign: 'center' },
  texto: { color: colores.textoSuave, textAlign: 'center' },
  accion: { marginTop: espacio.s },
});
