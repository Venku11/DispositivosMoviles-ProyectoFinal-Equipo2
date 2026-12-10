import { router } from 'expo-router';
import { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { BloqueMarca } from '@/componentes/BloqueMarca';
import { Boton, Campo, MensajeError, Pantalla } from '@/componentes/Formulario';
import { api } from '@/lib/supabase';
import { Aparecer } from '@/ui/animaciones';
import { colores, espacio, radios, tipografia } from '@/ui/tokens';

export default function Recuperar() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function enviar() {
    setError(null);
    if (!correo.trim()) {
      setError('Escribe tu correo');
      return;
    }
    setCargando(true);
    try {
      // El enlace del correo abre el panel web, donde se escribe la nueva contraseña.
      const panel = process.env.EXPO_PUBLIC_URL_PANEL;
      await api.auth.recuperarContrasena(correo, panel ? `${panel}/restablecer` : undefined);
      setEnviado(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <Pantalla>
      <Aparecer indice={0}>
        <BloqueMarca
          titulo="Recuperar contraseña"
          subtitulo={enviado ? undefined : 'Te enviaremos un enlace a tu correo'}
        />
      </Aparecer>
      {enviado ? (
        <Aparecer indice={1}>
          <View style={estilos.exito} accessibilityLiveRegion="polite">
            <MaterialCommunityIcons name="check-circle-outline" size={20} color={colores.exito} />
            <Text style={estilos.exitoTexto}>
              Si existe una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva.
            </Text>
          </View>
        </Aparecer>
      ) : (
        <>
          <Aparecer indice={1}>
            <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none"
              autoComplete="email" keyboardType="email-address" onSubmitEditing={enviar} />
          </Aparecer>
          <Aparecer indice={2} style={estilos.grupo}>
            <MensajeError mensaje={error} />
            <Boton titulo="Enviar enlace" onPress={enviar} cargando={cargando} />
          </Aparecer>
        </>
      )}
      <Aparecer indice={3}>
        <Boton titulo="Volver" variante="texto" onPress={() => router.back()} />
      </Aparecer>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: espacio.m },
  exito: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.s,
    backgroundColor: colores.exitoClaro,
    padding: espacio.sm,
    borderRadius: radios.m,
  },
  exitoTexto: { ...tipografia.cuerpoChico, flex: 1, color: colores.exito },
});
