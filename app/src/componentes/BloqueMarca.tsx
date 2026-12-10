// Bloque de marca de las pantallas de autenticación: mosaico de ícono sobre arcilla
// índigo, título y subtítulo. Solo ícono y texto: no lleva logotipo ni escudo.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { arcilla, colores, espacio, radios, tipografia } from '@/ui/tokens';

export function BloqueMarca({
  titulo,
  subtitulo,
  lado = 72,
}: {
  titulo: string;
  subtitulo?: string;
  // Lado del mosaico en dp (72 por omisión; 56 en pantallas con muchos campos).
  lado?: number;
}) {
  return (
    <View style={estilos.bloque}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[arcilla.botonPrimario, estilos.mosaico, { width: lado, height: lado }]}
      >
        <MaterialCommunityIcons
          name="map-marker-radius"
          size={Math.round(lado / 2)}
          color={colores.primarioTexto}
        />
      </View>
      <Text accessibilityRole="header" style={[tipografia.titulo, estilos.titulo]}>
        {titulo}
      </Text>
      {subtitulo ? <Text style={[tipografia.cuerpo, estilos.subtitulo]}>{subtitulo}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: espacio.s, marginBottom: espacio.s },
  mosaico: {
    borderRadius: radios.l,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espacio.s,
  },
  titulo: { color: colores.texto },
  subtitulo: { color: colores.textoSuave },
});
