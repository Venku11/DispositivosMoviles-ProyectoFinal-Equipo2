// Pantalla oficial de Realidad Aumentada / Visor 3D (Sprint 4):
// - Si el lugar tiene modelo_url (.glb), lo carga con <model-viewer> dentro de react-native-webview
//   e intercepta intent:// para lanzar Scene Viewer en Android con Linking.openURL.
// - Si no tiene modelo_url (o como Plan B), muestra una vista 3D representativa interactiva
//   junto con la ficha flotante del lugar.
// - Registra siempre la visita con api.visitas.registrar(id, 'ar').
// Vista con el kit del rediseño (DESIGN.md, "Visor 3D"): ficha y controles en cristal oscuro
// sobre el modelo, anclados con useEspacioDock. La cabecera es plana (no transparente) porque el
// HTML del visor coloca su botón "Ver en mi espacio (AR)" arriba, donde quedaría la cabecera.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { esPantallaCompacta } from '@/componentes/tema';
import { generarHtmlVisorAR3D } from '@/lib/escena3dHtml';
import { api } from '@/lib/supabase';
import { useLugarEnTiempoReal } from '@/lib/useLugarEnTiempoReal';
import { Aparecer, Presionable } from '@/ui/animaciones';
import {
  Boton,
  Cargando,
  Cristal,
  estiloCristal,
  EstadoError,
  EstadoVacio,
  Insignia,
  Teselado,
  type NombreIcono,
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

export default function PantallaAR() {
  const { id, origen, desde, regreso } = useLocalSearchParams<{
    id: string;
    origen?: string;
    desde?: string;
    regreso?: string;
  }>();
  const router = useRouter();
  const enFoco = useIsFocused();
  const dock = useEspacioDock();
  const { width, height } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const compacta = esPantallaCompacta(width, height);
  const margen = compacta ? espacio.sm : MARGEN_PANTALLA;
  const [altoVisor, setAltoVisor] = useState(0);
  const [altoControles, setAltoControles] = useState<number>(alturas.chip);
  const limiteFicha = Math.max(0, Math.min(
    height * 0.42,
    (altoVisor || height) - dock - altoControles - espacio.l,
  ));
  const accionesFijas = limiteFicha >= 136;

  const { lugar, error, reintentar } = useLugarEnTiempoReal(id);
  const [fichaVisible, setFichaVisible] = useState(true);
  const [modeloEnRespaldo, setModeloEnRespaldo] = useState<string | null>(null);
  const modeloUrl = lugar?.modelo_url ?? null;
  const usarRespaldo3D = modeloUrl !== null && modeloUrl === modeloEnRespaldo;
  const visitaRegistrada = useRef<string | null>(null);

  useEffect(() => {
    if (!lugar || visitaRegistrada.current === id) return;
    visitaRegistrada.current = id;
    api.visitas.registrar(id, 'ar').catch(() => {});
  }, [id, lugar]);

  // Si se abrió sin historial previo desde recorrido-3d, el botón Atrás vuelve al recorrido.
  useEffect(() => {
    if (!enFoco || desde !== 'recorrido-3d') return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.replace({ pathname: '/(app)/recorrido-3d', params: { lugarId: id } });
      return true;
    });
    return () => suscripcion.remove();
  }, [enFoco, desde, id, router]);

  function irACampus3D() {
    const destino = { pathname: '/(app)/recorrido-3d' as const, params: { lugarId: id } };
    if (desde === 'recorrido-3d') {
      if (regreso !== 'lugar' && router.canGoBack()) {
        router.back();
        return;
      }
      router.dismissTo(destino);
      return;
    }
    router.replace(destino);
  }

  function volverAlLugar() {
    if (regreso === 'lugar' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: '/(app)/lugar/[id]',
      params: {
        id,
        origen: origen ?? 'ar',
        ...(desde ? { desde } : {}),
      },
    });
  }

  const ubicacion = lugar
    ? [lugar.edificio, lugar.piso].filter(Boolean).join(' · ')
    : '';

  const htmlVisor = useMemo(() => {
    if (!lugar) return '';
    return generarHtmlVisorAR3D({
      nombre: lugar.nombre,
      subtitulo: ubicacion || lugar.categoria?.nombre || 'Campus UPIIT',
      modeloUrl: usarRespaldo3D ? null : lugar.modelo_url,
      escala: lugar.modelo_escala,
      colorPrimario: colores.primario,
    });
  }, [lugar, ubicacion, usarRespaldo3D]);

  function manejarNavegacionWebView(request: { url: string }): boolean {
    const { url } = request;
    if (
      url.startsWith('intent://') ||
      url.startsWith('market://') ||
      url.startsWith('https://arvr.google.com')
    ) {
      Linking.openURL(url).catch(() => {
        Alert.alert(
          'Scene Viewer no disponible',
          'Este dispositivo no tiene soporte para abrir el modo AR externo (Servicios de Google Play para RA). Puedes girar el modelo 3D y consultar la ficha flotante.',
        );
      });
      return false;
    }
    return true;
  }

  function alRecibirMensaje(evento: WebViewMessageEvent) {
    try {
      const datos = JSON.parse(evento.nativeEvent.data) as { tipo?: string };
      if (datos.tipo === 'error-modelo') {
        setModeloEnRespaldo(modeloUrl);
      }
    } catch {
      // Ignorar mensajes desconocidos.
    }
  }

  const tieneModelo = !!lugar?.modelo_url && !usarRespaldo3D;

  const descripcion = lugar?.descripcion?.trim() ?? '';
  const descripcionEsLarga = descripcion.length > LARGO_DESCRIPCION_CORTA;
  const [descripcionLarga, setDescripcionLarga] = useState(false);
  const acciones = (
    <View style={s.acciones}>
      <Boton
        titulo="Campus 3D"
        variante="claro"
        icono="domain"
        compacto
        estrecho={compacta}
        onPress={irACampus3D}
        style={s.accion}
      />
      <Boton
        titulo="Volver al lugar"
        variante="claro"
        compacto
        estrecho={compacta}
        onPress={volverAlLugar}
        style={s.accion}
      />
    </View>
  );

  let contenido;
  if (error && lugar === undefined) {
    contenido = <EstadoError mensaje={error} onReintentar={reintentar} />;
  } else if (lugar === undefined) {
    contenido = <Cargando mensaje="Cargando experiencia 3D y AR…" />;
  } else if (lugar === null) {
    contenido = (
      <EstadoVacio
        icono="cube-off-outline"
        titulo="Este lugar ya no está disponible."
        accion={router.canGoBack() ? { titulo: 'Volver', onPress: () => router.back() } : undefined}
      />
    );
  } else if (Platform.OS === 'web') {
    // react-native-webview no funciona en el navegador.
    contenido = (
      <EstadoVacio
        icono="cellphone"
        titulo="El visor AR está disponible en la app para Android y iOS."
        texto="Abre este lugar desde la app móvil para girar el modelo 3D o verlo en tu espacio."
      />
    );
  } else {
    contenido = (
      <View style={s.visor} onLayout={(e) => setAltoVisor(e.nativeEvent.layout.height)}>
        <WebView
          source={{ html: htmlVisor }}
          style={s.webview}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={manejarNavegacionWebView}
          onMessage={alRecibirMensaje}
        />

        <View style={[s.inferior, { bottom: dock, left: left + margen, right: right + margen }]} pointerEvents="box-none">
          {/* Controles del visor: chips de cristal oscuro, como la ficha. */}
          <View style={s.controles} onLayout={(e) => setAltoControles(e.nativeEvent.layout.height)}>
            {lugar.modelo_url ? (
              <ChipVisor
                compacto={compacta}
                icono="cube-outline"
                texto={usarRespaldo3D ? 'Usar modelo .glb' : 'Plan B 3D'}
                etiqueta={usarRespaldo3D ? 'Usar el modelo 3D del lugar' : 'Usar la vista 3D de respaldo'}
                onPress={() => setModeloEnRespaldo(usarRespaldo3D ? null : modeloUrl)}
              />
            ) : null}
            <ChipVisor
              compacto={compacta}
              icono={fichaVisible ? 'chevron-down' : 'information-outline'}
              texto={fichaVisible ? 'Ocultar ficha' : 'Mostrar ficha'}
              etiqueta={fichaVisible ? 'Ocultar la ficha' : 'Mostrar la ficha'}
              onPress={() => setFichaVisible((v) => !v)}
            />
          </View>

          {fichaVisible && (
            <Aparecer>
              <Cristal tono="oscuro" radio={radios.l} style={[s.ficha, compacta && s.fichaCompacta, { maxHeight: limiteFicha }]}>
                <ScrollView style={s.desplazamiento} contentContainerStyle={s.fichaContenido} nestedScrollEnabled>
                  <View style={s.fichaEncabezado}>
                    <Text style={[compacta ? tipografia.subtitulo : tipografia.encabezado, s.fichaNombre]}>
                      {lugar.nombre}
                    </Text>
                    {tieneModelo ? (
                      <Insignia variante="ar" texto="AR" icono="cube-scan" />
                    ) : null}
                  </View>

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
                      <Text style={[tipografia.cuerpoChico, s.suave]}>
                        {ubicacion}
                      </Text>
                    </View>
                  )}

                  {!tieneModelo && (
                    <View style={s.fila}>
                      <MaterialCommunityIcons
                        name="cube-outline"
                        size={16}
                        color={colores.textoSuaveSobreOscuro}
                      />
                      <Text style={[tipografia.cuerpoChico, s.suave]}>Vista 3D representativa</Text>
                    </View>
                  )}

                  {descripcion !== '' ? (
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
                  ) : (
                    <Text style={[tipografia.cuerpoChico, s.descripcion]}>
                      Explora este punto del campus UPIIT girando el modelo 3D con un dedo.
                    </Text>
                  )}

                  {!accionesFijas && acciones}
                </ScrollView>
                {accionesFijas && acciones}
              </Cristal>
            </Aparecer>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: lugar?.nombre ?? 'Realidad aumentada' }} />
      {contenido}
    </View>
  );
}

