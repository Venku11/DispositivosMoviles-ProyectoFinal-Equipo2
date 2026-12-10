// Mapa de lugares (Sprint 3): marcadores por categoría, filtro, tarjeta del lugar elegido
// y botón para abrir su detalle. El detalle registra la visita con origen 'mapa'.
// También se abre desde "Ver en el mapa" del detalle: /mapa?lugar=<id>&t=<marca de tiempo>.
import type { Categoria, Lugar } from '@guia/compartido';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapaCampus } from '@/componentes/MapaCampus';
import { esPantallaCompacta } from '@/componentes/tema';
import { urlComoLlegar } from '@/lib/campus';
import { api } from '@/lib/supabase';
import { useMovimientoReducido } from '@/ui/animaciones';
import {
  Boton,
  BotonIcono,
  Chip,
  Cristal,
  EstadoError,
  ImagenConFondo,
  Insignia,
  Tarjeta,
  Teselado,
} from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import {
  alturas,
  colores,
  curva,
  duracion,
  espacio,
  MARGEN_PANTALLA,
  radios,
  resorte,
  tipografia,
  zIndex,
} from '@/ui/tokens';

export default function Mapa() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { top, left, right } = useSafeAreaInsets();
  const { anclaSobreBarra } = useEspacioBarra();
  const compacta = esPantallaCompacta(width, height);
  const margen = compacta ? espacio.sm : MARGEN_PANTALLA;
  const [altoMapa, setAltoMapa] = useState(0);
  // Debajo de los filtros y de los dos botones que dibuja MapaCampus (ubicación y satélite).
  const topControles3D =
    top + espacio.sm + alturas.chip + espacio.sm + 2 * (alturas.controlCompacto + espacio.s);
  const limiteTarjeta = Math.max(0, Math.min(
    height * 0.42,
    (altoMapa || height) - anclaSobreBarra - top - alturas.chip - espacio.l,
  ));
  const margenDerechoTarjeta = height <= 420 && width > height
    ? MARGEN_PANTALLA + alturas.controlCompacto + espacio.s
    : right + margen;
  const params = useLocalSearchParams<{ lugar?: string; t?: string }>();
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(params.lugar ?? null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setLugares(await api.lugares.listar());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los lugares.');
    }
  }, []);

  useEffect(() => {
    void cargar();
    api.categorias.listar().then(setCategorias).catch(() => {});
  }, [cargar]);

  // Tiempo real: si el panel crea, mueve o publica un lugar, el mapa se actualiza solo.
  useEffect(() => api.lugares.suscribirse(() => void cargar()), [cargar]);

  // "Ver en el mapa" desde el detalle: selecciona ese lugar y quita el filtro para que se vea.
  useEffect(() => {
    if (params.lugar) {
      setCategoriaId(null);
      setSeleccionadoId(params.lugar);
    }
  }, [params.lugar, params.t]);

  const colorPorCategoria = useMemo(
    () => new Map(categorias.map((c) => [c.id, c.color ?? colores.textoSuave] as const)),
    [categorias],
  );
  const nombreCategoria = useMemo(
    () => new Map(categorias.map((c) => [c.id, c.nombre] as const)),
    [categorias],
  );
  const colorDe = useCallback(
    (lugar: Lugar) => colorPorCategoria.get(lugar.categoria_id ?? -1) ?? colores.textoSuave,
    [colorPorCategoria],
  );

  const visibles = useMemo(
    () => (lugares ?? []).filter((l) => categoriaId === null || l.categoria_id === categoriaId),
    [lugares, categoriaId],
  );
  const seleccionado = visibles.find((l) => l.id === seleccionadoId) ?? null;
  const lugaresConMarcador = visibles.filter(
    (lugar) =>
      Number.isFinite(lugar.latitud) && Math.abs(lugar.latitud) <= 90 &&
      Number.isFinite(lugar.longitud) && Math.abs(lugar.longitud) <= 180,
  );
  const seleccionadoTieneMarcador = seleccionado !== null && lugaresConMarcador.includes(seleccionado);

  // Solo se muestran las categorías que tienen al menos un lugar.
  const categoriasConLugares = categorias.filter((c) =>
    (lugares ?? []).some((l) => l.categoria_id === c.id),
  );

  function elegirCategoria(id: number | null) {
    setCategoriaId(id);
    setSeleccionadoId(null);
  }

  function abrirDetalle(id: string) {
    router.push({ pathname: '/(app)/lugar/[id]', params: { id, origen: 'mapa', desde: 'mapa' } });
  }

  return (
    <View style={s.pantalla} onLayout={(e) => setAltoMapa(e.nativeEvent.layout.height)}>
      <MapaCampus
        lugares={lugaresConMarcador}
        colorDe={colorDe}
        seleccionadoId={seleccionadoTieneMarcador ? seleccionado?.id ?? null : null}
        onSeleccionar={setSeleccionadoId}
      />

      {/* Filtros por categoría, flotando sobre el mapa. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[s.filtros, { top: top + espacio.sm - FILTROS_AIRE, left, right }]}
        contentContainerStyle={[s.filtrosContenido, { paddingHorizontal: margen }]}
      >
        <Chip
          sobreMapa
          compacto={compacta}
          texto="Todos"
          activo={categoriaId === null}
          onPress={() => elegirCategoria(null)}
        />
        {categoriasConLugares.map((c) => (
          <Chip
            key={c.id}
            sobreMapa
            compacto={compacta}
            texto={c.nombre}
            colorCategoria={c.color ?? colores.textoSuave}
            activo={categoriaId === c.id}
            onPress={() => elegirCategoria(categoriaId === c.id ? null : c.id)}
          />
        ))}
      </ScrollView>

      {/* Recorrido 3D del campus: botón de ícono, en la misma columna que ubicación y satélite
          (esos dos los dibuja MapaCampus; este va justo debajo de ellos). */}
      <BotonIcono
        icono="cube-outline"
        etiqueta="Abrir la vista 3D del campus"
        variante="cristalClaro"
        onPress={() => router.push('/(app)/recorrido-3d')}
        style={[s.boton3D, { top: topControles3D }]}
      />

      {lugares === null && !error && (
        <Cristal tono="claro" radio={radios.l} style={[s.aviso, { bottom: anclaSobreBarra }]}>
          <ActivityIndicator color={colores.primario} />
          <Text style={[tipografia.cuerpoChico, s.avisoTexto]}>Cargando lugares…</Text>
        </Cristal>
      )}

      {error && (
        <Cristal
          tono="claro"
          radio={radios.l}
          style={[s.aviso, s.avisoError, { bottom: anclaSobreBarra }]}
        >
          <EstadoError compacto mensaje={error} onReintentar={() => void cargar()} />
        </Cristal>
      )}

      {lugares !== null && !error && visibles.length === 0 && (
        <Cristal tono="claro" radio={radios.l} style={[s.aviso, { bottom: anclaSobreBarra }]}>
          <Text style={[tipografia.cuerpoChico, s.avisoTexto]}>
            {lugares.length === 0
              ? 'Todavía no hay lugares publicados.'
              : 'No hay lugares en esta categoría.'}
          </Text>
        </Cristal>
      )}

      {seleccionado && (
        <EntradaTarjeta style={[s.tarjetaAncla, {
          bottom: anclaSobreBarra,
          left: left + margen,
          right: margenDerechoTarjeta,
        }]}>
          <TarjetaLugar
            lugar={seleccionado}
            compacta={compacta}
            limite={limiteTarjeta}
            categoria={nombreCategoria.get(seleccionado.categoria_id ?? -1) ?? null}
            color={colorDe(seleccionado)}
            tieneMarcador={seleccionadoTieneMarcador}
            onCerrar={() => setSeleccionadoId(null)}
            onAbrir={() => abrirDetalle(seleccionado.id)}
            onAbrirAR={() =>
              router.push({
                pathname: '/(app)/ar/[id]',
                params: { id: seleccionado.id, origen: 'mapa', desde: 'mapa' },
              })
            }
          />
        </EntradaTarjeta>
      )}
    </View>
  );
}

