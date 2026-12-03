import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Boton, Campo, MensajeError, Pantalla, estilos } from '@/componentes/Formulario';
import { colores } from '@/componentes/tema';
import { api } from '@/lib/supabase';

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
      <Text style={estilos.titulo}>Recuperar contraseña</Text>
      {enviado ? (
        <Text style={[estilos.subtitulo, { color: colores.exito }]}>
          Si existe una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva.
        </Text>
      ) : (
        <>
          <Text style={estilos.subtitulo}>Te enviaremos un enlace a tu correo</Text>
          <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none"
            autoComplete="email" keyboardType="email-address" onSubmitEditing={enviar} />
          <MensajeError mensaje={error} />
          <Boton titulo="Enviar enlace" onPress={enviar} cargando={cargando} />
        </>
      )}
      <Boton titulo="Volver" variante="texto" onPress={() => router.back()} />
    </Pantalla>
  );
}