// Chip de 40 dp (más 4 dp de zona táctil arriba y abajo) en cristal oscuro sobre el modelo.
function ChipVisor({
  compacto,
  icono,
  texto,
  etiqueta,
  onPress,
}: {
  compacto: boolean;
  icono: NombreIcono;
  texto: string;
  etiqueta: string;
  onPress: () => void;
}) {
  return (
    <Presionable
      onPress={onPress}
      hitSlop={HIT_SLOP_CHIP}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={[cristalOscuro, s.chip]}
      estiloInterior={[s.chipInterior, compacto && s.chipInteriorCompacto]}
    >
      <MaterialCommunityIcons name={icono} size={18} color={colores.textoSobreOscuro} />
      <Text style={[compacto ? tipografia.etiquetaChica : tipografia.etiqueta, s.chipTexto]} maxFontSizeMultiplier={escalaFuenteMax.control}>
        {texto}
      </Text>
    </Presionable>
  );
}

// Desde este largo, la descripción se recorta con "Ver más".
const LARGO_DESCRIPCION_CORTA = 120;
const HIT_SLOP_CHIP = { top: 4, bottom: 4 };
// Material de los chips del visor: el mismo cristal oscuro de la ficha.
const cristalOscuro = estiloCristal('oscuro', radios.pill);

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  visor: { flex: 1 },
  webview: { flex: 1, backgroundColor: colores.fondo },
  // `bottom` sale de useEspacioDock en el render.
  inferior: {
    position: 'absolute',
    gap: espacio.s,
    zIndex: zIndex.panel,
  },
  controles: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: espacio.s },
  chip: { borderRadius: radios.pill, maxWidth: '100%' },
  chipInterior: {
    minHeight: alturas.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.m,
    borderRadius: radios.pill,
  },
  chipInteriorCompacto: { paddingHorizontal: espacio.sm },
  chipTexto: { color: colores.textoSobreOscuro, flexShrink: 1 },
  ficha: { padding: espacio.m, gap: espacio.xs },
  fichaCompacta: { padding: espacio.sm },
  fichaContenido: { gap: espacio.xs },
  desplazamiento: { flexShrink: 1, flexGrow: 0 },
  fichaEncabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s },
  fichaNombre: { flex: 1, color: colores.textoSobreOscuro },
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
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s, marginTop: espacio.s },
  accion: { flexGrow: 1, flexBasis: 0, minWidth: 120 },
});
