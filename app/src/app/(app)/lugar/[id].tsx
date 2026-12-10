// Detalle de un lugar: galería, datos, favorito y registro de la visita.
// Lo abren el catálogo (origen 'catalogo'), el mapa ('mapa') y el escáner QR ('qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { puede, type LugarDetalle } from '@guia/compartido';
import * as Location from 'expo-location';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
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

export default function DetalleLugar() {
  const { id, origen } = useLocalSearchParams<{ id: string; origen?: string }>();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { perfil } = useSesion();
  const [fijandoUbicacion, setFijandoUbicacion] = useState(false);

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

  // Abre el visor 3D del lugar, desde donde se puede ver en el espacio real.
  function abrirAR() {
    router.push({ pathname: '/maqueta/[id]', params: { id } });
  }

  // Regresa a las pestañas y abre el mapa con este lugar seleccionado.
  // t cambia en cada toque para que el mapa reaccione aunque sea el mismo lugar.
  function abrirMapa() {
    router.dismissTo({ pathname: '/mapa', params: { lugar: id, t: String(Date.now()) } });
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
                  setLugar((actual) => (actual ? { ...actual, latitud, longitud } : actual));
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
          headerLeft: ({ canGoBack }) =>
            canGoBack ? (
              <BotonIcono
                icono="arrow-left"
                etiqueta="Regresar"
                variante="cristalClaro"
                onPress={() => router.back()}
              />
            ) : null,
          headerRight: lugar
            ? () => <BotonCorazon esFavorito={esFavorito} onPress={() => void alternarFavorito()} />
            : undefined,
        }}
      />

      {error && lugar === undefined ? (
        <EstadoError mensaje={error} onReintentar={() => void cargar()} />
      ) : lugar === undefined ? (
        <EsqueletoLugar />
      ) : lugar === null ? (
        <EstadoVacio
          titulo="Este lugar ya no está disponible."
          accion={router.canGoBack() ? { titulo: 'Volver', onPress: () => router.back() } : undefined}
        />
      ) : (
        <>
          <ScrollView
            contentContainerStyle={{
              paddingBottom: espacioDock + ALTURA_BARRA_ACCIONES + espacio.m,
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
                      style={{ width, height: ALTO_GALERIA }}
                    />
                  )}
                />
              ) : (
                <ImagenConFondo
                  uri={null}
                  iconoVacio="image-outline"
                  style={{ width, height: ALTO_GALERIA_VACIA }}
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
            <View style={s.hoja}>
              <View style={s.cuerpo}>
                <View style={s.encabezado}>
                  <Text accessibilityRole="header" style={[tipografia.titulo, s.nombre]}>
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
              </View>
            </View>
          </ScrollView>

          {/* Acciones fijas: "Ver en AR" solo si el lugar tiene modelo 3D. */}
          <BarraAcciones>
            {lugar.modelo_url ? (
              <>
                <Boton variante="ar" titulo="Ver en AR" onPress={abrirAR} style={s.botonFlexible} />
                <Boton variante="secundario" titulo="Ver en el mapa" onPress={abrirMapa} />
              </>
            ) : (
              <Boton
                variante="primario"
                titulo="Ver en el mapa"
                onPress={abrirMapa}
                style={s.botonFlexible}
              />
            )}
          </BarraAcciones>
        </>
      )}
    </Lienzo>
  );
}

// Espera con la forma del detalle: galería, nombre, categoría y descripción.
function EsqueletoLugar() {
  const { width } = useWindowDimensions();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando lugar"
      style={s.esqueleto}
    >
      <Esqueleto ancho={width} alto={ALTO_GALERIA} radio={0} />
      <View style={s.hoja}>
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
  },
  cuerpo: {
    width: '100%',
    maxWidth: ANCHO_MAX_CONTENIDO,
    alignSelf: 'center',
    gap: espacio.m,
  },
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

  botonFlexible: { flex: 1 },
});
