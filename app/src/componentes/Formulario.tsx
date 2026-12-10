// Piezas de formulario reutilizables: Campo, Boton, MensajeError y Pantalla.
// Conservan sus firmas de siempre; por dentro delegan en el kit de `@/ui` para que las
// pantallas que ya las usan tomen el estilo nuevo sin editarlas.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton as BotonKit, CampoTexto } from '@/ui/componentes';
import { colores, espacio, radios, tipografia } from '@/ui/tokens';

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

export function Campo({
  etiqueta,
  style,
  ...props
}: TextInputProps & { etiqueta: string }) {
  // `style` ya no se aplica al TextInput (el kit controla su aspecto): se usa para el contenedor.
  return <CampoTexto etiqueta={etiqueta} estiloContenedor={style} {...props} />;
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
  return (
    <BotonKit
      titulo={titulo}
      onPress={onPress}
      cargando={cargando}
      variante={variante}
      anchoCompleto
      style={variante === 'primario' ? estilos.botonPrimario : undefined}
    />
  );
}

export function MensajeError({ mensaje }: { mensaje: string | null }) {
  if (!mensaje) return null;
  return (
    <View style={estilos.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colores.error} />
      <Text style={estilos.errorTexto}>{mensaje}</Text>
    </View>
  );
}

// Estilos que las pantallas importan (`estilos.titulo`, `estilos.subtitulo`) y los demás
// de siempre, con los valores del sistema de diseño.
export const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: espacio.l, gap: espacio.m },
  titulo: { ...tipografia.titulo, color: colores.texto },
  subtitulo: { ...tipografia.cuerpo, color: colores.textoSuave, marginBottom: espacio.s },
  campo: { gap: espacio.xs },
  etiqueta: { ...tipografia.etiqueta, color: colores.texto },
  entrada: {
    ...tipografia.cuerpo,
    backgroundColor: colores.superficie,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    borderRadius: radios.campo,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.sm,
    color: colores.texto,
  },
  boton: {
    backgroundColor: colores.primario,
    borderRadius: radios.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: espacio.s,
  },
  botonEtiqueta: { ...tipografia.boton, color: colores.primarioTexto },
  botonTexto: { paddingVertical: espacio.sm, alignItems: 'center' },
  botonTextoEtiqueta: { ...tipografia.boton, color: colores.primario },
  botonPrimario: { marginTop: espacio.s },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.s,
    backgroundColor: colores.errorClaro,
    padding: espacio.sm,
    borderRadius: radios.m,
  },
  errorTexto: { ...tipografia.cuerpoChico, flex: 1, color: colores.error },
});
