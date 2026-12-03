import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Boton, Campo, MensajeError, Pantalla, estilos } from '@/componentes/Formulario';
import { api } from '@/lib/supabase';

export default function IniciarSesion() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    setError(null);
    if (!correo.trim() || !contrasena) {
      setError('Escribe tu correo y tu contraseña');
      return;
    }
    setCargando(true);
    try {
      await api.auth.iniciarSesion(correo, contrasena);
      // No hace falta navegar: el layout raíz cambia de grupo al detectar la sesión.
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <Pantalla>
      <Text style={estilos.titulo}>Guía del campus</Text>
      <Text style={estilos.subtitulo}>Inicia sesión para recorrer la UPIIT</Text>

      <Campo
        etiqueta="Correo"
        value={correo}
        onChangeText={setCorreo}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="tucorreo@ejemplo.com"
        returnKeyType="next"
      />
      <Campo
        etiqueta="Contraseña"
        value={contrasena}
        onChangeText={setContrasena}
        secureTextEntry
        autoComplete="current-password"
        placeholder="Tu contraseña"
        returnKeyType="go"
        onSubmitEditing={entrar}
      />

      <MensajeError mensaje={error} />
      <Boton titulo="Entrar" onPress={entrar} cargando={cargando} />

      <Boton titulo="Crear una cuenta" variante="texto" onPress={() => router.push('/registro')} />
      <Boton titulo="Olvidé mi contraseña" variante="texto" onPress={() => router.push('/recuperar')} />
    </Pantalla>
  );
}
