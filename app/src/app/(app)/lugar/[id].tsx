// Detalle de un lugar: galería, datos, favorito y registro de la visita.
// Lo abren el catálogo (origen 'catalogo'), el mapa ('mapa') y el escáner QR ('qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { LugarDetalle } from '@guia/compartido';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { api } from '@/lib/supabase';

const ORIGENES = ['catalogo', 'qr', 'mapa', 'ar'] as const;
type Origen = (typeof ORIGENES)[number];

// Si no llega un origen válido por los parámetros, se cuenta como visita desde el catálogo.
function leerOrigen(valor: string | undefined): Origen {
  return ORIGENES.find((o) => o === valor) ?? 'catalogo';
}

// Portada primero y luego la galería, sin repetir direcciones.
function armarImagenes(lugar: LugarDetalle): string[] {
  const urls = [lugar.foto_portada_url, ...lugar.fotos.map((f) => f.url)].filter(
    (u): u is string => !!u,
  );
  return urls.filter((u, i) => urls.indexOf(u) === i);
}

// PENDIENTE de otros sprints: cuando existan sus pantallas, estas dos funciones
// navegan hacia ellas (Sprint 4: ar/[id]; Sprint 3: la pestaña del mapa).
function abrirAR() {
  Alert.alert('Realidad aumentada', 'Esta función estará disponible pronto.');
}
function abrirMapa() {
  Alert.alert('Mapa', 'Esta función estará disponible pronto.');
}

export default function DetalleLugar() {
  const { id, origen } = useLocalSearchParams<{ id: string; origen?: string }>();
  const { width } = useWindowDimensions();

  // undefined = cargando, null = el lugar no existe (o ya no se puede ver).
  const [lugar, setLugar] = useState<LugarDetalle | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [esFavorito, setEsFavorito] = useState(false);
  const [guardandoFavorito, setGuardandoFavorito] = useState(false);
  const [fotoActual, setFotoActual] = useState(0);
  const visitaRegistrada = useRef(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const [datos, favoritos] = await Promise.all([
        api.lugares.obtener(id),
        api.favoritos.ids().catch(() => new Set<string>()),
      ]);
      setLugar(datos);
      setEsFavorito(favoritos.has(id));
      // La visita se registra una sola vez, y solo si el lugar existe.
      if (datos && !visitaRegistrada.current) {
        visitaRegistrada.current = true;
        api.visitas.registrar(id, leerOrigen(origen)).catch(() => {});
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el lugar.');
    }
  }, [id, origen]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function alternarFavorito() {
    if (guardandoFavorito) return;
    const eraFavorito = esFavorito;
    setGuardandoFavorito(true);
    setEsFavorito(!eraFavorito); // cambia al instante; si falla, se regresa
    try {
      const nuevoEstado = await api.favoritos.alternar(id, eraFavorito);
      setEsFavorito(nuevoEstado);
    } catch (e) {
      setEsFavorito(eraFavorito);
      Alert.alert(
        'No se pudo actualizar el favorito',
        e instanceof Error ? e.message : 'Intenta de nuevo.',
      );
    } finally {
      setGuardandoFavorito(false);
    }
  }

  const imagenes = lugar ? armarImagenes(lugar) : [];
  const ubicacion = lugar ? [lugar.edificio, lugar.piso].filter(Boolean).join(' · ') : '';

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: lugar?.nombre ?? 'Lugar' }} />

      {error && lugar === undefined ? (
        <View style={s.centro}>
          <MensajeError mensaje={error} />
          <Boton titulo="Reintentar" variante="texto" onPress={() => void cargar()} />
        </View>
      ) : lugar === undefined ? (
        <View style={s.centro}>
          <ActivityIndicator color={colores.primario} />
        </View>
      ) : lugar === null ? (
        <View style={s.centro}>
          <Text style={s.mensaje}>Este lugar ya no está disponible.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.contenido}>
          <View>
            {imagenes.length > 0 ? (
              <FlatList
                data={imagenes}
                keyExtractor={(url) => url}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) =>
                  setFotoActual(Math.round(e.nativeEvent.contentOffset.x / width))
                }
                renderItem={({ item }) => (
                  <Image
                    source={{ uri: item }}
                    style={{ width, height: ALTO_GALERIA }}
                    resizeMode="cover"
                  />
                )}
              />
            ) : (
              <View style={[s.sinFoto, { width, height: ALTO_GALERIA }]}>
                <MaterialCommunityIcons name="image-outline" size={48} color={colores.textoSuave} />
              </View>
            )}

            {imagenes.length > 1 && (
              <View style={s.contador}>
                <Text style={s.contadorTexto}>
                  {fotoActual + 1} / {imagenes.length}
                </Text>
              </View>
            )}

            <Pressable
              style={s.corazon}
              onPress={() => void alternarFavorito()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={esFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
            >
              <MaterialCommunityIcons
                name={esFavorito ? 'heart' : 'heart-outline'}
                size={26}
                color={esFavorito ? colores.error : colores.textoSuave}
              />
            </Pressable>
          </View>

          <View style={s.cuerpo}>
            <Text style={s.nombre}>{lugar.nombre}</Text>

            {lugar.categoria && (
              <View style={s.fila}>
                <View
                  style={[s.punto, { backgroundColor: lugar.categoria.color ?? colores.textoSuave }]}
                />
                <Text style={s.categoria}>{lugar.categoria.nombre}</Text>
              </View>
            )}

            {ubicacion !== '' && (
              <View style={s.fila}>
                <MaterialCommunityIcons
                  name="map-marker-outline"
                  size={18}
                  color={colores.textoSuave}
                />
                <Text style={s.ubicacion}>{ubicacion}</Text>
              </View>
            )}

            {!lugar.publicado && <Text style={s.borrador}>Borrador: todavía no es visible para los visitantes.</Text>}

            {lugar.descripcion ? (
              <Text style={s.descripcion}>{lugar.descripcion}</Text>
            ) : null}

            <View style={s.botones}>
              {lugar.modelo_url ? <Boton titulo="Ver en AR" onPress={abrirAR} /> : null}
              <Boton titulo="Ver en el mapa" variante="texto" onPress={abrirMapa} />
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const ALTO_GALERIA = 260;

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.m, gap: espacio.m },
  mensaje: { color: colores.textoSuave, textAlign: 'center' },
  contenido: { paddingBottom: espacio.xl },
  sinFoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.borde },
  contador: {
    position: 'absolute',
    bottom: espacio.s,
    right: espacio.s,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderRadius: 999,
    paddingHorizontal: espacio.s + 2,
    paddingVertical: espacio.xs,
  },
  contadorTexto: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  corazon: {
    position: 'absolute',
    top: espacio.m,
    right: espacio.m,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 999,
    padding: espacio.s,
  },
  cuerpo: { padding: espacio.m, gap: espacio.s },
  nombre: { fontSize: 24, fontWeight: '700', color: colores.texto },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  punto: { width: 10, height: 10, borderRadius: 5 },
  categoria: { color: colores.texto, fontWeight: '600' },
  ubicacion: { color: colores.textoSuave },
  borrador: { color: colores.textoSuave, fontStyle: 'italic' },
  descripcion: { color: colores.texto, fontSize: 16, lineHeight: 24, marginTop: espacio.s },
  botones: { marginTop: espacio.m, gap: espacio.s, borderRadius: radio },
});