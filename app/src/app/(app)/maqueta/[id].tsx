// Visor de la maqueta 3D de un lugar (<model-viewer> dentro de un WebView), con ficha flotante
// con los datos del lugar y, en Android, el botón "Ver en tu espacio" (Scene Viewer de Google).
// Se abre con el botón "Ver en AR" del detalle del lugar (lugar/[id].tsx) y de la ficha viva
// de la pestaña Escanear (FichaAR.tsx); ambos aparecen solo si el lugar tiene modelo 3D.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { LugarDetalle } from '@guia/compartido';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { api } from '@/lib/supabase';
import { Aparecer, Presionable } from '@/ui/animaciones';
import {
  AvisoFlotante,
  BarraProgreso,
  Boton,
  Cargando,
  Cristal,
  estiloCristal,
  EstadoError,
  EstadoVacio,
  Tarjeta,
  Teselado,
} from '@/ui/componentes';
import { useEspacioDock } from '@/ui/hooks';
import {
  alturas,
  colores,
  escalaFuenteMax,
  espacio,
  MARGEN_PANTALLA,
  radios,
  tipografia,
  zIndex,
} from '@/ui/tokens';

// Versión fija de <model-viewer> (Apache 2.0) servida por jsDelivr. No usar "latest".
const URL_MODEL_VIEWER =
  'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';

const MENSAJE_ERROR_MODELO =
  'No se pudo cargar el modelo 3D. Revisa tu conexión a internet e intenta de nuevo.';

// Mensajes que manda el HTML del visor a React Native.
type MensajeVisor =
  | { tipo: 'progreso'; valor: number }
  | { tipo: 'cargado' }
  | { tipo: 'error'; detalle?: string };

