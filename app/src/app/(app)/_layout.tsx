// Pantallas para usuarios con sesión: las pestañas (Catálogo, Mapa, Escanear, Perfil)
// y, encima de ellas, el detalle de lugar, el detalle de evento y la realidad aumentada.
import { Stack } from 'expo-router';
import { colores } from '@/componentes/tema';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.primarioTexto,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="recorrido-3d" options={{ title: 'Recorrido 3D del Campus' }} />
      <Stack.Screen name="ar/[id]" options={{ title: 'Realidad aumentada' }} />
    </Stack>
  );
}