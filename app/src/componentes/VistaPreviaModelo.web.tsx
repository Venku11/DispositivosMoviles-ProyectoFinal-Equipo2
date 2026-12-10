// Versión web de la vista previa del modelo: react-native-webview no funciona en el navegador,
// así que se usa un iframe con el mismo HTML. En Android e iOS se usa VistaPreviaModelo.tsx.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { generarHtmlVistaPreviaModelo } from '@/lib/vistaPreviaModeloHtml';
import { colores, radios } from '@/ui/tokens';
import type { PropsVistaPreviaModelo } from './VistaPreviaModelo';

const ALTO_VISTA_PREVIA = 220;

export function VistaPreviaModelo({ modeloUrl, escala, nombre, activa }: PropsVistaPreviaModelo) {
  const html = useMemo(
    () => generarHtmlVistaPreviaModelo({ modeloUrl, nombre, escala }),
    [modeloUrl, nombre, escala],
  );

  return (
    <View style={s.contenedor}>
      {activa ? (
        <iframe
          title={`Vista previa del modelo 3D de ${nombre}`}
          srcDoc={html}
          style={{ border: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />
      ) : null}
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
});