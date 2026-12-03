// Piezas de formulario reutilizables: Campo, Boton, MensajeError y Pantalla.
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colores, espacio, radio } from './tema';

export function Pantalla({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={estilos.pantalla}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        placeholderTextColor={colores.textoSuave}
        style={estilos.entrada}
        accessibilityLabel={etiqueta}
        {...props}
      />
    </View>
  );
}

export function Boton({
  titulo,
  onPress,
  cargando = false,
  variante = 'primario',
}: {
  titulo: string;
  onPress: () => void;
  cargando?: boolean;
  variante?: 'primario' | 'texto';
}) {
  const primario = variante === 'primario';
  return (
    <Pressable
      onPress={onPress}
      disabled={cargando}
      accessibilityRole="button"
      style={({ pressed }) => [
        primario ? estilos.boton : estilos.botonTexto,
        pressed && { opacity: 0.8 },
        cargando && { opacity: 0.6 },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={primario ? colores.primarioTexto : colores.primario} />
      ) : (
        <Text style={primario ? estilos.botonEtiqueta : estilos.botonTextoEtiqueta}>{titulo}</Text>
      )}
    </Pressable>
  );
}

export function MensajeError({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null;
  return (
    <Text style={estilos.error} accessibilityLiveRegion="polite">
      {mensaje}
    </Text>
  );
}

export const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: espacio.l, gap: espacio.m },
  titulo: { fontSize: 28, fontWeight: '700', color: colores.texto },
  subtitulo: { fontSize: 16, color: colores.textoSuave, marginBottom: espacio.s },
  campo: { gap: espacio.xs },
  etiqueta: { fontSize: 14, fontWeight: '600', color: colores.texto },
  entrada: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radio,
    paddingHorizontal: espacio.m,
    paddingVertical: 12,
    fontSize: 16,
    color: colores.texto,
  },
  boton: {
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: espacio.s,
  },
  botonEtiqueta: { color: colores.primarioTexto, fontSize: 16, fontWeight: '700' },
  botonTexto: { paddingVertical: 10, alignItems: 'center' },
  botonTextoEtiqueta: { color: colores.primario, fontSize: 15, fontWeight: '600' },
  error: {
    color: colores.error,
    backgroundColor: '#FCEDEC',
    padding: espacio.s + 4,
    borderRadius: radio,
    fontSize: 14,
  },
});
