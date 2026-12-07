// Escáner de códigos QR. Lo implementa el Sprint 3.
import { StyleSheet, Text, View } from 'react-native';
import { colores, espacio } from '@/componentes/tema';

export default function Escanear() {
  return (
    <View style={s.pantalla}>
      <Text style={s.texto}>Escanear QR (pendiente: Sprint 3)</Text>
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