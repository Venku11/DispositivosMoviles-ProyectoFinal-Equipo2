// Recorrido 3D interactivo del campus UPIIT (Sprint 4):
// maqueta arquitectónica en Three.js dentro de react-native-webview con selector de nivel,
// vista aérea con etiquetas, entrada al interior, recorrido guiado y tarjeta con foto vinculada a Supabase.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Lugar, LugarDetalle } from '@guia/compartido';
import { Stack, useIsFocused, useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { colores, espacio, radio } from '@/componentes/tema';
import { generarHtmlRecorrido3D, type ZonaParaEscena } from '@/lib/escena3dHtml';
import {
  ETIQUETA_NIVEL,
  PARADAS_RECORRIDO_GUIADO,
  ZONAS_MAQUETA,
  resolverDatosTarjetaZona,
  vincularZonaConLugar,
  type VistaNivel,
  type ZonaMaqueta,
} from '@/lib/maquetaCampus';
import { api } from '@/lib/supabase';

const NIVELES: VistaNivel[] = ['completo', 'pb', 'p1', 'p2'];

type NombreIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];

// react-native-webview v14 implementa forwardRef con injectJavaScript en Android/iOS,
// aunque su índice de tipos base omite RefAttributes.
type WebViewHandle = { injectJavaScript: (script: string) => void };
const WebViewConRef = WebView as unknown as ForwardRefExoticComponent<
  ComponentProps<typeof WebView> & RefAttributes<WebViewHandle>
>;

type ComandoMaqueta =
  | { tipo: 'nivel'; nivel: VistaNivel }
  | { tipo: 'aerea'; nivel: VistaNivel }
  | { tipo: 'interior'; nivel: VistaNivel; zonaId?: string | null }
  | { tipo: 'enfocar'; zonaId: string; nivel: VistaNivel; interior?: boolean }
  | { tipo: 'etiquetas'; mostrar: boolean };

