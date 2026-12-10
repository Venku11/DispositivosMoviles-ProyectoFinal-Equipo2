// Mapa del campus para Android e iOS (react-native-maps).
// En la web, Metro usa MapaCampus.web.tsx porque react-native-maps no funciona en el navegador.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { CENTRO_CAMPUS, type PropsMapaCampus } from '@/lib/campus';
import { colores, espacio } from './tema';

const REGION_INICIAL = {
  latitude: CENTRO_CAMPUS.latitud,
  longitude: CENTRO_CAMPUS.longitud,
  latitudeDelta: 0.004,
  longitudeDelta: 0.004,
};

// Espacio que se deja libre al encuadrar los lugares: arriba los filtros, abajo la tarjeta.
const MARGEN_ENCUADRE = { top: 90, right: 40, bottom: 220, left: 40 };

export function MapaCampus({ lugares, colorDe, seleccionadoId, onSeleccionar }: PropsMapaCampus) {
  const mapa = useRef<MapView>(null);
  const [listo, setListo] = useState(false);
  const [conUbicacion, setConUbicacion] = useState(false);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  // Vista satelital: 'hybrid' es la imagen satelital con calles y nombres.
  const [satelital, setSatelital] = useState(false);
  const yaEncuadrado = useRef(false);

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
      { edgePadding: MARGEN_ENCUADRE, animated: true },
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

      <Pressable
        style={s.botonUbicacion}
        onPress={() => void irAMiUbicacion()}
        accessibilityRole="button"
        accessibilityLabel="Ir a mi ubicación"
        disabled={buscandoUbicacion}
      >
        {buscandoUbicacion ? (
          <ActivityIndicator color={colores.primario} />
        ) : (
          <MaterialCommunityIcons name="crosshairs-gps" size={24} color={colores.primario} />
        )}
      </Pressable>

      {/* Debajo del botón de ubicación (72 + 48 de alto + 8 de separación). */}
      <Pressable
        style={[s.botonUbicacion, { top: 128 }]}
        onPress={() => setSatelital((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={satelital ? 'Ver mapa normal' : 'Ver mapa satelital'}
      >
        <MaterialCommunityIcons
          name={satelital ? 'map-outline' : 'satellite-variant'}
          size={24}
          color={colores.primario}
        />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  botonUbicacion: {
    position: 'absolute',
    right: espacio.m,
    top: 72,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
