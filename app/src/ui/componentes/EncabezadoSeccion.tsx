// Título de sección (`subtitulo`) con acción opcional de texto a la derecha.
// Sin "kicker": nada de etiquetas en mayúsculas sobre el título.
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { ALTURA_TACTIL, espacio } from '../tokens/espaciado';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import { Boton } from './Boton';

export type EncabezadoSeccionProps = {
  titulo: string;
  accion?: { titulo: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
};

export function EncabezadoSeccion({ titulo, accion, style }: EncabezadoSeccionProps) {
  return (
    <View style={[estilos.fila, style]}>
      <Text
        accessibilityRole="header"
        style={[tipografia.subtitulo, estilos.titulo]}
        maxFontSizeMultiplier={escalaFuenteMax.control}
      >
        {titulo}
      </Text>
      {accion ? <Boton variante="texto" titulo={accion.titulo} onPress={accion.onPress} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.s,
    minHeight: ALTURA_TACTIL,
  },
  titulo: { flex: 1, color: colores.texto },
});