export default function Recorrido3D() {
  const router = useRouter();
  const enFoco = useIsFocused();
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebViewHandle>(null);

  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [detallesPorId, setDetallesPorId] = useState<Record<string, LugarDetalle>>({});
  const [error, setError] = useState<string | null>(null);
  const [nivelActivo, setNivelActivo] = useState<VistaNivel>('completo');
  const [zonaSeleccionadaId, setZonaSeleccionadaId] = useState<string | null>(null);
  const [modoInterior, setModoInterior] = useState(false);
  const [mostrarEtiquetas, setMostrarEtiquetas] = useState(true);
  const [escenaLista, setEscenaLista] = useState(false);
  const [fotoFallidaUrl, setFotoFallidaUrl] = useState<string | null>(null);

  // Recorrido guiado
  const [recorridoActivo, setRecorridoActivo] = useState(false);
  const [indiceParada, setIndiceParada] = useState(0);

  const cargarLugares = useCallback(async () => {
    try {
      const lista = await api.lugares.listar();
      setLugares(lista);
      setError(null);
    } catch (e) {
      // Si falla la carga inicial, permitimos abrir la maqueta con información de referencia.
      setLugares((prev) => prev ?? []);
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos de Supabase.');
    }
  }, []);

  useEffect(() => {
    void cargarLugares();
  }, [cargarLugares]);

  useEffect(() => api.lugares.suscribirse(() => void cargarLugares()), [cargarLugares]);

  const lugaresPorZona = useMemo(() => {
    const mapa = new Map<string, Lugar | null>();
    const lista = lugares ?? [];
    for (const z of ZONAS_MAQUETA) {
      mapa.set(z.id, vincularZonaConLugar(z, lista));
    }
    return mapa;
  }, [lugares]);

  // Se congela el HTML inicial una vez cargados los lugares para no reiniciar la cámara en recargas.
  const htmlInicial = useMemo(() => {
    if (lugares === null) return null;
    const zonasEscena: ZonaParaEscena[] = ZONAS_MAQUETA.map((z) => ({
      id: z.id,
      nombre: z.nombre,
      etiquetaCorta: z.etiquetaCorta,
      nivel: z.nivel,
      esPrincipal: z.esPrincipal,
      vinculadaBD: lugaresPorZona.get(z.id) !== null,
      geometria: z.geometria,
      camara: z.camara,
      camaraInterior: z.camaraInterior,
    }));
    return generarHtmlRecorrido3D(zonasEscena, colores.primario);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugares !== null]);

  const enviarComando = useCallback((cmd: ComandoMaqueta) => {
    const js = `window.__maquetaCmd && window.__maquetaCmd(${JSON.stringify(cmd)}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, []);

  const zonaSeleccionada: ZonaMaqueta | null = useMemo(
    () => ZONAS_MAQUETA.find((z) => z.id === zonaSeleccionadaId) ?? null,
    [zonaSeleccionadaId],
  );
  const lugarVinculado: Lugar | null = zonaSeleccionada
    ? (lugaresPorZona.get(zonaSeleccionada.id) ?? null)
    : null;

  // Enriquecemos la tarjeta con el detalle completo de Supabase (categoría y galería) sin registrar visita.
  useEffect(() => {
    if (!lugarVinculado) return;
    if (detallesPorId[lugarVinculado.id]) return;

    let activo = true;
    api.lugares
      .obtener(lugarVinculado.id)
      .then((detalle) => {
        if (!activo || !detalle) return;
        setDetallesPorId((prev) => ({ ...prev, [detalle.id]: detalle }));
      })
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, [lugarVinculado, detallesPorId]);

  const datosTarjeta = useMemo(() => {
    if (!zonaSeleccionada) return null;
    const detalle = lugarVinculado ? detallesPorId[lugarVinculado.id] : null;
    return resolverDatosTarjetaZona(zonaSeleccionada, lugares ?? [], detalle);
  }, [zonaSeleccionada, lugarVinculado, detallesPorId, lugares]);

  // Reinicia el control de error de imagen al cambiar de espacio o URL.
  useEffect(() => {
    setFotoFallidaUrl(null);
  }, [zonaSeleccionadaId, datosTarjeta?.fotoPortadaUrl]);

  // Intercepta el botón/gesto físico Atrás en Android para cerrar primero estados internos
  // (recorrido guiado, tarjeta seleccionada o modo interior) antes de salir de la pantalla.
  useEffect(() => {
    if (!enFoco) return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (recorridoActivo) {
        setRecorridoActivo(false);
        return true;
      }
      if (zonaSeleccionadaId !== null) {
        setZonaSeleccionadaId(null);
        return true;
      }
      if (modoInterior) {
        setModoInterior(false);
        enviarComando({ tipo: 'aerea', nivel: nivelActivo });
        return true;
      }
      return false;
    });
    return () => suscripcion.remove();
  }, [enFoco, recorridoActivo, zonaSeleccionadaId, modoInterior, nivelActivo, enviarComando]);

  function cambiarNivel(nivel: VistaNivel) {
    setRecorridoActivo(false);
    setModoInterior(false);
    setNivelActivo(nivel);
    if (zonaSeleccionada && nivel !== 'completo' && zonaSeleccionada.nivel !== nivel) {
      setZonaSeleccionadaId(null);
    }
    enviarComando({ tipo: 'nivel', nivel });
  }

  function activarVistaAerea() {
    setRecorridoActivo(false);
    setModoInterior(false);
    enviarComando({ tipo: 'aerea', nivel: nivelActivo });
  }

  function alternarInterior() {
    setRecorridoActivo(false);
    if (modoInterior) {
      setModoInterior(false);
      enviarComando({ tipo: 'aerea', nivel: nivelActivo });
      return;
    }
    const nivelObjetivo: VistaNivel =
      zonaSeleccionada?.nivel ?? (nivelActivo === 'completo' ? 'p1' : nivelActivo);
    setNivelActivo(nivelObjetivo);
    setModoInterior(true);
    enviarComando({
      tipo: 'interior',
      nivel: nivelObjetivo,
      zonaId: zonaSeleccionada?.id ?? null,
    });
  }

  function alternarEtiquetas() {
    const nuevo = !mostrarEtiquetas;
    setMostrarEtiquetas(nuevo);
    enviarComando({ tipo: 'etiquetas', mostrar: nuevo });
  }

  const irAParada = useCallback(
    (indice: number) => {
      const total = PARADAS_RECORRIDO_GUIADO.length;
      const normalizado = ((indice % total) + total) % total;
      const parada = PARADAS_RECORRIDO_GUIADO[normalizado];
      const zona = ZONAS_MAQUETA.find((z) => z.id === parada.zonaId);
      if (!zona) return;

      setIndiceParada(normalizado);
      setNivelActivo(zona.nivel);
      setZonaSeleccionadaId(zona.id);
      setModoInterior(false);
      enviarComando({ tipo: 'enfocar', zonaId: zona.id, nivel: zona.nivel, interior: false });
    },
    [enviarComando],
  );

  function alternarRecorridoGuiado() {
    if (recorridoActivo) {
      setRecorridoActivo(false);
      return;
    }
    setRecorridoActivo(true);
    irAParada(indiceParada);
  }

  // Avance automático del recorrido guiado cada 5.5 segundos.
  useEffect(() => {
    if (!recorridoActivo || !escenaLista) return;
    const id = setInterval(() => {
      setIndiceParada((actual) => {
        const siguiente = (actual + 1) % PARADAS_RECORRIDO_GUIADO.length;
        const parada = PARADAS_RECORRIDO_GUIADO[siguiente];
        const zona = ZONAS_MAQUETA.find((z) => z.id === parada.zonaId);
        if (zona) {
          setNivelActivo(zona.nivel);
          setZonaSeleccionadaId(zona.id);
          setModoInterior(false);
          enviarComando({ tipo: 'enfocar', zonaId: zona.id, nivel: zona.nivel, interior: false });
        }
        return siguiente;
      });
    }, 5500);
    return () => clearInterval(id);
  }, [recorridoActivo, escenaLista, enviarComando]);

  function alRecibirMensaje(evento: WebViewMessageEvent) {
    try {
      const datos = JSON.parse(evento.nativeEvent.data) as { tipo?: string; zonaId?: string };
      if (datos.tipo === 'listo') {
        setEscenaLista(true);
      } else if (datos.tipo === 'seleccionar' && datos.zonaId) {
        setRecorridoActivo(false);
        setModoInterior(false);
        setZonaSeleccionadaId(datos.zonaId);
      }
    } catch {
      // Ignorar mensajes ajenos a la maqueta.
    }
  }

  const paradaActual = PARADAS_RECORRIDO_GUIADO[indiceParada];
  const mostrarFotoReal =
    !!datosTarjeta?.fotoPortadaUrl && datosTarjeta.fotoPortadaUrl !== fotoFallidaUrl;

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: 'Recorrido 3D del Campus' }} />

      {Platform.OS === 'web' ? (
        <View style={s.centroWeb}>
          <MaterialCommunityIcons name="cube-scan" size={56} color={colores.primario} />
          <Text style={s.tituloWeb}>Vista 3D interactiva disponible en la app móvil</Text>
          <Text style={s.textoWeb}>
            Abre Guía UPIIT en Android o iOS (Expo Go o APK) para recorrer los 3 niveles en Three.js.
          </Text>
        </View>
      ) : htmlInicial === null ? (
        <View style={s.centroWeb}>
          <ActivityIndicator size="large" color={colores.primario} />
          <Text style={s.textoWeb}>Sincronizando lugares del campus…</Text>
        </View>
      ) : (
        <WebViewConRef
          ref={webViewRef}
          source={{ html: htmlInicial }}
          style={s.webview}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          onMessage={alRecibirMensaje}
        />
      )}

      {/* Selector superior de niveles y herramientas de cámara */}
      <View style={s.capaSuperior} pointerEvents="box-none">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filaChips}
        >
          {NIVELES.map((nivel) => {
            const activo = nivelActivo === nivel;
            return (
              <Pressable
                key={nivel}
                onPress={() => cambiarNivel(nivel)}
                style={[s.chipNivel, activo && s.chipNivelActivo]}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
              >
                <Text style={[s.chipNivelTexto, activo && s.chipNivelTextoActivo]}>
                  {ETIQUETA_NIVEL[nivel]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filaAcciones}
        >
          <Pressable style={s.botonHerramienta} onPress={activarVistaAerea} accessibilityRole="button">
            <MaterialCommunityIcons name="drone" size={16} color={colores.primario} />
            <Text style={s.botonHerramientaTexto}>Vista aérea</Text>
          </Pressable>

          <Pressable
            style={[s.botonHerramienta, modoInterior && s.botonHerramientaActiva]}
            onPress={alternarInterior}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name={modoInterior ? 'floor-plan' : 'door-open'}
              size={16}
              color={modoInterior ? colores.primarioTexto : colores.primario}
            />
            <Text style={[s.botonHerramientaTexto, modoInterior && s.botonHerramientaTextoActivo]}>
              {modoInterior ? 'Salir al exterior' : 'Entrar al piso'}
            </Text>
          </Pressable>

          <Pressable
            style={[s.botonHerramienta, recorridoActivo && s.botonHerramientaActiva]}
            onPress={alternarRecorridoGuiado}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name={recorridoActivo ? 'pause-circle-outline' : 'play-circle-outline'}
              size={16}
              color={recorridoActivo ? colores.primarioTexto : colores.primario}
            />
            <Text style={[s.botonHerramientaTexto, recorridoActivo && s.botonHerramientaTextoActivo]}>
              {recorridoActivo ? 'Pausar guía' : 'Recorrido guiado'}
            </Text>
          </Pressable>

          <Pressable
            style={[s.botonHerramienta, !mostrarEtiquetas && s.botonHerramientaApagada]}
            onPress={alternarEtiquetas}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name={mostrarEtiquetas ? 'label-outline' : 'label-off-outline'}
              size={16}
              color={colores.primario}
            />
            <Text style={s.botonHerramientaTexto}>Etiquetas</Text>
          </Pressable>
        </ScrollView>

        {error && (
          <View style={s.avisoError}>
            <Text style={s.avisoErrorTexto}>
              Modo referencia: no se pudieron consultar lugares de Supabase ({error}).
            </Text>
          </View>
        )}
      </View>

      {/* Banner de progreso del recorrido guiado */}
      {recorridoActivo && (
        <View style={[s.bannerGuia, { bottom: (datosTarjeta ? 228 : 24) + insets.bottom }]}>
          <Pressable onPress={() => irAParada(indiceParada - 1)} hitSlop={8} accessibilityRole="button">
            <MaterialCommunityIcons name="chevron-left" size={24} color={colores.primarioTexto} />
          </Pressable>
          <View style={s.bannerGuiaCentro}>
            <Text style={s.bannerGuiaPaso}>
              Parada {indiceParada + 1} de {PARADAS_RECORRIDO_GUIADO.length} · {paradaActual.titulo}
            </Text>
            <Text style={s.bannerGuiaResumen} numberOfLines={2}>
              {paradaActual.resumen}
            </Text>
          </View>
          <Pressable onPress={() => irAParada(indiceParada + 1)} hitSlop={8} accessibilityRole="button">
            <MaterialCommunityIcons name="chevron-right" size={24} color={colores.primarioTexto} />
          </Pressable>
        </View>
      )}

      {/* Tarjeta inferior del espacio seleccionado con vista previa fotográfica o respaldo */}
      {datosTarjeta ? (
        <View style={[s.tarjeta, { bottom: Math.max(insets.bottom, espacio.m) }]}>
          <View style={s.tarjetaEncabezado}>
            {mostrarFotoReal && datosTarjeta.fotoPortadaUrl ? (
              <View style={s.marcoFoto}>
                <Image
                  source={{ uri: datosTarjeta.fotoPortadaUrl }}
                  style={s.foto}
                  resizeMode="cover"
                  onError={() => setFotoFallidaUrl(datosTarjeta.fotoPortadaUrl)}
                />
                <View style={s.badgeFoto}>
                  <MaterialCommunityIcons name="camera-outline" size={11} color="#FFFFFF" />
                </View>
              </View>
            ) : (
              <View
                style={[
                  s.marcoFoto,
                  s.respaldoVisual,
                  {
                    backgroundColor: `${datosTarjeta.colorCategoria}18`,
                    borderColor: `${datosTarjeta.colorCategoria}45`,
                  },
                ]}
              >
                <View
                  style={[
                    s.respaldoIconoCirculo,
                    { backgroundColor: datosTarjeta.colorCategoria },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={datosTarjeta.iconoRespaldo as NombreIcono}
                    size={22}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={[s.respaldoTexto, { color: datosTarjeta.colorCategoria }]}>
                  Sin foto
                </Text>
              </View>
            )}

            <View style={s.tarjetaInfo}>
              <Text style={s.nombre} numberOfLines={2}>
                {datosTarjeta.titulo}
              </Text>
              <Text style={s.ubicacionTexto} numberOfLines={1}>
                {datosTarjeta.ubicacion} · {datosTarjeta.categoriaNombre}
              </Text>
              <View style={s.insignias}>
                <View style={s.insigniaNivel}>
                  <Text style={s.insigniaNivelTexto}>{datosTarjeta.zona.nivelTexto}</Text>
                </View>
                <View
                  style={[
                    s.insigniaEstado,
                    datosTarjeta.lugar ? s.insigniaBD : s.insigniaReferencia,
                  ]}
                >
                  <Text
                    style={[
                      s.insigniaEstadoTexto,
                      datosTarjeta.lugar ? s.insigniaBDTexto : s.insigniaReferenciaTexto,
                    ]}
                  >
                    {datosTarjeta.lugar ? 'En Supabase' : 'Referencia'}
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => setZonaSeleccionadaId(null)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Cerrar tarjeta"
            >
              <MaterialCommunityIcons name="close" size={22} color={colores.textoSuave} />
            </Pressable>
          </View>

          <Text style={s.descripcion} numberOfLines={3}>
            {datosTarjeta.descripcion}
          </Text>

          <View style={s.tarjetaBotones}>
            <Pressable
              style={s.botonSecundario}
              onPress={() => {
                setNivelActivo(datosTarjeta.zona.nivel);
                setModoInterior(true);
                enviarComando({
                  tipo: 'enfocar',
                  zonaId: datosTarjeta.zona.id,
                  nivel: datosTarjeta.zona.nivel,
                  interior: true,
                });
              }}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="eye-outline" size={17} color={colores.primario} />
              <Text style={s.botonSecundarioTexto}>Entrar</Text>
            </Pressable>

            {datosTarjeta.lugar ? (
              <>
                <Pressable
                  style={s.botonSecundario}
                  onPress={() =>
                    router.push({
                      pathname: '/lugar/[id]',
                      params: {
                        id: datosTarjeta.lugar!.id,
                        origen: 'mapa',
                        desde: 'recorrido-3d',
                      },
                    })
                  }
                  accessibilityRole="button"
                >
                  <Text style={s.botonSecundarioTexto}>Ver ficha</Text>
                </Pressable>
                <Pressable
                  style={s.botonPrimario}
                  onPress={() =>
                    router.push({
                      pathname: '/ar/[id]',
                      params: {
                        id: datosTarjeta.lugar!.id,
                        origen: 'mapa',
                        desde: 'recorrido-3d',
                      },
                    })
                  }
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name="augmented-reality" size={18} color="#FFFFFF" />
                  <Text style={s.botonPrimarioTexto}>Ver en AR</Text>
                </Pressable>
              </>
            ) : (
              <View style={s.notaSinRegistro}>
                <Text style={s.notaSinRegistroTexto}>
                  Espacio del plano (aún sin registro individual en BD)
                </Text>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={[s.ayudaInferior, { bottom: Math.max(insets.bottom, espacio.m) }]} pointerEvents="none">
          <Text style={s.ayudaTexto}>
            Toca cualquier espacio o etiqueta · 1 dedo gira · 2 dedos acercan
          </Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  webview: { flex: 1, backgroundColor: '#EAE5E8' },
  centroWeb: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  tituloWeb: { fontSize: 18, fontWeight: '700', color: colores.texto, textAlign: 'center' },
  textoWeb: { color: colores.textoSuave, textAlign: 'center', lineHeight: 20 },

  capaSuperior: {
    position: 'absolute',
    top: espacio.s,
    left: 0,
    right: 0,
    gap: espacio.xs + 2,
  },
  filaChips: {
    paddingHorizontal: espacio.m,
    gap: espacio.s,
  },
  chipNivel: {
    backgroundColor: colores.superficie,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 14,
    paddingVertical: 8,
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  chipNivelActivo: {
    backgroundColor: colores.primario,
    borderColor: colores.primario,
  },
  chipNivelTexto: { color: colores.texto, fontWeight: '700', fontSize: 13 },
  chipNivelTextoActivo: { color: colores.primarioTexto },

  filaAcciones: {
    paddingHorizontal: espacio.m,
    gap: espacio.s,
  },
  botonHerramienta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 11,
    paddingVertical: 6,
    elevation: 2,
  },
  botonHerramientaActiva: {
    backgroundColor: colores.primario,
    borderColor: colores.primario,
  },
  botonHerramientaApagada: { opacity: 0.7 },
  botonHerramientaTexto: { color: colores.primario, fontSize: 12, fontWeight: '700' },
  botonHerramientaTextoActivo: { color: colores.primarioTexto },

  avisoError: {
    marginHorizontal: espacio.m,
    backgroundColor: '#FCEDEC',
    borderRadius: radio,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.xs + 2,
  },
  avisoErrorTexto: { color: colores.error, fontSize: 12, fontWeight: '600' },

  bannerGuia: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingHorizontal: espacio.s,
    paddingVertical: espacio.s + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    elevation: 6,
  },
  bannerGuiaCentro: { flex: 1, gap: 2 },
  bannerGuiaPaso: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  bannerGuiaResumen: { color: '#F7E9EF', fontSize: 12, lineHeight: 16 },

  tarjeta: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
    gap: espacio.s + 2,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  tarjetaEncabezado: { flexDirection: 'row', gap: espacio.m, alignItems: 'flex-start' },
  marcoFoto: {
    width: 78,
    height: 78,
    borderRadius: radio - 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colores.borde,
    position: 'relative',
  },
  foto: { width: '100%', height: '100%' },
  badgeFoto: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: 'rgba(29, 27, 28, 0.72)',
    borderRadius: 999,
    padding: 3,
  },
  respaldoVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 6,
  },
  respaldoIconoCirculo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  respaldoTexto: {
    fontSize: 10,
    fontWeight: '700',
  },
  tarjetaInfo: { flex: 1, gap: 4 },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  ubicacionTexto: { fontSize: 12, color: colores.textoSuave, fontWeight: '500' },
  insignias: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  insigniaNivel: {
    backgroundColor: '#F3E7EC',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  insigniaNivelTexto: { color: colores.primario, fontSize: 11, fontWeight: '700' },
  insigniaEstado: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  insigniaBD: { backgroundColor: '#E5F4EC' },
  insigniaReferencia: { backgroundColor: '#EFECEE' },
  insigniaEstadoTexto: { fontSize: 11, fontWeight: '700' },
  insigniaBDTexto: { color: colores.exito },
  insigniaReferenciaTexto: { color: colores.textoSuave },

  descripcion: { color: colores.textoSuave, fontSize: 13, lineHeight: 18 },
  tarjetaBotones: { flexDirection: 'row', gap: espacio.s, alignItems: 'center' },
  botonSecundario: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colores.primario,
    borderRadius: radio,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  botonSecundarioTexto: { color: colores.primario, fontWeight: '700', fontSize: 13 },
  botonPrimario: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  botonPrimarioTexto: { color: colores.primarioTexto, fontWeight: '700', fontSize: 13 },
  notaSinRegistro: { flex: 1 },
  notaSinRegistroTexto: { color: colores.textoSuave, fontSize: 12, fontStyle: 'italic' },

  ayudaInferior: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(29, 27, 28, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  ayudaTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
});
