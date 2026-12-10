// Pestañas de la app: Catálogo, Mapa, Escanear y Perfil, con la barra flotante del kit.
import { Tabs } from 'expo-router';
import { useEffect } from 'react';

import { activarNotificaciones } from '@/lib/notificaciones';
import { BarraPestanasFlotante } from '@/ui/componentes';
import { colores, tipografia } from '@/ui/tokens';

export default function PestanasLayout() {
  useEffect(() => {
    void activarNotificaciones();
  }, []);

  return (
    <Tabs
      screenOptions={{
        animation: 'fade',
        sceneStyle: { backgroundColor: colores.fondo },
        // Cabecera plana (Catálogo y Perfil): fondo de la pantalla, sin sombra, título a la izquierda.
        headerShown: true,
        headerStyle: { backgroundColor: colores.fondo },
        headerShadowVisible: false,
        headerTintColor: colores.texto,
        headerTitleAlign: 'left',
        headerTitleStyle: {
          fontSize: tipografia.encabezado.fontSize,
          fontWeight: tipografia.encabezado.fontWeight,
          color: colores.texto,
        },
      }}
      tabBar={(props) => <BarraPestanasFlotante {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Catálogo' }} />
      {/* Mapa y Escanear dibujan su propio encabezado sobre el mapa y la cámara. */}
      <Tabs.Screen name="mapa" options={{ title: 'Mapa', headerShown: false }} />
      <Tabs.Screen name="escanear" options={{ title: 'Escanear', headerShown: false }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
