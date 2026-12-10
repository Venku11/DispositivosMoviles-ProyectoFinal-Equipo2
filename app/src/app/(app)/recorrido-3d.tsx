// Recorrido 3D interactivo del campus UPIIT (Sprint 4):
// maqueta arquitectónica en Three.js dentro de react-native-webview con selector de nivel,
// vista aérea con etiquetas, entrada al interior, recorrido guiado y tarjeta con foto vinculada a Supabase.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Categoria, Lugar, LugarDetalle } from '@guia/compartido';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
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
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { colores, espacio, radio } from '@/componentes/tema';
import { generarHtmlRecorrido3D, type ZonaParaEscena } from '@/lib/escena3dHtml';
import {
  BLOQUES_AULAS,
  ETIQUETA_NIVEL,
  COLOR_CATEGORIA_ZONA,
  ICONO_CATEGORIA_ZONA,
  PARADAS_RECORRIDO_GUIADO,
  ZONAS_MAQUETA,
  calcularRutaCampus,
  normalizarTextoZona,
  opcionesRutaCampus,
  resolverDatosTarjetaZona,
  resolverLugarDeReferencia,
  resolverNivelDeLugar,
  resolverZonaDeLugar,
  vincularZonaConLugar,
  type OpcionRuta,
  type TramoRuta,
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
  | { tipo: 'ruta'; tramos: TramoRuta[]; paso: number }
  | { tipo: 'limpiar-ruta' }
  | { tipo: 'etiquetas'; mostrar: boolean };

export default function Recorrido3D() {
  const router = useRouter();
  const { zonaId, lugarId } = useLocalSearchParams<{ zonaId?: string; lugarId?: string }>();
  const enFoco = useIsFocused();
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebViewHandle>(null);

  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [buscadorRuta, setBuscadorRuta] = useState(false);
  const [origenRutaId, setOrigenRutaId] = useState('p1-entrada-principal');
  const [destinoRutaId, setDestinoRutaId] = useState<string | null>(null);
  const [errorRuta, setErrorRuta] = useState<string | null>(null);
  const [rutaManual, setRutaManual] = useState<{ tramos: TramoRuta[]; paso: number } | null>(null);
  const [detalleCargado, setDetalleCargado] = useState<{ fila: Lugar; detalle: LugarDetalle }>();
  const numeroPeticion = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [nivelActivo, setNivelActivo] = useState<VistaNivel>('completo');
  const [zonaSeleccionadaId, setZonaSeleccionadaId] = useState<string | null>(null);
  const [mostrarLugarSinZona, setMostrarLugarSinZona] = useState(false);
  const [modoInterior, setModoInterior] = useState(false);
  const [mostrarEtiquetas, setMostrarEtiquetas] = useState(true);
  const [escenaLista, setEscenaLista] = useState(false);
  const [fotoFallidaUrl, setFotoFallidaUrl] = useState<string | null>(null);

  // Recorrido guiado
  const [recorridoActivo, setRecorridoActivo] = useState(false);
  const [indiceParada, setIndiceParada] = useState(0);

  const cargarLugares = useCallback(async () => {
    const peticion = ++numeroPeticion.current;
    try {
      const lista = await api.lugares.listar();
      if (peticion !== numeroPeticion.current) return;
      setLugares(lista);
      setError(null);
    } catch (e) {
      if (peticion !== numeroPeticion.current) return;
      // Si falla la carga inicial, permitimos abrir la maqueta con información de referencia.
      setLugares((prev) => prev ?? []);
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos de Supabase.');
    }
  }, []);

  useEffect(() => {
    const cancelar = api.lugares.suscribirse(() => void cargarLugares());
    void cargarLugares();
    return () => {
      cancelar();
      numeroPeticion.current++;
    };
  }, [cargarLugares]);

  const lugarSolicitado = lugares?.find((lugar) => lugar.id === lugarId);
  const zonaSolicitada = ZONAS_MAQUETA.find((zona) => zona.id === zonaId)
    ?? (lugarSolicitado ? resolverZonaDeLugar(lugarSolicitado) : null);
  const zonaObjetivoId = zonaSolicitada?.id;
  const nivelObjetivo = zonaSolicitada?.nivel ?? resolverNivelDeLugar(lugarSolicitado?.piso ?? null);
  const lugarSinZonaId = zonaObjetivoId ? undefined : lugarSolicitado?.id;

  const lugaresPublicados = useMemo(() => lugares?.filter((lugar) => lugar.publicado) ?? [], [lugares]);
  const opcionesRuta = useMemo(
    () => opcionesRutaCampus(lugaresPublicados, new Map(categorias.map((categoria) => [categoria.id, categoria.nombre]))),
    [lugaresPublicados, categorias],
  );
  const origenRuta = opcionesRuta.find((opcion) => opcion.id === origenRutaId);
  const destinoRuta = opcionesRuta.find((opcion) => opcion.id === destinoRutaId);
  const lugaresPorZona = useMemo(() => {
    const mapa = new Map<string, Lugar | null>();
    for (const z of ZONAS_MAQUETA) {
      mapa.set(z.id, vincularZonaConLugar(z, lugaresPublicados));
    }
    return mapa;
  }, [lugaresPublicados]);

  // Se congela el HTML inicial una vez cargados los lugares para no reiniciar la cámara en recargas.
  const htmlInicial = useMemo(() => {
    if (lugares === null) return null;
    const zonasEscena: ZonaParaEscena[] = ZONAS_MAQUETA.map((zona) => {
      const geometria = { ...zona.geometria, ...zona.geometriaVoxeles };
      const trasladar = ([x, y, z]: [number, number, number]): [number, number, number] => [
        x + geometria.x - zona.geometria.x,
        y + geometria.y - zona.geometria.y,
        z + geometria.z - zona.geometria.z,
      ];
      return {
        id: zona.id,
        nombre: zona.nombre,
        etiquetaCorta: zona.id === 'pb-caseta-vigilancia' ? 'Caseta de vigilancia · PB'
          : zona.id === 'p1-caseta-vigilancia' ? 'Caseta de vigilancia · Piso 1'
          : zona.etiquetaCorta,
        nivel: zona.nivel,
        esPrincipal: zona.esPrincipal,
        vinculadaBD: lugaresPorZona.get(zona.id) !== null,
        acabado: zona.acabado,
        ladoAcceso: zona.accesoVoxeles,
        cuartosOficina: zona.id === 'p2-oficinas' ? 4 : undefined,
        bloquesAulas: zona.id === 'p1-aulas' ? BLOQUES_AULAS : undefined,
        geometria,
        camara: { pos: trasladar(zona.camara.pos), target: trasladar(zona.camara.target) },
        camaraInterior: { pos: trasladar(zona.camaraInterior.pos), target: trasladar(zona.camaraInterior.target) },
      };
    });
    return generarHtmlRecorrido3D(zonasEscena, colores.primario, undefined, 'voxeles');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugares !== null]);

  const enviarComando = useCallback((cmd: ComandoMaqueta) => {
    const js = `window.__maquetaCmd && window.__maquetaCmd(${JSON.stringify(cmd)}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, []);

  const finalizarRuta = useCallback(() => {
    setRutaManual(null);
    enviarComando({ tipo: 'limpiar-ruta' });
  }, [enviarComando]);

  useEffect(() => {
    if (!escenaLista || !rutaManual) return;
    setNivelActivo(rutaManual.tramos[rutaManual.paso].nivel);
    setModoInterior(true);
    enviarComando({ tipo: 'ruta', ...rutaManual });
  }, [enviarComando, escenaLista, rutaManual]);

  useEffect(() => {
    if (!buscadorRuta || categorias.length) return;
    let activo = true;
    api.categorias.listar().then((lista) => {
      if (activo) setCategorias(lista);
    }).catch(() => {});
    return () => { activo = false; };
  }, [buscadorRuta, categorias.length]);

  useEffect(() => {
    if (!escenaLista || (!zonaObjetivoId && !lugarSinZonaId)) return;
    setRecorridoActivo(false);
    setModoInterior(false);
    setNivelActivo(nivelObjetivo);
    setZonaSeleccionadaId(zonaObjetivoId ?? null);
    setMostrarLugarSinZona(!!lugarSinZonaId);
    if (zonaObjetivoId) {
      enviarComando({ tipo: 'enfocar', zonaId: zonaObjetivoId, nivel: nivelObjetivo });
    } else {
      enviarComando({ tipo: 'nivel', nivel: nivelObjetivo });
    }
  }, [escenaLista, zonaObjetivoId, nivelObjetivo, lugarSinZonaId, lugarId, enviarComando]);

  const zonaSeleccionada: ZonaMaqueta | null = useMemo(
    () => ZONAS_MAQUETA.find((z) => z.id === zonaSeleccionadaId) ?? null,
    [zonaSeleccionadaId],
  );
  const lugarVinculado = zonaSeleccionada
    ? (zonaSeleccionada.id === zonaObjetivoId && lugarSolicitado?.publicado
        ? lugarSolicitado
        : lugaresPorZona.get(zonaSeleccionada.id) ?? null)
    : (mostrarLugarSinZona ? lugarSolicitado ?? null : null);

  // Enriquecemos la tarjeta con el detalle completo de Supabase (categoría y galería) sin registrar visita.
  useEffect(() => {
    if (!lugarVinculado) return;

    let activo = true;
    api.lugares
      .obtener(lugarVinculado.id)
      .then((detalle) => {
        if (!activo || !detalle) return;
        setDetalleCargado({ fila: lugarVinculado, detalle });
      })
      .catch(() => {});

    return () => {
      activo = false;
    };
  }, [lugarVinculado]);

  const datosTarjeta = useMemo(() => {
    const detalle = detalleCargado?.fila === lugarVinculado ? detalleCargado.detalle : null;
    if (zonaSeleccionada) {
      return resolverDatosTarjetaZona(
        zonaSeleccionada,
        lugaresPublicados,
        detalle,
        lugarVinculado ?? undefined,
      );
    }
    if (!lugarVinculado) return null;
    return {
      zona: null,
      lugar: lugarVinculado,
      titulo: lugarVinculado.nombre,
      ubicacion: [lugarVinculado.edificio, lugarVinculado.piso].filter(Boolean).join(' · ') || 'Campus UPIIT',
      categoriaNombre: detalle?.categoria?.nombre,
      descripcion: 'Este lugar todavía no tiene un espacio asignado en la maqueta.',
      fotoPortadaUrl: lugarVinculado.foto_portada_url ?? detalle?.fotos[0]?.url ?? null,
      colorCategoria: detalle?.categoria?.color ?? COLOR_CATEGORIA_ZONA.comun,
      iconoRespaldo: ICONO_CATEGORIA_ZONA.comun,
    };
  }, [zonaSeleccionada, lugarVinculado, detalleCargado, lugaresPublicados]);

  // Reinicia el control de error de imagen al cambiar de espacio o URL.
  useEffect(() => {
    setFotoFallidaUrl(null);
  }, [datosTarjeta?.lugar?.id, zonaSeleccionadaId, datosTarjeta?.fotoPortadaUrl]);

  // Intercepta el botón/gesto físico Atrás en Android para cerrar primero estados internos
  // (recorrido guiado, tarjeta seleccionada o modo interior) antes de salir de la pantalla.
  useEffect(() => {
    if (!enFoco) return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (rutaManual) {
        finalizarRuta();
        return true;
      }
      if (recorridoActivo) {
        setRecorridoActivo(false);
        return true;
      }
      if (zonaSeleccionadaId !== null || mostrarLugarSinZona) {
        setZonaSeleccionadaId(null);
        setMostrarLugarSinZona(false);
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
  }, [enFoco, rutaManual, finalizarRuta, recorridoActivo, zonaSeleccionadaId, mostrarLugarSinZona, modoInterior, nivelActivo, enviarComando]);

  function abrirBuscadorRuta() {
    setRecorridoActivo(false);
    setErrorRuta(null);
    setBuscadorRuta(true);
  }

  function iniciarRutaManual() {
    if (!origenRuta?.nodoId || !destinoRuta?.nodoId) return;
    const tramos = calcularRutaCampus(origenRuta.nodoId, destinoRuta.nodoId);
    if (!tramos) {
      setErrorRuta('No hay una conexión en la maqueta entre esos puntos.');
      return;
    }
    setRecorridoActivo(false);
    setZonaSeleccionadaId(null);
    setMostrarLugarSinZona(false);
    setRutaManual({ tramos, paso: 0 });
    setBuscadorRuta(false);
  }

  function avanzarRuta(cambio: number) {
    setRutaManual((ruta) => {
      if (!ruta) return ruta;
      const paso = Math.min(Math.max(0, ruta.paso + cambio), ruta.tramos.length - 1);
      return { ...ruta, paso };
    });
  }

  function cambiarNivel(nivel: VistaNivel) {
    setMostrarLugarSinZona(false);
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
      setMostrarLugarSinZona(false);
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
    if (rutaManual) finalizarRuta();
    setRecorridoActivo(true);
    irAParada(indiceParada);
  }

  // Avance automático del recorrido guiado cada 5.5 segundos.
  useEffect(() => {
    if (!enFoco || !recorridoActivo || !escenaLista) return;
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
  }, [enFoco, recorridoActivo, escenaLista, enviarComando]);

  function alRecibirMensaje(evento: WebViewMessageEvent) {
    try {
      const datos = JSON.parse(evento.nativeEvent.data) as {
        tipo?: string;
        zonaId?: string;
        moverCamara?: boolean;
      };
      if (datos.tipo === 'listo') {
        setEscenaLista(true);
      } else if (datos.tipo === 'seleccionar' && datos.zonaId) {
        if (rutaManual) return;
        setRecorridoActivo(false);
        if (datos.moverCamara !== false) setModoInterior(false);
        setMostrarLugarSinZona(false);
        setZonaSeleccionadaId(datos.zonaId);
      }
    } catch {
      // Ignorar mensajes ajenos a la maqueta.
    }
  }

  const paradaActual = PARADAS_RECORRIDO_GUIADO[indiceParada];
  const tramoActual = rutaManual?.tramos[rutaManual.paso];
  const zonaTarjeta = datosTarjeta?.zona;
  const lugarReferencia = zonaTarjeta && !datosTarjeta?.lugar
    ? resolverLugarDeReferencia(zonaTarjeta, lugaresPorZona, lugaresPublicados)
    : null;
  const idDestino = (datosTarjeta?.lugar ?? lugarReferencia)?.id;
  const mostrarFotoReal =
    !!datosTarjeta?.fotoPortadaUrl && datosTarjeta.fotoPortadaUrl !== fotoFallidaUrl;

  function abrirLugar(pathname: '/(app)/lugar/[id]' | '/(app)/ar/[id]') {
    if (!idDestino) return;
    router.push({ pathname, params: { id: idDestino, origen: 'mapa', desde: 'recorrido-3d' } });
  }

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
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          nestedScrollEnabled={false}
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
                disabled={!!rutaManual}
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
          <Pressable
            style={[s.botonHerramienta, rutaManual && s.botonHerramientaActiva]}
            onPress={abrirBuscadorRuta}
            disabled={!escenaLista}
            accessibilityRole="button"
            accessibilityState={{ disabled: !escenaLista }}
          >
            <MaterialCommunityIcons name="routes" size={16} color={rutaManual ? colores.primarioTexto : colores.primario} />
            <Text style={[s.botonHerramientaTexto, rutaManual && s.botonHerramientaTextoActivo]}>
              ¿A dónde quieres ir?
            </Text>
          </Pressable>

          <Pressable style={s.botonHerramienta} onPress={activarVistaAerea} disabled={!!rutaManual} accessibilityRole="button">
            <MaterialCommunityIcons name="drone" size={16} color={colores.primario} />
            <Text style={s.botonHerramientaTexto}>Vista aérea</Text>
          </Pressable>

          <Pressable
            style={[s.botonHerramienta, modoInterior && s.botonHerramientaActiva]}
            onPress={alternarInterior}
            disabled={!!rutaManual}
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
      {rutaManual && tramoActual ? (
        <View style={[s.tarjeta, { bottom: Math.max(insets.bottom, espacio.m) }]}>
          <Text style={s.ubicacionTexto}>
            Paso {rutaManual.paso + 1} de {rutaManual.tramos.length} · {ETIQUETA_NIVEL[tramoActual.nivel]}
            {tramoActual.nivelLlegada !== tramoActual.nivel ? ` → ${ETIQUETA_NIVEL[tramoActual.nivelLlegada]}` : ''}
          </Text>
          <Text style={s.nombre} accessibilityLiveRegion="polite">{tramoActual.indicacion}</Text>
          <View style={s.botonesRuta}>
            <BotonRuta texto="Anterior" accion={() => avanzarRuta(-1)} deshabilitado={rutaManual.paso === 0} />
            <BotonRuta texto="Siguiente" accion={() => avanzarRuta(1)} deshabilitado={rutaManual.paso === rutaManual.tramos.length - 1} />
            <BotonRuta texto="Finalizar ruta" accion={finalizarRuta} />
          </View>
        </View>
      ) : datosTarjeta ? (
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
                {[datosTarjeta.ubicacion, datosTarjeta.categoriaNombre].filter(Boolean).join(' · ')}
              </Text>
              <View style={s.insignias}>
                {zonaTarjeta && (
                  <View style={s.insigniaNivel}>
                    <Text style={s.insigniaNivelTexto}>{zonaTarjeta.nivelTexto}</Text>
                  </View>
                )}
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
              onPress={() => {
                setZonaSeleccionadaId(null);
                setMostrarLugarSinZona(false);
              }}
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

          {lugarReferencia && (
            <Text style={s.notaSinRegistroTexto}>Ficha y AR de {lugarReferencia.nombre}</Text>
          )}
          {!idDestino && (
            <Text style={s.notaSinRegistroTexto}>No hay un lugar publicado disponible para esta zona.</Text>
          )}

          <View style={s.tarjetaBotones}>
            {zonaTarjeta && (
              <Pressable
                style={s.botonSecundario}
                onPress={() => {
                  setRecorridoActivo(false);
                  setNivelActivo(zonaTarjeta.nivel);
                  setModoInterior(true);
                  enviarComando({
                    tipo: 'enfocar',
                    zonaId: zonaTarjeta.id,
                    nivel: zonaTarjeta.nivel,
                    interior: true,
                  });
                }}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="eye-outline" size={17} color={colores.primario} />
                <Text style={s.botonSecundarioTexto}>Entrar</Text>
              </Pressable>
            )}

            <Pressable
              style={[s.botonSecundario, !idDestino && s.botonDeshabilitado]}
              onPress={() => abrirLugar('/(app)/lugar/[id]')}
              disabled={!idDestino}
              accessibilityRole="button"
              accessibilityState={{ disabled: !idDestino }}
            >
              <Text style={s.botonSecundarioTexto}>Ver ficha</Text>
            </Pressable>
            <Pressable
              style={[s.botonPrimario, !idDestino && s.botonDeshabilitado]}
              onPress={() => abrirLugar('/(app)/ar/[id]')}
              disabled={!idDestino}
              accessibilityRole="button"
              accessibilityState={{ disabled: !idDestino }}
            >
              <MaterialCommunityIcons name="augmented-reality" size={18} color="#FFFFFF" />
              <Text style={s.botonPrimarioTexto}>Ver en AR</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={[s.ayudaInferior, { bottom: Math.max(insets.bottom, espacio.m) }]} pointerEvents="none">
          <Text style={s.ayudaTexto}>
            {modoInterior
              ? '1 dedo desplaza · 2 dedos giran o acercan · Toca para ver la ficha'
              : '1 dedo desplaza · 2 dedos giran o acercan · Doble toque centra'}
          </Text>
        </View>
      )}
      {buscadorRuta && (
        <BuscadorRuta
          opciones={opcionesRuta}
          origen={origenRuta}
          destino={destinoRuta}
          error={errorRuta}
          alElegir={(campo, id) => {
            setErrorRuta(null);
            if (campo === 'origen') setOrigenRutaId(id);
            else setDestinoRutaId(id);
          }}
          alIniciar={iniciarRutaManual}
          alCerrar={() => setBuscadorRuta(false)}
        />
      )}
    </View>
  );
}

function BotonRuta({ texto, accion, deshabilitado = false }: {
  texto: string;
  accion: () => void;
  deshabilitado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={accion}
      style={[s.botonSecundario, deshabilitado && s.botonDeshabilitado]}
    >
      <Text style={s.botonSecundarioTexto}>{texto}</Text>
    </Pressable>
  );
}

type CampoRuta = 'origen' | 'destino';

function BuscadorRuta({ opciones, origen, destino, error, alElegir, alIniciar, alCerrar }: {
  opciones: OpcionRuta[];
  origen?: OpcionRuta;
  destino?: OpcionRuta;
  error: string | null;
  alElegir: (campo: CampoRuta, id: string) => void;
  alIniciar: () => void;
  alCerrar: () => void;
}) {
  const [campo, setCampo] = useState<CampoRuta>('destino');
  const [consulta, setConsulta] = useState('');
  const palabras = normalizarTextoZona(consulta).split(' ');
  const resultados = opciones.filter((opcion) => palabras.every((palabra) => opcion.textoBusqueda.includes(palabra)));

  return (
    <Modal transparent animationType="fade" onRequestClose={alCerrar}>
      <KeyboardAvoidingView style={s.fondoBuscador} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.panelBuscador} accessibilityViewIsModal>
          <View style={s.filaBuscador}>
            <Text style={s.nombre}>¿A dónde quieres ir?</Text>
            <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar buscador" hitSlop={8}>
              <MaterialCommunityIcons name="close" size={23} color={colores.texto} />
            </Pressable>
          </View>
          {(['origen', 'destino'] as const).map((opcion) => {
            const titulo = opcion === 'origen' ? 'Punto de partida' : 'Destino';
            const seleccion = opcion === 'origen' ? origen : destino;
            return (
              <Pressable
                key={opcion}
                accessibilityRole="button"
                accessibilityState={{ selected: campo === opcion }}
                onPress={() => { setCampo(opcion); setConsulta(''); }}
                style={[s.campoRuta, campo === opcion && s.campoRutaActivo]}
              >
                <Text style={s.ubicacionTexto}>{titulo}</Text>
                <Text style={s.nombre}>{seleccion ? `${seleccion.nombre} · ${seleccion.piso}` : 'Elegir destino'}</Text>
              </Pressable>
            );
          })}
          <TextInput
            accessibilityLabel={campo === 'origen' ? 'Buscar punto de partida' : 'Buscar destino'}
            placeholder="Busca por nombre, piso o categoría"
            placeholderTextColor={colores.textoSuave}
            value={consulta}
            onChangeText={setConsulta}
            autoCorrect={false}
            style={s.entradaRuta}
          />
          <ScrollView style={s.resultadosRuta} keyboardShouldPersistTaps="handled">
            {resultados.length === 0 && <Text style={s.ubicacionTexto}>No hay coincidencias.</Text>}
            {resultados.map((opcion) => (
              <Pressable
                key={opcion.id}
                accessibilityRole="button"
                accessibilityState={{ disabled: !opcion.nodoId }}
                disabled={!opcion.nodoId}
                onPress={() => {
                  alElegir(campo, opcion.id);
                  setConsulta('');
                  if (campo === 'origen') setCampo('destino');
                }}
                style={s.resultadoRuta}
              >
                <Text style={s.nombre}>{opcion.nombre}</Text>
                <Text style={s.ubicacionTexto}>
                  {opcion.piso} · {opcion.categoria}{opcion.nodoId ? '' : ' · Sin ubicación en la maqueta'}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {error && <Text style={s.ubicacionTexto} accessibilityLiveRegion="polite">{error}</Text>}
          <BotonRuta texto="Iniciar ruta" accion={alIniciar} deshabilitado={!origen?.nodoId || !destino?.nodoId} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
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
  botonDeshabilitado: { opacity: 0.5 },
  botonesRuta: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  fondoBuscador: { flex: 1, justifyContent: 'center', padding: espacio.m, backgroundColor: 'rgba(0,0,0,0.42)' },
  panelBuscador: { maxHeight: '90%', padding: espacio.m, gap: espacio.s, backgroundColor: colores.superficie, borderRadius: radio },
  filaBuscador: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.s },
  campoRuta: { padding: espacio.s, borderRadius: radio, borderWidth: 1, borderColor: colores.borde },
  campoRutaActivo: { borderColor: colores.primario },
  entradaRuta: { padding: espacio.s, borderRadius: radio, borderWidth: 1, borderColor: colores.borde, color: colores.texto },
  resultadosRuta: { maxHeight: 220, flexShrink: 1 },
  resultadoRuta: { paddingVertical: espacio.s, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colores.borde },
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