// Entrada de la tarjeta del lugar elegido: sube 24 dp con resorte y aparece. Solo entrada
// (la salida inmediata es el comportamiento de siempre). Con "reducir movimiento", fundido corto.
function EntradaTarjeta({ children, style }: { children: ReactNode; style: StyleProp<ViewStyle> }) {
  const reducido = useMovimientoReducido();
  const opacidad = useRef(new Animated.Value(0)).current;
  const desplazamiento = useRef(new Animated.Value(reducido ? 0 : DESPLAZAMIENTO_ENTRADA)).current;

  useEffect(() => {
    const animacion = reducido
      ? Animated.timing(opacidad, {
          toValue: 1,
          duration: duracion.reducida,
          easing: curva.entrada,
          useNativeDriver: true,
        })
      : Animated.parallel([
          Animated.timing(opacidad, {
            toValue: 1,
            duration: duracion.normal,
            easing: curva.entrada,
            useNativeDriver: true,
          }),
          Animated.spring(desplazamiento, {
            toValue: 0,
            stiffness: resorte.indicador.stiffness,
            damping: resorte.indicador.damping,
            mass: resorte.indicador.mass,
            useNativeDriver: true,
          }),
        ]);
    animacion.start();
    return () => animacion.stop();
  }, [reducido, opacidad, desplazamiento]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[style, { opacity: opacidad, transform: [{ translateY: desplazamiento }] }]}
    >
      {children}
    </Animated.View>
  );
}