// HTML del visor. Los datos viajan en un JSON dentro de un <script> (nunca en atributos ni como
// texto crudo) y se escapa "<" para que el contenido del panel no pueda cerrar el script.
function armarHtml(modeloUrl: string, nombre: string, escala: number): string {
  const datos = JSON.stringify({ modeloUrl, nombre, escala }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: ${colores.fondo}; }
  model-viewer { width: 100%; height: 100%; background-color: ${colores.fondo}; --poster-color: transparent; }
  model-viewer::part(default-progress-bar) { display: none; }
</style>
<script>
  var DATOS = ${datos};
  function enviar(mensaje) {
    window.ReactNativeWebView.postMessage(JSON.stringify(mensaje));
  }
</script>
<script type="module" src="${URL_MODEL_VIEWER}" onerror="enviar({ tipo: 'error', detalle: 'script' })"></script>
</head>
<body>
<!-- Sin los atributos "ar" ni "ar-modes": su botón interno intenta abrir intent:// y el WebView
     no lo permite. La AR se abre con el botón nativo "Ver en tu espacio". -->
<model-viewer id="visor" camera-controls touch-action="pan-y" auto-rotate></model-viewer>
<script>
  var visor = document.getElementById('visor');
  visor.addEventListener('progress', function (e) {
    var valor = e.detail && typeof e.detail.totalProgress === 'number' ? e.detail.totalProgress : 0;
    enviar({ tipo: 'progreso', valor: valor });
  });
  visor.addEventListener('load', function () { enviar({ tipo: 'cargado' }); });
  visor.addEventListener('error', function (e) {
    var origen = e.detail && e.detail.sourceError;
    enviar({ tipo: 'error', detalle: origen && origen.message ? String(origen.message) : 'modelo' });
  });
  visor.setAttribute('alt', DATOS.nombre);
  // "scale" de <model-viewer> usa el formato "x y z". Solo se aplica si no es la escala normal.
  if (DATOS.escala !== 1) {
    visor.setAttribute('scale', DATOS.escala + ' ' + DATOS.escala + ' ' + DATOS.escala);
  }
  visor.setAttribute('src', DATOS.modeloUrl);
</script>
</body>
</html>`;
}

export default function PantallaAR() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Margen inferior para que la ficha y el botón no queden bajo la barra de navegación de Android.
  const dock = useEspacioDock();
  // La cabecera es transparente: lo que flota arriba (progreso, error) empieza debajo de ella.
  const { top } = useSafeAreaInsets();
  const topContenido = top + ALTO_CABECERA + espacio.sm;

  // undefined = cargando, null = el lugar no existe (o ya no se puede ver).
  const [lugar, setLugar] = useState<LugarDetalle | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const [progreso, setProgreso] = useState(0);
  const [modeloListo, setModeloListo] = useState(false);
  const [errorModelo, setErrorModelo] = useState<string | null>(null);
  const [intento, setIntento] = useState(0); // al subirlo se vuelve a montar el visor
  const [fichaVisible, setFichaVisible] = useState(true);
  const [descripcionLarga, setDescripcionLarga] = useState(false);
  const visitaRegistrada = useRef(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setLugar(await api.lugares.obtener(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el lugar.');
    }
  }, [id]);

  // Datos frescos cada vez que se entra a la pantalla, y también si el panel cambia este lugar
  // mientras se ve (por ejemplo, el admin sube otro modelo). Se deja de escuchar al salir.
  useFocusEffect(
    useCallback(() => {
      void cargar();
      const dejarDeEscuchar = api.lugares.suscribirse((cambio) => {
        const idCambiado = cambio.nuevo?.id ?? cambio.anterior?.id;
        if (idCambiado === id) void cargar();
      });
      return dejarDeEscuchar;
    }, [cargar, id]),
  );

  const modeloUrl = lugar?.modelo_url ?? null;
  const nombre = lugar?.nombre ?? '';
  const escala = lugar?.modelo_escala ?? 1;

  // El HTML solo se vuelve a armar si cambia el modelo, el nombre o la escala; así el visor
  // no se recarga cada vez que llegan datos frescos iguales.
  const html = useMemo(
    () => (modeloUrl ? armarHtml(modeloUrl, nombre, escala) : null),
    [modeloUrl, nombre, escala],
  );

  // Si el modelo cambia (por ejemplo, el admin sube otro), se reinicia el estado de la carga.
  useEffect(() => {
    setProgreso(0);
    setModeloListo(false);
    setErrorModelo(null);
  }, [modeloUrl]);

  function alRecibirMensaje(evento: WebViewMessageEvent) {
    let mensaje: MensajeVisor;
    try {
      mensaje = JSON.parse(evento.nativeEvent.data) as MensajeVisor;
    } catch {
      return;
    }
    if (mensaje.tipo === 'progreso') {
      setProgreso(Math.max(0, Math.min(1, mensaje.valor)));
    } else if (mensaje.tipo === 'cargado') {
      setProgreso(1);
      setModeloListo(true);
      setErrorModelo(null);
      // La visita 'ar' se registra una sola vez, cuando el modelo carga bien.
      if (!visitaRegistrada.current) {
        visitaRegistrada.current = true;
        api.visitas.registrar(id, 'ar').catch(() => {});
      }
    } else if (mensaje.tipo === 'error') {
      setErrorModelo(MENSAJE_ERROR_MODELO);
    }
  }

  function reintentarModelo() {
    setErrorModelo(null);
    setProgreso(0);
    setModeloListo(false);
    setIntento((n) => n + 1);
  }

  // Abre Scene Viewer de Google (solo Android) para colocar el modelo en el espacio real.
  async function verEnTuEspacio() {
    if (!lugar?.modelo_url) return;
    try {
      const { startActivityAsync } = await import('expo-intent-launcher');
      await startActivityAsync('android.intent.action.VIEW', {
        data:
          'https://arvr.google.com/scene-viewer/1.0' +
          `?file=${encodeURIComponent(lugar.modelo_url)}` +
          '&mode=ar_preferred' +
          '&resizable=true' +
          `&title=${encodeURIComponent(lugar.nombre)}`,
        packageName: 'com.google.android.googlequicksearchbox',
      });
    } catch {
      Alert.alert(
        'Realidad aumentada',
        'Tu celular no es compatible con AR o falta la app de Google.',
      );
    }
  }

  const ubicacion = lugar ? [lugar.edificio, lugar.piso].filter(Boolean).join(' · ') : '';
  const descripcion = lugar?.descripcion?.trim() ?? '';
  const descripcionEsLarga = descripcion.length > LARGO_DESCRIPCION_CORTA;

  let contenido;
  if (error && lugar === undefined) {
    contenido = <EstadoError mensaje={error} onReintentar={() => void cargar()} />;
  } else if (lugar === undefined) {
    contenido = <Cargando />;
  } else if (lugar === null) {
    contenido = <EstadoVacio icono="cube-off-outline" titulo="Este lugar ya no está disponible." />;
  } else if (!html) {
    contenido = (
      <EstadoVacio icono="cube-off-outline" titulo="Este lugar todavía no tiene modelo 3D." />
    );
  } else if (Platform.OS === 'web') {
    // react-native-webview no funciona en el navegador.
    contenido = (
      <EstadoVacio icono="cellphone" titulo="La vista 3D está disponible en la app para Android." />
    );
  } else {
    contenido = (
      <View style={s.visor}>
        <WebView
          key={`${modeloUrl}-${intento}`}
          style={s.webview}
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://localhost' }}
          onMessage={alRecibirMensaje}
          onError={() => setErrorModelo(MENSAJE_ERROR_MODELO)}
          onHttpError={() => setErrorModelo(MENSAJE_ERROR_MODELO)}
          setSupportMultipleWindows={false}
        />

        {!modeloListo && !errorModelo && (
          <View style={[s.progreso, { top: topContenido }]} pointerEvents="none">
            <BarraProgreso
              valor={progreso}
              etiqueta={`Cargando modelo 3D… ${Math.round(progreso * 100)} %`}
            />
          </View>
        )}

        {errorModelo && (
          <Tarjeta
            variante="clay"
            alta
            padding={espacio.s}
            style={[s.errorModelo, { top: topContenido }]}
          >
            <EstadoError compacto mensaje={errorModelo} onReintentar={reintentarModelo} />
          </Tarjeta>
        )}

        <View style={[s.inferior, { bottom: dock }]} pointerEvents="box-none">
          <View style={s.acciones}>
            <Presionable
              onPress={() => setFichaVisible((v) => !v)}
              hitSlop={HIT_SLOP_CHIP}
              accessibilityRole="button"
              accessibilityLabel={fichaVisible ? 'Ocultar la ficha' : 'Mostrar la ficha'}
              style={[cristalOscuro, s.chip]}
              estiloInterior={s.chipInterior}
            >
              <MaterialCommunityIcons
                name={fichaVisible ? 'chevron-down' : 'information-outline'}
                size={18}
                color={colores.textoSobreOscuro}
              />
              <Text
                style={[tipografia.etiqueta, s.chipTexto]}
                maxFontSizeMultiplier={escalaFuenteMax.control}
              >
                {fichaVisible ? 'Ocultar ficha' : 'Mostrar ficha'}
              </Text>
            </Presionable>
          </View>

          {fichaVisible && (
            <Aparecer>
              <Cristal tono="oscuro" radio={radios.l} style={s.ficha}>
                <Text style={[tipografia.encabezado, s.fichaNombre]}>{lugar.nombre}</Text>

                {lugar.categoria && (
                  <View style={s.fila}>
                    <Teselado color={lugar.categoria.color} tamano={14} />
                    <Text style={[tipografia.cuerpoChico, s.suave]}>{lugar.categoria.nombre}</Text>
                  </View>
                )}

                {ubicacion !== '' && (
                  <View style={s.fila}>
                    <MaterialCommunityIcons
                      name="map-marker-outline"
                      size={16}
                      color={colores.textoSuaveSobreOscuro}
                    />
                    <Text style={[tipografia.cuerpoChico, s.suave]}>{ubicacion}</Text>
                  </View>
                )}

                {descripcion !== '' && (
                  <View>
                    <Text
                      style={[tipografia.cuerpoChico, s.descripcion]}
                      numberOfLines={descripcionLarga || !descripcionEsLarga ? undefined : 3}
                    >
                      {descripcion}
                    </Text>
                    {descripcionEsLarga && (
                      <Presionable
                        onPress={() => setDescripcionLarga((v) => !v)}
                        conOnda
                        accessibilityRole="button"
                        accessibilityLabel={descripcionLarga ? 'Ver menos' : 'Ver más'}
                        style={s.verMas}
                        estiloInterior={s.verMasInterior}
                      >
                        <Text
                          style={[tipografia.etiqueta, s.verMasTexto]}
                          maxFontSizeMultiplier={escalaFuenteMax.control}
                        >
                          {descripcionLarga ? 'Ver menos' : 'Ver más'}
                        </Text>
                      </Presionable>
                    )}
                  </View>
                )}
              </Cristal>
            </Aparecer>
          )}

          {Platform.OS === 'android' ? (
            <Boton titulo="Ver en tu espacio" variante="ar" onPress={() => void verEnTuEspacio()} />
          ) : (
            <AvisoFlotante texto="La realidad aumentada solo está disponible en Android." />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: lugar?.nombre ?? 'Ver en AR' }} />
      {contenido}
    </View>
  );
}

// Desde este largo, la descripción se recorta con "Ver más".
const LARGO_DESCRIPCION_CORTA = 120;

// Alto de la cabecera transparente del Stack en Android (Material: barra superior de 56 dp).
const ALTO_CABECERA = 56;
const HIT_SLOP_CHIP = { top: 4, bottom: 4 };
// Material del chip de "Ocultar ficha": el mismo cristal oscuro de la ficha.
const cristalOscuro = estiloCristal('oscuro', radios.pill);

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  visor: { flex: 1 },
  webview: { flex: 1, backgroundColor: colores.fondo },
  progreso: {
    position: 'absolute',
    left: MARGEN_PANTALLA,
    right: MARGEN_PANTALLA,
    zIndex: zIndex.velo,
  },
  errorModelo: {
    position: 'absolute',
    left: MARGEN_PANTALLA,
    right: MARGEN_PANTALLA,
    zIndex: zIndex.velo,
  },
  // `bottom` sale de useEspacioDock en el render.
  inferior: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: MARGEN_PANTALLA,
    gap: espacio.s,
    zIndex: zIndex.panel,
  },
  acciones: { flexDirection: 'row', justifyContent: 'flex-end' },
  chip: { borderRadius: radios.pill },
  chipInterior: {
    minHeight: alturas.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.m,
    borderRadius: radios.pill,
  },
  chipTexto: { color: colores.textoSobreOscuro },
  ficha: { padding: espacio.m, gap: espacio.xs },
  fichaNombre: { color: colores.textoSobreOscuro },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  suave: { flexShrink: 1, color: colores.textoSuaveSobreOscuro },
  descripcion: { color: colores.textoSobreOscuro, marginTop: espacio.xs },
  verMas: { alignSelf: 'flex-start', borderRadius: radios.pill },
  verMasInterior: {
    minHeight: alturas.controlCompacto,
    justifyContent: 'center',
    paddingRight: espacio.m,
  },
  verMasTexto: { color: colores.textoSobreOscuro, textDecorationLine: 'underline' },
});
