// Mapa del campus para Android e iOS (react-native-maps).
// En la web, Metro usa MapaCampus.web.tsx porque react-native-maps no funciona en el navegador.
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CENTRO_CAMPUS, type PropsMapaCampus } from '@/lib/campus';
import { BotonIcono } from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import { alturas, colores, espacio, MARGEN_PANTALLA, radios, zIndex } from '@/ui/tokens';

const REGION_INICIAL = {
  latitude: CENTRO_CAMPUS.latitud,
  longitude: CENTRO_CAMPUS.longitud,
  latitudeDelta: 0.004,
  longitudeDelta: 0.004,
};

// Los filtros de categoría (mapa.tsx) miden lo que un chip; los botones del mapa van debajo.
const ALTO_FILA_FILTROS = alturas.chip;
// Alto estimado de la tarjeta del lugar elegido (arcilla alta con foto de 72 dp y botones).
const ALTO_ESTIMADO_TARJETA = 170;

export function MapaCampus({ lugares, colorDe, seleccionadoId, onSeleccionar }: PropsMapaCampus) {
  const mapa = useRef<MapView>(null);
  const [listo, setListo] = useState(false);
  const [conUbicacion, setConUbicacion] = useState(false);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  // Vista satelital: 'hybrid' es la imagen satelital con calles y nombres.
  const [satelital, setSatelital] = useState(false);
  const yaEncuadrado = useRef(false);

  // Espacio libre al encuadrar y posición de los botones, a partir de los insets del sistema.
  const { top } = useSafeAreaInsets();
  const { anclaSobreBarra } = useEspacioBarra();
  const topControles = top + espacio.sm + ALTO_FILA_FILTROS + espacio.sm;
  // Arriba los filtros, abajo la tarjeta del lugar elegido sobre la barra de pestañas.
  const margenEncuadre = {
    top: topControles,
    right: 40,
    bottom: anclaSobreBarra + ALTO_ESTIMADO_TARJETA,
    left: 40,
  };

  // Si el permiso de ubicación ya estaba concedido, se muestra el punto azul sin preguntar.
  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => setConUbicacion(p.granted))
      .catch(() => {});
  }, []);

  // Primera vez que hay lugares: encuadra todos (o centra el que llegó seleccionado).
  useEffect(() => {
    if (!listo || yaEncuadrado.current || lugares.length === 0) return;
    yaEncuadrado.current = true;
    const elegido = lugares.find((l) => l.id === seleccionadoId);
    if (elegido) {
      mapa.current?.animateToRegion(
        { latitude: elegido.latitud, longitude: elegido.longitud, latitudeDelta: 0.0015, longitudeDelta: 0.0015 },
        400,
      );
      return;
    }
    mapa.current?.fitToCoordinates(
      lugares.map((l) => ({ latitude: l.latitud, longitude: l.longitud })),
      { edgePadding: margenEncuadre, animated: true },
    );
  }, [listo, lugares, seleccionadoId]);

  // Al elegir un lugar (en el mapa o desde "Ver en el mapa"), la cámara lo centra.
  useEffect(() => {
    if (!listo || !yaEncuadrado.current || !seleccionadoId) return;
    const elegido = lugares.find((l) => l.id === seleccionadoId);
    if (elegido) {
      mapa.current?.animateCamera(
        { center: { latitude: elegido.latitud, longitude: elegido.longitud } },
        { duration: 400 },
      );
    }
    // Depende solo de la selección: recargar la lista en tiempo real no debe mover la cámara.
  }, [seleccionadoId, listo]);

  async function irAMiUbicacion() {
    setBuscandoUbicacion(true);
    try {
      let permiso = await Location.getForegroundPermissionsAsync();
      if (!permiso.granted) permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        Alert.alert(
          'Ubicación desactivada',
          'Para ver dónde estás dentro del campus, permite el acceso a tu ubicación.',
        );
        return;
      }
      setConUbicacion(true);
      const posicion = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      mapa.current?.animateCamera(
        { center: { latitude: posicion.coords.latitude, longitude: posicion.coords.longitude } },
        { duration: 400 },
      );
    } catch {
      Alert.alert('Ubicación', 'No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.');
    } finally {
      setBuscandoUbicacion(false);
    }
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapa}
        style={StyleSheet.absoluteFill}
        initialRegion={REGION_INICIAL}
        mapType={satelital ? 'hybrid' : 'standard'}
        onMapReady={() => setListo(true)}
        showsUserLocation={conUbicacion}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onPress={(e) => {
          // En iOS, tocar un marcador también dispara el onPress del mapa.
          if ((e.nativeEvent as { action?: string }).action === 'marker-press') return;
          onSeleccionar(null);
        }}
      >
        {lugares.map((lugar) => {
          const elegido = lugar.id === seleccionadoId;
          return (
            <Marker
              // La key cambia al seleccionar: en Android el color del pin no se actualiza solo.
              key={`${lugar.id}-${elegido ? 'sel' : 'n'}`}
              identifier={lugar.id}
              coordinate={{ latitude: lugar.latitud, longitude: lugar.longitud }}
              pinColor={elegido ? colores.primario : colorDe(lugar)}
              zIndex={elegido ? 2 : 1}
              onPress={(e) => {
                e.stopPropagation();
                onSeleccionar(lugar.id);
              }}
            />
          );
        })}
      </MapView>

      <View style={[s.controles, { top: topControles }]}>
        <View style={s.botonUbicacion}>
          <BotonIcono
            icono="crosshairs-gps"
            etiqueta="Ir a mi ubicación"
            variante="cristalClaro"
            deshabilitado={buscandoUbicacion}
            onPress={() => void irAMiUbicacion()}
          />
          {buscandoUbicacion && (
            <View style={s.buscandoUbicacion} pointerEvents="none">
              <ActivityIndicator color={colores.primario} />
            </View>
          )}
        </View>

        <BotonIcono
          icono={satelital ? 'map-outline' : 'satellite-variant'}
          etiqueta={satelital ? 'Ver mapa normal' : 'Ver mapa satelital'}
          variante="cristalClaro"
          onPress={() => setSatelital((v) => !v)}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // Botones de ubicación y satelital: columna a la derecha, justo debajo de los filtros.
  controles: {
    position: 'absolute',
    right: MARGEN_PANTALLA,
    gap: espacio.s,
    zIndex: zIndex.controles,
  },
  botonUbicacion: { width: alturas.controlCompacto, height: alturas.controlCompacto },
  // Cubre el botón mientras se busca la ubicación (reemplaza el ícono por el indicador).
  buscandoUbicacion: {
    ...StyleSheet.absoluteFill,
    borderRadius: radios.pill,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
