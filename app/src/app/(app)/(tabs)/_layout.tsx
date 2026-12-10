
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/componentes/tema';
import { activarNotificaciones } from '@/lib/notificaciones';

const pestanas = {
  index: {
    titulo: 'Catálogo',
    icono: 'view-grid' as const,
    ruta: '/(app)/(tabs)',
  },
  mapa: {
    titulo: 'Mapa',
    icono: 'map' as const,
    ruta: '/(app)/(tabs)/mapa',
  },
  escanear: {
    titulo: 'Escanear',
    icono: 'qrcode-scan' as const,
    ruta: '/(app)/(tabs)/escanear',
  },
  perfil: {
    titulo: 'Perfil',
    icono: 'account' as const,
    ruta: '/(app)/(tabs)/perfil',
  },
};

type NombrePestana = keyof typeof pestanas;

function BarraPestanas({
  state,
  descriptors,
}: {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  descriptors: Record<string, { options: { title?: string } }>;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [anchoBarra, setAnchoBarra] = useState(0);
  const posicionAnimada = useRef(new Animated.Value(state.index)).current;

  useEffect(() => {
    Animated.spring(posicionAnimada, {
      toValue: state.index,
      useNativeDriver: true,
      stiffness: 180,
      damping: 22,
      mass: 0.8,
    }).start();
  }, [state.index, posicionAnimada]);

  const anchoPestana = Math.max((anchoBarra - 14) / 4, 0);

  const desplazamiento = posicionAnimada.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange: [
      0,
      anchoPestana,
      anchoPestana * 2,
      anchoPestana * 3,
    ],
  });

  return (
    <View
      onLayout={(evento) => {
        setAnchoBarra(evento.nativeEvent.layout.width);
      }}
      style={[
        estilos.barraExterior,
        {
          bottom: Math.max(insets.bottom, 5) + 5,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          estilos.indicadorAnimado,
          {
            width: anchoPestana,
            transform: [{ translateX: desplazamiento }],
          },
        ]}
      />

      {state.routes.map((route, index) => {
        const nombre = route.name as NombrePestana;
        const configuracion = pestanas[nombre];

        if (!configuracion) return null;

        const seleccionada = state.index === index;
        const opciones = descriptors[route.key]?.options;

        const titulo =
          typeof opciones?.title === 'string'
            ? opciones.title
            : configuracion.titulo;

        const presionar = () => {
          if (!seleccionada) {
            router.navigate(configuracion.ruta as Href);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={presionar}
            accessibilityRole="tab"
            accessibilityState={{ selected: seleccionada }}
            accessibilityLabel={titulo}
            style={estilos.boton}
          >
            <MaterialCommunityIcons
              name={configuracion.icono}
              size={seleccionada ? 25 : 23}
              color={seleccionada ? '#FFFFFF' : colores.primario}
            />

            <Text
              numberOfLines={1}
              style={[
                estilos.etiqueta,
                seleccionada && estilos.etiquetaSeleccionada,
              ]}
            >
              {titulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function PestanasLayout() {
  useEffect(() => {
    void activarNotificaciones();
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: colores.primario,
        },
        headerTintColor: colores.primarioTexto,
        headerTitleStyle: {
          fontWeight: '700',
        },
        headerShown: true,
      }}
      tabBar={(props) => <BarraPestanas {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Catálogo' }} />
      <Tabs.Screen name="mapa" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="escanear" options={{ title: 'Escanear' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const estilos = StyleSheet.create({
  barraExterior: {
    position: 'absolute',
    left: 28,
    right: 28,
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 35,
    paddingHorizontal: 7,
    paddingVertical: 7,
    elevation: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 7,
  },

  indicadorAnimado: {
    position: 'absolute',
    left: 7,
    top: 7,
    bottom: 7,
    backgroundColor: colores.primario,
    borderRadius: 28,
    zIndex: 0,
  },

  boton: {
    flex: 1,
    height: 56,
    minWidth: 0,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    gap: 2,
    zIndex: 1,
    elevation: 0,
    opacity: 1,
  },

  etiqueta: {
    color: colores.primario,
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
    textAlign: 'center',
  },

  etiquetaSeleccionada: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
