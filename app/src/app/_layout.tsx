// Navegación raíz: decide qué grupo de pantallas se puede abrir según la sesión.
//   (auth) -> iniciar sesión, registro, recuperar contraseña (solo sin sesión)
//   (app)  -> todo lo demás (solo con sesión)
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ProveedorApariencia } from '@/contexto/Apariencia';
import { ProveedorSesion, useSesion } from '@/contexto/Sesion';
import { PulsoProvider } from '@/ui/animaciones';
import { colores } from '@/ui/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ProveedorSesion>
      {/* Barra de estado clara por defecto (fondo claro); la cámara y el visor la cambian a "light". */}
      <StatusBar style="dark" />
      {/* Un solo pulso para todos los esqueletos de la app. */}
      <PulsoProvider>
        <ProveedorApariencia>
          <Navegacion />
        </ProveedorApariencia>
      </PulsoProvider>
    </ProveedorSesion>
  );
}

function Navegacion() {
  const { sesion, cargando } = useSesion();

  useEffect(() => {
    if (!cargando) void SplashScreen.hideAsync();
  }, [cargando]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Stack.Protected guard={!!sesion}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}