function TarjetaLugar({
  lugar,
  compacta,
  limite,
  categoria,
  color,
  tieneMarcador,
  onCerrar,
  onAbrir,
  onAbrirAR,
}: {
  lugar: Lugar;
  compacta: boolean;
  limite: number;
  categoria: string | null;
  color: string;
  tieneMarcador: boolean;
  onCerrar: () => void;
  onAbrir: () => void;
  onAbrirAR: () => void;
}) {
  const accionesExtra = (lugar.modelo_url ? 1 : 0) + (tieneMarcador ? 1 : 0);
  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');

  return (
    <Tarjeta variante="clay" alta padding={0} style={{ maxHeight: limite }}>
      <ScrollView
        style={s.desplazamiento}
        nestedScrollEnabled
        contentContainerStyle={[s.tarjeta, compacta && s.tarjetaCompacta]}
      >
        <View style={s.tarjetaFila}>
          <ImagenConFondo
            uri={lugar.foto_portada_url}
            radio={radios.m}
            style={[s.foto, compacta && s.fotoCompacta]}
            iconoVacio="image-outline"
          />
          <View style={s.tarjetaTextos}>
            <Text style={[tipografia.subtitulo, s.nombre]} numberOfLines={2}>
              {lugar.nombre}
            </Text>
            {categoria && (
              <View style={s.filaCategoria}>
                <Teselado color={color} tamano={14} />
                <Text style={[tipografia.cuerpoChico, s.suave]} numberOfLines={1}>
                  {categoria}
                </Text>
              </View>
            )}
            {ubicacion !== '' && (
              <Text style={[tipografia.cuerpoChico, s.suave]} numberOfLines={1}>
                {ubicacion}
              </Text>
            )}
            {!lugar.publicado && <Insignia variante="borrador" texto="Borrador" />}
          </View>
          <BotonIcono icono="close" etiqueta="Cerrar" variante="plano" onPress={onCerrar} />
        </View>

        <View style={s.acciones}>
          {/* Con tres acciones, "Ver detalle" ocupa su propia fila y las otras dos se reparten la
              siguiente: así ningún título se parte en varias líneas. */}
          <Boton
            titulo="Ver detalle"
            variante="primario"
            compacto
            estrecho={compacta}
            onPress={onAbrir}
            style={accionesExtra >= 2 ? s.accionCompleta : s.accion}
          />
          {lugar.modelo_url && (
            <Boton titulo="Ver en AR" variante="ar" compacto estrecho onPress={onAbrirAR} style={s.accion} />
          )}
          {tieneMarcador && (
            <Boton
              titulo="Cómo llegar"
              variante="secundario"
              icono="walk"
              compacto
              estrecho
              onPress={() => void Linking.openURL(urlComoLlegar(lugar))}
              style={s.accion}
            />
          )}
        </View>
        {!tieneMarcador && (
          <Text style={[tipografia.cuerpoChico, s.suave]}>
            Este lugar aún no tiene coordenadas en el mapa.
          </Text>
        )}
      </ScrollView>
    </Tarjeta>
  );
}

// Espacio que dejan los filtros: la sombra del cristal necesita aire dentro del scroll
// horizontal (que recorta), así que el scroll sube lo mismo que se le suma de relleno.
const FILTROS_AIRE = espacio.s;
const DESPLAZAMIENTO_ENTRADA = 24;

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  filtros: { position: 'absolute', left: 0, right: 0, flexGrow: 0, zIndex: zIndex.controles },
  filtrosContenido: {
    paddingVertical: FILTROS_AIRE,
    gap: espacio.s,
    alignItems: 'center',
  },
  // `bottom` (sobre la barra flotante) se calcula con useEspacioBarra en el render.
  aviso: {
    position: 'absolute',
    left: MARGEN_PANTALLA,
    right: MARGEN_PANTALLA,
    zIndex: zIndex.tarjeta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.s,
    padding: espacio.m,
  },
  avisoTexto: { color: colores.textoSuave },
  // EstadoError compacto ya trae su propio relleno.
  avisoError: { padding: 0 },
  tarjetaAncla: {
    position: 'absolute',
    zIndex: zIndex.tarjeta,
  },
  desplazamiento: { flexGrow: 0, flexShrink: 1 },
  tarjeta: { gap: espacio.sm, padding: espacio.sm },
  tarjetaCompacta: { gap: espacio.s },
  tarjetaFila: { flexDirection: 'row', gap: espacio.sm, alignItems: 'flex-start' },
  foto: { width: 72, height: 72 },
  fotoCompacta: { width: 52, height: 52 },
  tarjetaTextos: { flex: 1, gap: espacio.xs },
  nombre: { color: colores.texto },
  filaCategoria: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  suave: { color: colores.textoSuave, flexShrink: 1 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  accion: { flexGrow: 1, flexBasis: 0, minWidth: 120 },
  accionCompleta: { flexGrow: 1, flexBasis: '100%' },
  // `top` (debajo de los botones de ubicación y satélite) se calcula en el render.
  boton3D: { position: 'absolute', right: MARGEN_PANTALLA, zIndex: zIndex.controles },
});