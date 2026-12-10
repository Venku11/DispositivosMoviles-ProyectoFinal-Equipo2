// Pantallas para usuarios con sesión: las pestañas (Catálogo, Mapa, Escanear, Perfil)
// y, encima de ellas, el recorrido 3D, el detalle de lugar, el detalle de evento y la realidad aumentada.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useGlobalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colores } from '@/componentes/tema';

function BotonRegresar() {
  const router = useRouter();
  const { desde } = useGlobalSearchParams<{ desde?: string }>();

  function volver() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (desde === 'recorrido-3d') {
      router.replace('/(app)/recorrido-3d');
      return;
    }
    router.replace('/(app)/(tabs)');
  }

  return (
    <Pressable
      onPress={volver}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Regresar a la pantalla anterior"
      style={({ pressed }) => [s.botonRegresar, pressed && s.botonPresionado]}
    >
      <MaterialCommunityIcons name="arrow-left" size={22} color={colores.primarioTexto} />
      <Text style={s.textoRegresar}>Regresar</Text>
    </Pressable>
  );
}

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.primarioTexto,
        headerTitleStyle: { fontWeight: '700' },
        headerBackVisible: false,
        headerLeft: () => <BotonRegresar />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="recorrido-3d" options={{ title: 'Recorrido 3D del Campus' }} />
      <Stack.Screen name="ar/[id]" options={{ title: 'Realidad aumentada' }} />
    </Stack>
  );
}

const s = StyleSheet.create({
  botonRegresar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingRight: 10,
    marginRight: 8,
  },
  botonPresionado: { opacity: 0.75 },
  textoRegresar: {
    color: colores.primarioTexto,
    fontSize: 15,
    fontWeight: '600',
  },
});
