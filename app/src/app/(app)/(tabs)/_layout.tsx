// Pestañas de la app: Catálogo, Mapa, Escanear y Perfil.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { colores } from '@/componentes/tema';
import { activarNotificaciones } from '@/lib/notificaciones';

export default function PestanasLayout() {
  useEffect(() => {
    void activarNotificaciones();
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.primarioTexto,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: colores.textoSuave,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Catálogo',
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons
              name="view-grid"
              color={focused ? colores.primario : colores.textoSuave}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="mapa"
        options={{
          title: 'Mapa',
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons
              name="map"
              color={focused ? colores.primario : colores.textoSuave}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="escanear"
        options={{
          title: 'Escanear',
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons
              name="qrcode-scan"
              color={focused ? colores.primario : colores.textoSuave}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons
              name="account"
              color={focused ? colores.primario : colores.textoSuave}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}