// Detalle de un lugar: galería, datos, favorito y registro de la visita.
// Lo abren el catálogo (origen 'catalogo'), el mapa ('mapa') y el escáner QR ('qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { puede, type LugarDetalle } from '@guia/compartido';
import * as Location from 'expo-location';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { useSesion } from '@/contexto/Sesion';
import { resolverZonaDeLugar } from '@/lib/maquetaCampus';
import { api } from '@/lib/supabase';
import { useLugarEnTiempoReal } from '@/lib/useLugarEnTiempoReal';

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

export default function DetalleLugar() {
  const { id, origen, desde } = useLocalSearchParams<{
    id: string;
    origen?: string;
    desde?: string;
  }>();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const enFoco = useIsFocused();
  const { perfil } = useSesion();
  const [fijandoUbicacion, setFijandoUbicacion] = useState(false);

  const { lugar, error, reintentar } = useLugarEnTiempoReal(id);
  const [esFavorito, setEsFavorito] = useState(false);
  const [guardandoFavorito, setGuardandoFavorito] = useState(false);
  const [fotoActual, setFotoActual] = useState(0);
  const visitaRegistrada = useRef<string | null>(null);

  useEffect(() => {
    let activo = true;
    setEsFavorito(false);
    api.favoritos.ids().then((favoritos) => {
      if (activo) setEsFavorito(favoritos.has(id));
    }).catch(() => {});
    return () => { activo = false; };
  }, [id]);

  useEffect(() => {
    if (!lugar || visitaRegistrada.current === id) return;
    visitaRegistrada.current = id;
    api.visitas.registrar(id, leerOrigen(origen)).catch(() => {});
  }, [id, lugar, origen]);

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

  // Abre la experiencia de Realidad Aumentada / Visor 3D manteniendo el historial
  // para poder regresar tanto al detalle como al recorrido 3D si se originó allí.
  function abrirAR() {
    router.push({
      pathname: '/(app)/ar/[id]',
      params: {
        id,
        origen: leerOrigen(origen),
        desde: desde ?? 'lugar',
        regreso: 'lugar',
      },
    });
  }

  function abrir3D() {
    if (!lugar) return;
    const zona = resolverZonaDeLugar(lugar);
    const destino = {
      pathname: '/(app)/recorrido-3d' as const,
      params: { lugarId: id, ...(zona ? { zonaId: zona.id } : {}), desde: 'lugar' },
    };
    if (desde === 'recorrido-3d' && router.canGoBack()) {
      router.dismissTo(destino);
    } else {
      router.push(destino);
    }
  }

  // Regresa a las pestañas y abre el mapa con este lugar seleccionado.
  // t cambia en cada toque para que el mapa reaccione aunque sea el mismo lugar.
  function abrirMapa() {
    router.dismissTo({
      pathname: '/mapa',
      params: { lugar: id, t: String(Date.now()), desde: desde ?? 'lugar' },
    });
  }

  // Solo guías y admins (en el celular): guarda la posición GPS actual como coordenadas
  // del lugar. Sirve para poner las coordenadas reales caminando por el campus.
  async function fijarUbicacion() {
    if (fijandoUbicacion) return;
    setFijandoUbicacion(true);
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        Alert.alert('Ubicación desactivada', 'Permite el acceso a tu ubicación para usar esta opción.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      const latitud = Number(coords.latitude.toFixed(6));
      const longitud = Number(coords.longitude.toFixed(6));
      const precision = coords.accuracy ? `±${Math.round(coords.accuracy)} m` : 'desconocida';
      Alert.alert(
        '¿Guardar esta ubicación?',
        `Latitud ${latitud}\nLongitud ${longitud}\nPrecisión: ${precision}\n\n` +
          'Párate frente a la entrada del lugar. Si la precisión es mayor a 15 m, espera unos segundos al aire libre y vuelve a intentarlo.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Guardar',
            onPress: () => {
              api.lugares
                .actualizar(id, { latitud, longitud })
                .then(() => {
                  reintentar();
                  Alert.alert('Listo', 'Se guardaron las coordenadas del lugar.');
                })
                .catch((e: unknown) =>
                  Alert.alert(
                    'No se pudo guardar',
                    e instanceof Error ? e.message : 'Intenta de nuevo.',
                  ),
                );
            },
          },
        ],
      );
    } catch {
      Alert.alert('Ubicación', 'No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.');
    } finally {
      setFijandoUbicacion(false);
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
          <Boton titulo="Reintentar" variante="texto" onPress={reintentar} />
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
                  {Math.min(fotoActual + 1, imagenes.length)} / {imagenes.length}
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
              <Boton titulo="Ver 3D" onPress={abrir3D} />
              <Boton titulo="Ver en AR" onPress={abrirAR} />
              <Boton titulo="Ver en el mapa" variante="texto" onPress={abrirMapa} />
            </View>

            {puede.editarContenido(perfil) && Platform.OS !== 'web' && (
              <View style={s.herramientas}>
                <Text style={s.herramientasTitulo}>Herramientas del equipo</Text>
                <Text style={s.herramientasTexto}>
                  Coordenadas actuales: {lugar.latitud}, {lugar.longitud}
                </Text>
                <Boton
                  titulo="Usar mi ubicación para este lugar"
                  variante="texto"
                  cargando={fijandoUbicacion}
                  onPress={() => void fijarUbicacion()}
                />
              </View>
            )}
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
  herramientas: {
    marginTop: espacio.m,
    padding: espacio.m,
    gap: espacio.xs,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    borderStyle: 'dashed',
  },
  herramientasTitulo: { fontWeight: '700', color: colores.texto },
  herramientasTexto: { color: colores.textoSuave },
});
