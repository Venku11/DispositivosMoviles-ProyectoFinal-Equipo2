import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { Boton, Campo, MensajeError, Pantalla, estilos } from '@/componentes/Formulario';
import { api } from '@/lib/supabase';

export default function Registro() {
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function registrar() {
    setError(null);
    if (!nombreCompleto.trim() || !nombreUsuario.trim() || !correo.trim() || !contrasena) {
      setError('Llena todos los campos');
      return;
    }
    if (contrasena.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    if (contrasena !== confirmacion) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setCargando(true);
    try {
      const { necesitaConfirmarCorreo } = await api.auth.registrar({
        correo,
        contrasena,
        nombreUsuario,
        nombreCompleto,
      });
      if (necesitaConfirmarCorreo) {
        Alert.alert(
          'Revisa tu correo',
          'Te enviamos un enlace para confirmar tu cuenta. Después inicia sesión.',
        );
        router.replace('/iniciar-sesion');
      }
      // Si no hace falta confirmar, la sesión ya está activa y el layout raíz cambia solo.
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <Pantalla>
      <Text style={estilos.titulo}>Crear cuenta</Text>
      <Text style={estilos.subtitulo}>Regístrate para guardar favoritos y tu historial</Text>

      <Campo etiqueta="Nombre completo" value={nombreCompleto} onChangeText={setNombreCompleto}
        autoComplete="name" placeholder="Como quieres que te llamemos" />
      <Campo etiqueta="Nombre de usuario" value={nombreUsuario}
        onChangeText={(t) => setNombreUsuario(t.toLowerCase())}
        autoCapitalize="none" autoCorrect={false} placeholder="ej. daniel_rh" />
      <Campo etiqueta="Correo" value={correo} onChangeText={setCorreo} autoCapitalize="none"
        autoComplete="email" keyboardType="email-address" placeholder="tucorreo@ejemplo.com" />
      <Campo etiqueta="Contraseña" value={contrasena} onChangeText={setContrasena} secureTextEntry
        autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
      <Campo etiqueta="Confirmar contraseña" value={confirmacion} onChangeText={setConfirmacion}
        secureTextEntry autoComplete="new-password" onSubmitEditing={registrar} />

      <MensajeError mensaje={error} />
      <Boton titulo="Crear cuenta" onPress={registrar} cargando={cargando} />
      <Boton titulo="Ya tengo cuenta" variante="texto" onPress={() => router.back()} />
    </Pantalla>
  );
}
