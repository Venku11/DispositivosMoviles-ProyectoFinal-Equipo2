// Pantallas para usuarios con sesión: las pestañas (Catálogo, Mapa, Escanear, Perfil)
// y, encima de ellas, el recorrido 3D, el detalle de lugar, el detalle de evento y la realidad aumentada.
import { Stack, useGlobalSearchParams, useRouter } from 'expo-router';
import { BotonIcono, type VarianteBotonIcono } from '@/ui/componentes';
import { colores, tipografia } from '@/ui/tokens';

// Regresar de la cabecera. Si no hay pantalla anterior (se llegó con `replace` o desde un enlace),
// vuelve al recorrido 3D cuando se vino de ahí (`desde=recorrido-3d`) o, si no, a las pestañas.
function BotonRegresar({ variante }: { variante: VarianteBotonIcono }) {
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

  return <BotonIcono icono="arrow-left" etiqueta="Regresar" variante={variante} onPress={volver} />;
}

// Regresar de cristal sobre la foto del lugar: cabecera transparente y sin título.
const cabeceraDeCristal = {
  animation: 'fade_from_bottom',
  headerTransparent: true,
  headerTitle: '',
  headerLeft: () => <BotonRegresar variante="cristalClaro" />,
} as const;

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        // Cabecera plana: mismo color que el fondo, sin sombra, título en tinta.
        headerStyle: { backgroundColor: colores.fondo },
        headerShadowVisible: false,
        headerTintColor: colores.primario,
        headerTitleStyle: {
          fontSize: tipografia.subtitulo.fontSize,
          fontWeight: tipografia.subtitulo.fontWeight,
          color: colores.texto,
        },
        contentStyle: { backgroundColor: colores.fondo },
        headerBackVisible: false,
        headerLeft: () => <BotonRegresar variante="plano" />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="recorrido-3d" options={{ title: 'Recorrido 3D del Campus' }} />
      {/* Foto a sangre: cabecera transparente, sin título (el nombre va en el contenido). */}
      <Stack.Screen name="lugar/[id]" options={cabeceraDeCristal} />
      {/* Evento: la pantalla decide si hay imagen (transparente) o cabecera plana. Sin imagen deja
          `headerLeft` sin definir, así que aquí se vuelve a mostrar la flecha estándar del Stack. */}
      <Stack.Screen name="evento/[id]" options={{ animation: 'fade_from_bottom', headerBackVisible: true }} />
      {/* Visor 3D / AR del lugar (model-viewer). */}
      <Stack.Screen name="ar/[id]" options={{ title: 'Realidad aumentada', animation: 'fade_from_bottom' }} />
    </Stack>
  );
}
