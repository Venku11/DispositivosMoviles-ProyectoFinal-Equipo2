// Detalle de un lugar: galería, datos, favorito y registro de la visita.
// Lo abren el catálogo (origen 'catalogo'), el mapa ('mapa') y el escáner QR ('qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { puede, type LugarDetalle } from '@guia/compartido';
import * as Location from 'expo-location';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { esPantallaCompacta } from '@/componentes/tema';
import { VistaPreviaModelo } from '@/componentes/VistaPreviaModelo';
import { useSesion } from '@/contexto/Sesion';
import {
  BarraAcciones,
  ALTURA_BARRA_ACCIONES,
  Boton,
  BotonCorazon,
  BotonIcono,
  Cristal,
  Esqueleto,
  EstadoError,
  EstadoVacio,
  ImagenConFondo,
  Insignia,
  Lienzo,
  Tarjeta,
  Teselado,
} from '@/ui/componentes';
import { useEspacioDock } from '@/ui/hooks';
import {
  colores,
  espacio,
  MARGEN_PANTALLA,
  radios,
  tipografia,
} from '@/ui/tokens';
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
  const { width, height } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const compacta = esPantallaCompacta(width, height);
  const margen = compacta ? espacio.sm : MARGEN_PANTALLA;
  const altoGaleria = compacta ? Math.min(230, height * 0.39) : ALTO_GALERIA;
  const altoGaleriaVacia = compacta ? Math.min(160, height * 0.32) : ALTO_GALERIA_VACIA;
  const [altoBarra, setAltoBarra] = useState(ALTURA_BARRA_ACCIONES);
  const estiloHoja = [s.hoja, compacta && s.hojaCompacta, { paddingLeft: left + margen, paddingRight: right + margen }];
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
  const espacioDock = useEspacioDock();

  return (
    <Lienzo>
      {/* Cabecera transparente sobre la galería: regresar y favorito de cristal. El nombre
          va en el cuerpo, así que el título visible de la cabecera queda vacío. */}
      <Stack.Screen
        options={{
          title: lugar?.nombre ?? 'Lugar',
          headerTitle: '',
          headerTransparent: true,
          headerShadowVisible: false,
          headerRight: lugar
            ? () => <BotonCorazon esFavorito={esFavorito} onPress={() => void alternarFavorito()} />
            : undefined,
        }}
      />

      {error && lugar === undefined ? (
        <EstadoError mensaje={error} onReintentar={reintentar} />
      ) : lugar === undefined ? (
        <EsqueletoLugar ancho={width} altoGaleria={altoGaleria} estiloHoja={estiloHoja} />
      ) : lugar === null ? (
        <EstadoVacio
          titulo="Este lugar ya no está disponible."
          accion={router.canGoBack() ? { titulo: 'Volver', onPress: () => router.back() } : undefined}
        />
      ) : (
        <>
          <ScrollView
            contentContainerStyle={{
              // flexGrow: si el contenido es corto, la hoja llega hasta la barra de acciones
              // y el mapa queda justo encima de ella.
              flexGrow: 1,
              paddingBottom: espacioDock + altoBarra + espacio.m,
            }}
          >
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
                  renderItem={({ item, index }) => (
                    <ImagenConFondo
                      uri={item}
                      accessibilityLabel={`Foto ${index + 1} de ${lugar.nombre}`}
                      style={{ width, height: altoGaleria }}
                    />
                  )}
                />
              ) : (
                <ImagenConFondo
                  uri={null}
                  iconoVacio="image-outline"
                  style={{ width, height: altoGaleriaVacia }}
                />
              )}

              {imagenes.length > 1 && (
                <View pointerEvents="none" style={s.puntosContenedor}>
                  <Cristal
                    tono="oscuro"
                    radio={radios.pill}
                    style={s.puntos}
                    accessible
                    accessibilityLabel={`Foto ${fotoActual + 1} de ${imagenes.length}`}
                  >
                    {imagenes.map((url, i) => (
                      <View
                        key={url}
                        style={[s.punto, i === fotoActual ? s.puntoActivo : s.puntoInactivo]}
                      />
                    ))}
                  </Cristal>
                </View>
              )}
            </View>

            {/* Hoja de contenido: sube sobre la galería. */}
            <View style={estiloHoja}>
              <View style={s.cuerpo}>
                <View style={s.encabezado}>
                  <Text accessibilityRole="header" style={[compacta ? tipografia.encabezado : tipografia.titulo, s.nombre]}>
                    {lugar.nombre}
                  </Text>

                  {lugar.categoria && (
                    <View style={s.fila}>
                      <Teselado tamano={20} color={lugar.categoria.color} />
                      <Text style={[tipografia.etiqueta, s.categoria]}>{lugar.categoria.nombre}</Text>
                    </View>
                  )}

                  {ubicacion !== '' && (
                    <View style={s.fila}>
                      <MaterialCommunityIcons
                        name="map-marker-outline"
                        size={20}
                        color={colores.textoSuave}
                      />
                      <Text style={[tipografia.etiqueta, s.ubicacion]}>{ubicacion}</Text>
                    </View>
                  )}

                  {!lugar.publicado && (
                    <View style={s.fila}>
                      <Insignia variante="borrador" texto="Borrador" />
                      <Text style={[tipografia.cuerpoChico, s.ubicacion, s.avisoBorrador]}>
                        Todavía no es visible para los visitantes.
                      </Text>
                    </View>
                  )}
                </View>

                {lugar.descripcion ? (
                  <Text style={[tipografia.cuerpo, s.descripcion]}>{lugar.descripcion}</Text>
                ) : null}

                {puede.editarContenido(perfil) && Platform.OS !== 'web' && (
                  <Tarjeta variante="plana" padding={espacio.m} style={s.herramientas}>
                    <Text style={[tipografia.etiqueta, s.herramientasTitulo]}>
                      Herramientas del equipo
                    </Text>
                    <Text style={[tipografia.cuerpoChico, s.ubicacion]}>
                      Coordenadas actuales: {lugar.latitud}, {lugar.longitud}
                    </Text>
                    <Boton
                      titulo="Usar mi ubicación para este lugar"
                      variante="texto"
                      cargando={fijandoUbicacion}
                      onPress={() => void fijarUbicacion()}
                      style={s.botonHerramienta}
                    />
                  </Tarjeta>
                )}

                {/* Dos rellenos iguales (antes y después) dejan la vista previa centrada en el espacio sobrante. */}
                <View style={s.relleno} />

                {lugar.modelo_url ? (
                  <VistaPreviaModelo
                    modeloUrl={lugar.modelo_url}
                    escala={lugar.modelo_escala}
                    nombre={lugar.nombre}
                    activa={enFoco}
                  />
                ) : null}

                <View style={s.relleno} />
              </View>
            </View>
          </ScrollView>

          {/* Acciones fijas: AR (solo si el lugar tiene modelo 3D), recorrido 3D del campus y mapa. */}
          <BarraAcciones
            onLayout={(e) => setAltoBarra(e.nativeEvent.layout.height)}
            style={[s.barra, compacta && s.barraCompacta, { left: left + margen, right: right + margen }]}
          >
            {lugar.modelo_url ? (
              <Boton variante="ar" titulo="Ver en AR" estrecho={compacta} onPress={abrirAR} style={s.botonFlexible} />
            ) : null}
            <Boton variante="secundario" titulo="Ver 3D" icono="cube-outline" estrecho={compacta} onPress={abrir3D} style={s.botonFlexible} />
            <BotonIcono
              icono="map-marker-outline"
              etiqueta="Ver en el mapa"
              variante="clay"
              onPress={abrirMapa}
            />
          </BarraAcciones>
        </>
      )}
    </Lienzo>
  );
}

