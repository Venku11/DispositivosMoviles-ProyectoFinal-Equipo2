// Mapa de lugares (Sprint 3): marcadores por categoría, filtro, tarjeta del lugar elegido
// y botón para abrir su detalle. El detalle registra la visita con origen 'mapa'.
// También se abre desde "Ver en el mapa" del detalle: /mapa?lugar=<id>&t=<marca de tiempo>.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Categoria, Lugar } from '@guia/compartido';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MapaCampus } from '@/componentes/MapaCampus';
import { colores, espacio, radio } from '@/componentes/tema';
import { urlComoLlegar } from '@/lib/campus';
import { api } from '@/lib/supabase';

export default function Mapa() {
  const router = useRouter();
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
    <View style={s.pantalla}>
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
        style={s.filtros}
        contentContainerStyle={s.filtrosContenido}
      >
        <Chip texto="Todos" activo={categoriaId === null} onPress={() => elegirCategoria(null)} />
        {categoriasConLugares.map((c) => (
          <Chip
            key={c.id}
            texto={c.nombre}
            color={c.color ?? colores.textoSuave}
            activo={categoriaId === c.id}
            onPress={() => elegirCategoria(categoriaId === c.id ? null : c.id)}
          />
        ))}
      </ScrollView>

      {/* Botón flotante para abrir el recorrido 3D interactivo del campus */}
      <Pressable
        style={s.boton3D}
        onPress={() => router.push('/recorrido-3d')}
        accessibilityRole="button"
        accessibilityLabel="Abrir Vista 3D del Campus"
      >
        <MaterialCommunityIcons name="cube-scan" size={18} color={colores.primarioTexto} />
        <Text style={s.boton3DTexto}>Vista 3D del Campus</Text>
      </Pressable>

      {lugares === null && !error && (
        <View style={s.aviso}>
          <ActivityIndicator color={colores.primario} />
          <Text style={s.avisoTexto}>Cargando lugares…</Text>
        </View>
      )}

      {error && (
        <Pressable style={[s.aviso, s.avisoError]} onPress={() => void cargar()} accessibilityRole="button">
          <Text style={s.avisoErrorTexto}>{error}</Text>
          <Text style={s.avisoReintentar}>Toca para reintentar</Text>
        </Pressable>
      )}

      {lugares !== null && !error && visibles.length === 0 && (
        <View style={s.aviso}>
          <Text style={s.avisoTexto}>
            {lugares.length === 0
              ? 'Todavía no hay lugares publicados.'
              : 'No hay lugares en esta categoría.'}
          </Text>
        </View>
      )}

      {seleccionado && (
        <TarjetaLugar
          lugar={seleccionado}
          categoria={nombreCategoria.get(seleccionado.categoria_id ?? -1) ?? null}
          color={colorDe(seleccionado)}
          tieneMarcador={seleccionadoTieneMarcador}
          onCerrar={() => setSeleccionadoId(null)}
          onAbrir={() => abrirDetalle(seleccionado.id)}
          onAbrirAR={() => router.push({
            pathname: '/(app)/ar/[id]',
            params: { id: seleccionado.id, origen: 'mapa', desde: 'mapa' },
          })}
        />
      )}
    </View>
  );
}

function Chip({
  texto,
  activo,
  onPress,
  color,
}: {
  texto: string;
  activo: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, activo && s.chipActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
    >
      {color && <View style={[s.chipPunto, { backgroundColor: color }, activo && s.chipPuntoActivo]} />}
      <Text style={[s.chipTexto, activo && s.chipTextoActivo]} numberOfLines={1}>
        {texto}
      </Text>
    </Pressable>
  );
}

