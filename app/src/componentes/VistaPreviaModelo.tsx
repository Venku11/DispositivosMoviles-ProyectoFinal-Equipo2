// Vista previa del modelo 3D de un lugar, para el detalle (Android e iOS).
// El modelo gira solo y no se puede manipular; para verlo en AR está el botón de la barra de acciones.
// En la web, Metro usa VistaPreviaModelo.web.tsx porque react-native-webview no funciona ahí.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { generarHtmlVistaPreviaModelo } from '@/lib/vistaPreviaModeloHtml';
import { colores, radios } from '@/ui/tokens';

export type PropsVistaPreviaModelo = {
  modeloUrl: string;
  escala: number;
  nombre: string;
  /** Se pasa false cuando la pantalla no está al frente, para no gastar batería con el modelo girando. */
  activa: boolean;
};

const ALTO_VISTA_PREVIA = 220;

export function VistaPreviaModelo({ modeloUrl, escala, nombre, activa }: PropsVistaPreviaModelo) {
  const html = useMemo(
    () => generarHtmlVistaPreviaModelo({ modeloUrl, nombre, escala }),
    [modeloUrl, nombre, escala],
  );

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Vista previa del modelo 3D de ${nombre}`}
      style={s.contenedor}
    >
      {/* pointerEvents="none": el WebView no atrapa los dedos y la pantalla sigue desplazándose. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {activa ? (
          <WebView
            source={{ html }}
            style={s.webview}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            setSupportMultipleWindows={false}
          />
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  contenedor: {
    height: ALTO_VISTA_PREVIA,
    borderRadius: radios.l,
    overflow: 'hidden',
    backgroundColor: colores.superficieSuave,
  },
  webview: { flex: 1, backgroundColor: 'transparent' },
});