// Espera con la forma del detalle: galería, nombre, categoría y descripción.
function EsqueletoLugar({ ancho, altoGaleria, estiloHoja }: {
  ancho: number;
  altoGaleria: number;
  estiloHoja: StyleProp<ViewStyle>;
}) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando lugar"
      style={s.esqueleto}
    >
      <Esqueleto ancho={ancho} alto={altoGaleria} radio={0} />
      <View style={estiloHoja}>
        <View style={s.cuerpo}>
          <View style={s.encabezado}>
            <Esqueleto ancho="70%" alto={26} />
            <Esqueleto ancho="40%" alto={20} />
            <Esqueleto ancho="55%" alto={20} />
          </View>
          <View style={s.lineasDescripcion}>
            <Esqueleto alto={16} />
            <Esqueleto alto={16} />
            <Esqueleto ancho="60%" alto={16} />
          </View>
        </View>
      </View>
    </View>
  );
}

const ALTO_GALERIA = 300;
// Sin fotos no hace falta una galería tan alta.
const ALTO_GALERIA_VACIA = 220;
// Cuánto sube la hoja de contenido sobre la galería.
const SOLAPE_HOJA = 24;
// En tabletas el contenido se centra y no se estira.
const ANCHO_MAX_CONTENIDO = 560;

const s = StyleSheet.create({
  esqueleto: { flex: 1 },

  puntosContenedor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: SOLAPE_HOJA + espacio.sm,
    alignItems: 'center',
  },
  puntos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s - 2,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.s,
  },
  punto: { height: 6, borderRadius: 3 },
  puntoActivo: { width: 18, backgroundColor: colores.textoSobreOscuro },
  puntoInactivo: { width: 6, backgroundColor: colores.textoSuaveSobreOscuro, opacity: 0.6 },

  hoja: {
    marginTop: -SOLAPE_HOJA,
    backgroundColor: colores.fondo,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    paddingTop: espacio.l,
    paddingHorizontal: MARGEN_PANTALLA,
    flexGrow: 1,
  },
  hojaCompacta: { paddingTop: espacio.m },
  cuerpo: {
    width: '100%',
    maxWidth: ANCHO_MAX_CONTENIDO,
    alignSelf: 'center',
    gap: espacio.m,
    flexGrow: 1,
  },
  relleno: { flexGrow: 1 },
  encabezado: { gap: espacio.s },
  nombre: { color: colores.texto },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  categoria: { color: colores.texto, flexShrink: 1 },
  ubicacion: { color: colores.textoSuave, flexShrink: 1 },
  avisoBorrador: { flex: 1 },
  descripcion: { color: colores.texto },
  lineasDescripcion: { gap: espacio.s },

  herramientas: {
    marginTop: espacio.s,
    gap: espacio.xs,
    backgroundColor: colores.superficieSuave,
    borderColor: colores.superficieSuave,
  },
  herramientasTitulo: { color: colores.texto },
  // El texto del botón se alinea con el del resto de la tarjeta.
  botonHerramienta: { alignSelf: 'flex-start', marginLeft: -espacio.m },

  barra: { flexWrap: 'wrap' },
  barraCompacta: { gap: espacio.s, padding: espacio.s },
  botonFlexible: { flexGrow: 1, flexBasis: 0, minWidth: 96 },
});
