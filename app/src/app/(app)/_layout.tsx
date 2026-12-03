// Pantallas para usuarios con sesión. El Sprint 2 puede cambiar este Stack por pestañas
// (Tabs) con Catálogo, Mapa, Escanear y Perfil.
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
      <Stack.Screen name="index" options={{ title: 'Guía del campus' }} />
    </Stack>
  );
}
