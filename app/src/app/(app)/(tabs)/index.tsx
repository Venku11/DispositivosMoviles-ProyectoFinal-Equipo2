// Catálogo de lugares. Provisional: aquí se construye la lista con búsqueda, filtros y favoritos.
import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio } from '@/componentes/tema';

export default function Catalogo() {
  return (
    <View style={s.pantalla}>
      <Text style={s.texto}>Catálogo (en construcción)</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.m,
  },
  texto: { color: colores.textoSuave },
});