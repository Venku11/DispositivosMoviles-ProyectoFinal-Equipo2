// Detalle del lugar. Provisional: se reemplaza por la ficha completa
// (galería, favorito, registro de la visita y botones de AR y mapa).
import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio } from '@/componentes/tema';

export default function DetalleLugar() {
  const { id } = useLocalSearchParams<{ id: string; origen?: string }>();
  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: 'Lugar' }} />
      <Text style={s.texto}>Detalle del lugar (en construcción)</Text>
      <Text style={s.id}>{id}</Text>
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
    gap: espacio.s,
  },
  texto: { color: colores.textoSuave },
  id: { color: colores.textoSuave, fontSize: 12 },
});