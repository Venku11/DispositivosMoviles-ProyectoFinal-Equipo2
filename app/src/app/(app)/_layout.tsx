// Pantallas para usuarios con sesión: las pestañas (Catálogo, Mapa, Escanear, Perfil)
// y, encima de ellas, el detalle de lugar, el detalle de evento y la realidad aumentada.
import { Stack } from 'expo-router';
import { BotonIcono } from '@/ui/componentes';
import { colores, tipografia } from '@/ui/tokens';

// Regresar de cristal sobre la foto del lugar o el visor 3D. Es solo la vista del botón de
// regresar de siempre: llama a `goBack` del Stack y el gesto/botón Atrás del sistema sigue igual.
function regresarDeCristal({ navigation }: { navigation: { goBack: () => void } }) {
  return {
    headerLeft: () => (
      <BotonIcono
        icono="arrow-left"
        etiqueta="Regresar"
        variante="cristalClaro"
        onPress={() => navigation.goBack()}
      />
    ),
  };
}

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
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Foto a sangre: cabecera transparente, sin título (el nombre va en el contenido). */}
      <Stack.Screen
        name="lugar/[id]"
        options={(props) => ({
          animation: 'fade_from_bottom',
          headerTransparent: true,
          headerTitle: '',
          ...regresarDeCristal(props),
        })}
      />
      {/* Evento: la pantalla decide si hay imagen (transparente) o cabecera plana. */}
      <Stack.Screen name="evento/[id]" options={{ animation: 'fade_from_bottom' }} />
      {/* Visor 3D: la cámara del modelo ocupa toda la pantalla bajo la cabecera. */}
      <Stack.Screen
        name="maqueta/[id]"
        options={(props) => ({
          animation: 'fade_from_bottom',
          headerTransparent: true,
          headerTitle: '',
          ...regresarDeCristal(props),
        })}
      />
    </Stack>
  );
}
