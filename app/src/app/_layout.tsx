// Navegación raíz: decide qué grupo de pantallas se puede abrir según la sesión.
//   (auth) -> iniciar sesión, registro, recuperar contraseña (solo sin sesión)
//   (app)  -> todo lo demás (solo con sesión)
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ProveedorSesion, useSesion } from '@/contexto/Sesion';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ProveedorSesion>
      <Navegacion />
      <StatusBar style="auto" />
    </ProveedorSesion>
  );
}

function Navegacion() {
  const { sesion, cargando } = useSesion();

  useEffect(() => {
    if (!cargando) void SplashScreen.hideAsync();
  }, [cargando]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!sesion}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
