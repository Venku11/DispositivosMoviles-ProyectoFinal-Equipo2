import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { BloqueMarca } from '@/componentes/BloqueMarca';
import { Boton, Campo, MensajeError, Pantalla } from '@/componentes/Formulario';
import { api } from '@/lib/supabase';
import { Aparecer } from '@/ui/animaciones';
import { espacio } from '@/ui/tokens';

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
      <Aparecer indice={0}>
        <BloqueMarca titulo="Guía UPIIT" subtitulo="Inicia sesión para recorrer la UPIIT" />
      </Aparecer>

      <Aparecer indice={1}>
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
      </Aparecer>
      <Aparecer indice={2}>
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
      </Aparecer>

      <Aparecer indice={3} style={estilos.grupo}>
        <MensajeError mensaje={error} />
        <Boton titulo="Entrar" onPress={entrar} cargando={cargando} />
      </Aparecer>

      <Aparecer indice={4}>
        <Boton titulo="Crear una cuenta" variante="texto" onPress={() => router.push('/registro')} />
        <Boton
          titulo="Olvidé mi contraseña"
          variante="texto"
          onPress={() => router.push('/recuperar')}
        />
      </Aparecer>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: espacio.m },
});
