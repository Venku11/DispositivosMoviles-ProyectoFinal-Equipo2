// Recorrido 3D interactivo del campus UPIIT (Sprint 4):
// maqueta arquitectónica en Three.js dentro de react-native-webview con selector de nivel,
// vista aérea con etiquetas, entrada al interior, recorrido guiado y tarjeta con foto vinculada a Supabase.
// Vista con el kit del rediseño (DESIGN.md): chips de cristal claro sobre la maqueta (como en el
// mapa), guía y avisos en cristal oscuro, tarjeta del espacio en arcilla alta, todo anclado con
// useEspacioDock. La lógica de la maqueta (comandos al WebView, rutas y recorrido) no cambia.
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
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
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
import { Aparecer } from '@/ui/animaciones';
import {
  AvisoFlotante,
  Boton,
  BotonIcono,
  CampoTexto,
  Cargando,
  Chip,
  Cristal,
  EstadoVacio,
  FilaLista,
  ImagenConFondo,
  Tarjeta,
  type NombreIcono,
} from '@/ui/componentes';
import { useEspacioDock } from '@/ui/hooks';
import {
  ALTURA_TACTIL,
  colores,
  espacio,
  MARGEN_PANTALLA,
  numerosTabulares,
  radios,
  tipografia,
  zIndex,
} from '@/ui/tokens';