function TarjetaLugar({
  lugar,
  categoria,
  color,
  tieneMarcador,
  onCerrar,
  onAbrir,
  onAbrirAR,
}: {
  lugar: Lugar;
  categoria: string | null;
  color: string;
  tieneMarcador: boolean;
  onCerrar: () => void;
  onAbrir: () => void;
  onAbrirAR: () => void;
}) {
  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');

  return (
    <View style={s.tarjeta}>
      <View style={s.tarjetaFila}>
        {lugar.foto_portada_url ? (
          <Image source={{ uri: lugar.foto_portada_url }} style={s.foto} resizeMode="cover" />
        ) : (
          <View style={[s.foto, s.sinFoto]}>
            <MaterialCommunityIcons name="image-outline" size={28} color={colores.textoSuave} />
          </View>
        )}
        <View style={s.tarjetaTextos}>
          <Text style={s.nombre} numberOfLines={2}>
            {lugar.nombre}
          </Text>
          {categoria && (
            <View style={s.filaCategoria}>
              <View style={[s.punto, { backgroundColor: color }]} />
              <Text style={s.categoria}>{categoria}</Text>
            </View>
          )}
          {ubicacion !== '' && (
            <Text style={s.suave} numberOfLines={1}>
              {ubicacion}
            </Text>
          )}
          {!lugar.publicado && <Text style={s.borrador}>Borrador</Text>}
        </View>
        <Pressable onPress={onCerrar} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
          <MaterialCommunityIcons name="close" size={22} color={colores.textoSuave} />
        </Pressable>
      </View>

      <View style={s.acciones}>
        <Pressable style={[s.accion, s.accionPrincipal]} onPress={onAbrir} accessibilityRole="button">
          <Text style={s.accionPrincipalTexto}>Ver ficha</Text>
        </Pressable>
        <Pressable style={s.accion} onPress={onAbrirAR} accessibilityRole="button">
          <Text style={s.accionTexto}>Ver en AR</Text>
        </Pressable>
        {tieneMarcador && (
          <Pressable
            style={s.accion}
            onPress={() => void Linking.openURL(urlComoLlegar(lugar))}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="walk" size={18} color={colores.primario} />
            <Text style={s.accionTexto}>Cómo llegar</Text>
          </Pressable>
        )}
      </View>
      {!tieneMarcador && <Text style={s.suave}>Este lugar aún no tiene coordenadas en el mapa.</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  filtros: { position: 'absolute', top: 0, left: 0, right: 0, flexGrow: 0 },
  filtrosContenido: { padding: espacio.m, paddingBottom: espacio.s, gap: espacio.s },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs + 2,
    backgroundColor: colores.superficie,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 14,
    paddingVertical: 8,
    elevation: 2,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  chipActivo: { backgroundColor: colores.primario, borderColor: colores.primario },
  chipPunto: { width: 10, height: 10, borderRadius: 5 },
  chipPuntoActivo: { borderWidth: 1.5, borderColor: colores.primarioTexto },
  chipTexto: { color: colores.texto, fontWeight: '600' },
  chipTextoActivo: { color: colores.primarioTexto },
  boton3D: {
    position: 'absolute',
    top: 72,
    left: espacio.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs + 2,
    backgroundColor: colores.primario,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  boton3DTexto: { color: colores.primarioTexto, fontWeight: '700', fontSize: 13 },
  // bottom: 112 deja libre el espacio de la barra de pestañas flotante.
  aviso: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    bottom: 112,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.s,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
  },
  avisoTexto: { color: colores.textoSuave },
  avisoError: { flexDirection: 'column', backgroundColor: '#FCEDEC' },
  avisoErrorTexto: { color: colores.error, textAlign: 'center' },
  avisoReintentar: { color: colores.error, fontWeight: '700' },
  tarjeta: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    bottom: 112,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
    gap: espacio.m,
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  tarjetaFila: { flexDirection: 'row', gap: espacio.m, alignItems: 'flex-start' },
  foto: { width: 72, height: 72, borderRadius: radio - 4 },
  sinFoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.borde },
  tarjetaTextos: { flex: 1, gap: 2 },
  nombre: { fontSize: 17, fontWeight: '700', color: colores.texto },
  filaCategoria: { flexDirection: 'row', alignItems: 'center', gap: espacio.xs + 2 },
  punto: { width: 10, height: 10, borderRadius: 5 },
  categoria: { color: colores.texto, fontWeight: '600' },
  suave: { color: colores.textoSuave },
  borrador: { color: colores.textoSuave, fontStyle: 'italic' },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  accion: {
    flex: 1,
    minWidth: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.primario,
    paddingVertical: 10,
  },
  accionPrincipal: { backgroundColor: colores.primario },
  accionPrincipalTexto: { color: colores.primarioTexto, fontWeight: '700', fontSize: 15 },
  accionTexto: { color: colores.primario, fontWeight: '700', fontSize: 15 },
});