const NIVELES: VistaNivel[] = ['completo', 'pb', 'p1', 'p2'];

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
  const dock = useEspacioDock();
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
        <EstadoVacio
          icono="cellphone"
          titulo="Vista 3D interactiva disponible en la app móvil"
          texto="Abre Guía UPIIT en Android o iOS (Expo Go o APK) para recorrer los 3 niveles en Three.js."
        />
      ) : htmlInicial === null ? (
        <Cargando mensaje="Sincronizando lugares del campus…" />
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

      {/* Selector de niveles y herramientas de cámara: chips de cristal claro sobre la maqueta. */}
      <View style={s.capaSuperior} pointerEvents="box-none">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.filaScroll}
          contentContainerStyle={s.filaChips}
        >
          {NIVELES.map((nivel) => (
            <Chip
              key={nivel}
              sobreMapa
              texto={ETIQUETA_NIVEL[nivel]}
              activo={nivelActivo === nivel}
              deshabilitado={!!rutaManual}
              onPress={() => cambiarNivel(nivel)}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.filaScroll}
          contentContainerStyle={s.filaChips}
        >
          <Chip
            sobreMapa
            icono="routes"
            texto="¿A dónde quieres ir?"
            activo={!!rutaManual}
            deshabilitado={!escenaLista}
            onPress={abrirBuscadorRuta}
          />
          <Chip
            sobreMapa
            icono="drone"
            texto="Vista aérea"
            activo={false}
            deshabilitado={!!rutaManual}
            onPress={activarVistaAerea}
          />
          <Chip
            sobreMapa
            icono={modoInterior ? 'floor-plan' : 'door-open'}
            texto={modoInterior ? 'Salir al exterior' : 'Entrar al piso'}
            activo={modoInterior}
            deshabilitado={!!rutaManual}
            onPress={alternarInterior}
          />
          <Chip
            sobreMapa
            icono={recorridoActivo ? 'pause-circle-outline' : 'play-circle-outline'}
            texto={recorridoActivo ? 'Pausar guía' : 'Recorrido guiado'}
            activo={recorridoActivo}
            onPress={alternarRecorridoGuiado}
          />
          <Chip
            sobreMapa
            icono={mostrarEtiquetas ? 'label-outline' : 'label-off-outline'}
            texto={mostrarEtiquetas ? 'Ocultar etiquetas' : 'Mostrar etiquetas'}
            activo={false}
            onPress={alternarEtiquetas}
          />
        </ScrollView>

        {error && (
          <AvisoFlotante
            icono="database-off-outline"
            texto={`Modo referencia: no se pudieron consultar lugares de Supabase (${error}).`}
            style={s.avisoError}
          />
        )}
      </View>

      {/* Parte inferior: guía, tarjeta y ayuda se apilan sobre el dock (sin alturas fijas). */}
      <View style={[s.inferior, { bottom: dock }]} pointerEvents="box-none">
        {/* Progreso del recorrido guiado */}
        {recorridoActivo && (
          <Cristal tono="oscuro" radio={radios.l} style={s.bannerGuia}>
            <BotonIcono
              icono="chevron-left"
              etiqueta="Parada anterior"
              variante="planoOscuro"
              onPress={() => irAParada(indiceParada - 1)}
            />
            <View style={s.bannerGuiaCentro} accessibilityLiveRegion="polite">
              <Text style={[tipografia.etiqueta, numerosTabulares, s.textoSobreOscuro]}>
                Parada {indiceParada + 1} de {PARADAS_RECORRIDO_GUIADO.length} · {paradaActual.titulo}
              </Text>
              <Text style={[tipografia.cuerpoChico, s.textoSuaveSobreOscuro]} numberOfLines={2}>
                {paradaActual.resumen}
              </Text>
            </View>
            <BotonIcono
              icono="chevron-right"
              etiqueta="Parada siguiente"
              variante="planoOscuro"
              onPress={() => irAParada(indiceParada + 1)}
            />
          </Cristal>
        )}

        {/* Ruta manual paso a paso, o tarjeta del espacio seleccionado */}
        {rutaManual && tramoActual ? (
          <Aparecer>
            <Tarjeta variante="clay" alta padding={espacio.m} style={s.tarjeta}>
              <Text style={[tipografia.etiqueta, numerosTabulares, s.suave]}>
                Paso {rutaManual.paso + 1} de {rutaManual.tramos.length} · {ETIQUETA_NIVEL[tramoActual.nivel]}
                {tramoActual.nivelLlegada !== tramoActual.nivel ? ` → ${ETIQUETA_NIVEL[tramoActual.nivelLlegada]}` : ''}
              </Text>
              <Text style={[tipografia.subtitulo, s.texto]} accessibilityLiveRegion="polite">
                {tramoActual.indicacion}
              </Text>
              <View style={s.botones}>
                <BotonRuta
                  texto="Anterior"
                  variante="secundario"
                  accion={() => avanzarRuta(-1)}
                  deshabilitado={rutaManual.paso === 0}
                />
                <BotonRuta
                  texto="Siguiente"
                  variante="primario"
                  accion={() => avanzarRuta(1)}
                  deshabilitado={rutaManual.paso === rutaManual.tramos.length - 1}
                />
              </View>
              <Boton titulo="Finalizar ruta" variante="texto" compacto anchoCompleto onPress={finalizarRuta} />
            </Tarjeta>
          </Aparecer>
        ) : datosTarjeta ? (
          <Aparecer id={datosTarjeta.lugar?.id ?? zonaSeleccionadaId ?? undefined}>
            <Tarjeta variante="clay" alta padding={espacio.sm} style={s.tarjeta}>
              <View style={s.tarjetaFila}>
                {mostrarFotoReal && datosTarjeta.fotoPortadaUrl ? (
                  <ImagenConFondo
                    uri={datosTarjeta.fotoPortadaUrl}
                    radio={radios.m}
                    iconoVacio={datosTarjeta.iconoRespaldo as NombreIcono}
                    style={s.foto}
                  />
                ) : (
                  // Sin foto: ícono blanco sobre el color de la categoría (el color es gráfico, no texto).
                  <View style={[s.foto, s.sinFoto]}>
                    <View style={[s.iconoCategoria, { backgroundColor: datosTarjeta.colorCategoria }]}>
                      <MaterialCommunityIcons
                        name={datosTarjeta.iconoRespaldo as NombreIcono}
                        size={22}
                        color={colores.textoSobreOscuro}
                      />
                    </View>
                  </View>
                )}

                <View style={s.tarjetaTextos}>
                  <Text style={[tipografia.subtitulo, s.texto]} numberOfLines={2}>
                    {datosTarjeta.titulo}
                  </Text>
                  <Text style={[tipografia.cuerpoChico, s.suave]} numberOfLines={1}>
                    {[datosTarjeta.ubicacion, datosTarjeta.categoriaNombre].filter(Boolean).join(' · ')}
                  </Text>
                  <View style={s.filaDato}>
                    <MaterialCommunityIcons
                      name={datosTarjeta.lugar ? 'database-check-outline' : 'information-outline'}
                      size={16}
                      color={colores.textoSuave}
                    />
                    <Text style={[tipografia.cuerpoChico, s.suave]} numberOfLines={1}>
                      {[zonaTarjeta?.nivelTexto, datosTarjeta.lugar ? 'En Supabase' : 'Referencia']
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                </View>

                <BotonIcono
                  icono="close"
                  etiqueta="Cerrar tarjeta"
                  variante="plano"
                  onPress={() => {
                    setZonaSeleccionadaId(null);
                    setMostrarLugarSinZona(false);
                  }}
                />
              </View>

              <Text style={[tipografia.cuerpoChico, s.suave]} numberOfLines={3}>
                {datosTarjeta.descripcion}
              </Text>

              {lugarReferencia && (
                <Text style={[tipografia.cuerpoChico, s.suave]}>Ficha y AR de {lugarReferencia.nombre}</Text>
              )}
              {!idDestino && (
                <Text style={[tipografia.cuerpoChico, s.suave]}>
                  No hay un lugar publicado disponible para esta zona.
                </Text>
              )}

              <View style={s.botones}>
                {zonaTarjeta && (
                  <Boton
                    titulo="Entrar"
                    variante="secundario"
                    icono="eye-outline"
                    compacto
                    style={s.boton}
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
                  />
                )}
                <Boton
                  titulo="Ver ficha"
                  variante="secundario"
                  compacto
                  deshabilitado={!idDestino}
                  style={s.boton}
                  onPress={() => abrirLugar('/(app)/lugar/[id]')}
                />
                <Boton
                  titulo="Ver en AR"
                  variante="ar"
                  compacto
                  deshabilitado={!idDestino}
                  style={s.boton}
                  onPress={() => abrirLugar('/(app)/ar/[id]')}
                />
              </View>
            </Tarjeta>
          </Aparecer>
        ) : !recorridoActivo ? (
          <AvisoFlotante
            icono="gesture-tap"
            texto={
              modoInterior
                ? '1 dedo desplaza · 2 dedos giran o acercan · Toca para ver la ficha'
                : '1 dedo desplaza · 2 dedos giran o acercan · Doble toque centra'
            }
          />
        ) : null}
      </View>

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

function BotonRuta({
  texto,
  accion,
  variante = 'secundario',
  deshabilitado = false,
}: {
  texto: string;
  accion: () => void;
  variante?: 'primario' | 'secundario';
  deshabilitado?: boolean;
}) {
  return (
    <Boton
      titulo={texto}
      variante={variante}
      compacto
      deshabilitado={deshabilitado}
      onPress={accion}
      style={s.boton}
    />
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
        <Tarjeta variante="clay" alta padding={espacio.m} style={s.panelBuscador}>
          <View style={s.filaBuscador} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={[tipografia.subtitulo, s.texto, s.flexible]}>
              ¿A dónde quieres ir?
            </Text>
            <BotonIcono icono="close" etiqueta="Cerrar buscador" variante="plano" onPress={alCerrar} />
          </View>

          {(['origen', 'destino'] as const).map((opcion) => {
            const titulo = opcion === 'origen' ? 'Punto de partida' : 'Destino';
            const seleccion = opcion === 'origen' ? origen : destino;
            const activo = campo === opcion;
            return (
              <Pressable
                key={opcion}
                accessibilityRole="button"
                accessibilityLabel={`${titulo}: ${seleccion ? seleccion.nombre : 'sin elegir'}`}
                accessibilityState={{ selected: activo }}
                android_ripple={{ color: colores.ondaToque }}
                onPress={() => { setCampo(opcion); setConsulta(''); }}
                style={[s.campoRuta, activo && s.campoRutaActivo]}
              >
                <Text style={[tipografia.etiquetaChica, s.suave]}>{titulo}</Text>
                <Text style={[tipografia.cuerpo, s.texto]} numberOfLines={1}>
                  {seleccion ? `${seleccion.nombre} · ${seleccion.piso}` : 'Elegir destino'}
                </Text>
              </Pressable>
            );
          })}

          <CampoTexto
            etiqueta={campo === 'origen' ? 'Buscar punto de partida' : 'Buscar destino'}
            icono="magnify"
            placeholder="Busca por nombre, piso o categoría"
            value={consulta}
            onChangeText={setConsulta}
            autoCorrect={false}
          />

          <ScrollView style={s.resultadosRuta} keyboardShouldPersistTaps="handled">
            {resultados.length === 0 && (
              <Text style={[tipografia.cuerpoChico, s.suave, s.sinResultados]}>No hay coincidencias.</Text>
            )}
            {resultados.map((opcion, i) => (
              <FilaLista
                key={opcion.id}
                icono={opcion.nodoId ? 'map-marker-outline' : 'map-marker-off-outline'}
                titulo={opcion.nombre}
                detalle={`${opcion.piso} · ${opcion.categoria}${opcion.nodoId ? '' : ' · Sin ubicación en la maqueta'}`}
                onPress={
                  opcion.nodoId
                    ? () => {
                        alElegir(campo, opcion.id);
                        setConsulta('');
                        if (campo === 'origen') setCampo('destino');
                      }
                    : undefined
                }
                divisor={i < resultados.length - 1}
              />
            ))}
          </ScrollView>

          {error && (
            <View style={s.filaDato} accessibilityLiveRegion="polite">
              <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colores.error} />
              <Text style={[tipografia.cuerpoChico, s.textoError]}>{error}</Text>
            </View>
          )}

          <Boton
            titulo="Iniciar ruta"
            icono="routes"
            anchoCompleto
            deshabilitado={!origen?.nodoId || !destino?.nodoId}
            onPress={alIniciar}
          />
        </Tarjeta>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Aire dentro de los scroll horizontales para que la sombra del cristal no se recorte.
const FILAS_AIRE = espacio.xs;

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  webview: { flex: 1, backgroundColor: colores.fondo },

  capaSuperior: {
    position: 'absolute',
    top: espacio.s - FILAS_AIRE,
    left: 0,
    right: 0,
    gap: espacio.xs,
    zIndex: zIndex.controles,
  },
  filaScroll: { flexGrow: 0 },
  filaChips: {
    paddingHorizontal: MARGEN_PANTALLA,
    paddingVertical: FILAS_AIRE,
    gap: espacio.s,
    alignItems: 'center',
  },
  avisoError: { marginHorizontal: MARGEN_PANTALLA },

  // `bottom` sale de useEspacioDock en el render.
  inferior: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: MARGEN_PANTALLA,
    gap: espacio.s,
    zIndex: zIndex.tarjeta,
  },
  bannerGuia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    padding: espacio.xs,
  },
  bannerGuiaCentro: { flex: 1, gap: espacio.xxs },
  textoSobreOscuro: { color: colores.textoSobreOscuro },
  textoSuaveSobreOscuro: { color: colores.textoSuaveSobreOscuro },

  tarjeta: { gap: espacio.sm },
  tarjetaFila: { flexDirection: 'row', gap: espacio.sm, alignItems: 'flex-start' },
  foto: { width: 72, height: 72, borderRadius: radios.m },
  sinFoto: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficieSuave,
  },
  iconoCategoria: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarjetaTextos: { flex: 1, gap: espacio.xs },
  filaDato: { flexDirection: 'row', alignItems: 'center', gap: espacio.xs },
  texto: { color: colores.texto },
  suave: { flexShrink: 1, color: colores.textoSuave },
  textoError: { flexShrink: 1, color: colores.error },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  boton: { flexGrow: 1, flexBasis: 0, minWidth: 100 },

  fondoBuscador: {
    flex: 1,
    justifyContent: 'center',
    padding: MARGEN_PANTALLA,
    backgroundColor: colores.velo,
  },
  panelBuscador: { maxHeight: '90%', gap: espacio.sm },
  filaBuscador: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  flexible: { flex: 1 },
  campoRuta: {
    minHeight: ALTURA_TACTIL,
    justifyContent: 'center',
    gap: espacio.xxs,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
    borderRadius: radios.campo,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    backgroundColor: colores.superficie,
    overflow: 'hidden',
  },
  campoRutaActivo: { borderWidth: 2, borderColor: colores.primario },
  resultadosRuta: { maxHeight: 240, flexShrink: 1 },
  sinResultados: { paddingVertical: espacio.s },
});
