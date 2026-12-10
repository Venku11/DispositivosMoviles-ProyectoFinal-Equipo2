// Versión web del mapa del campus. react-native-maps no funciona en el navegador,
// así que aquí se muestra un mapa de OpenStreetMap (iframe) con el lugar elegido
// y una lista para elegir lugares. En Android e iOS se usa MapaCampus.tsx.
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CENTRO_CAMPUS, type PropsMapaCampus } from '@/lib/campus';
import { useEspacioBarra } from '@/ui/hooks';
import { alturas, colores, espacio, radios, tipografia } from '@/ui/tokens';

// Alto estimado de la tarjeta del lugar elegido (arcilla alta con foto de 72 dp y botones).
const ALTO_ESTIMADO_TARJETA = 170;

// Medio ancho del recuadro que muestra el iframe, en grados (unos 250 m).
const MARGEN = 0.0025;

function urlOpenStreetMap(latitud: number, longitud: number): string {
  const bbox = [longitud - MARGEN, latitud - MARGEN, longitud + MARGEN, latitud + MARGEN].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitud},${longitud}`;
}

export function MapaCampus({ lugares, colorDe, seleccionadoId, onSeleccionar }: PropsMapaCampus) {
  const { top } = useSafeAreaInsets();
  const { anclaSobreBarra } = useEspacioBarra();
  const elegido = lugares.find((l) => l.id === seleccionadoId);
  const centro = elegido
    ? { latitud: elegido.latitud, longitud: elegido.longitud }
    : (lugares[0] ?? CENTRO_CAMPUS);

  return (
    // Debajo de los filtros (que flotan arriba) y encima de la tarjeta del lugar.
    <View style={[s.contenedor, { paddingTop: top + espacio.sm + alturas.chip + espacio.sm }]}>
      <View style={s.mapa}>
        <iframe
          title={elegido ? `Mapa: ${elegido.nombre}` : 'Mapa del campus'}
          src={urlOpenStreetMap(centro.latitud, centro.longitud)}
          style={{ border: 0, width: '100%', height: '100%' }}
        />
      </View>
      <ScrollView
        style={s.lista}
        contentContainerStyle={[
          s.listaContenido,
          { paddingBottom: anclaSobreBarra + ALTO_ESTIMADO_TARJETA },
        ]}
      >
        <Text style={[tipografia.cuerpoChico, s.nota]}>
          En el celular verás todos los lugares en un mapa interactivo. Aquí elige un lugar de la
          lista para verlo.
        </Text>
        {lugares.map((lugar) => {
          const activo = lugar.id === seleccionadoId;
          return (
            <Pressable
              key={lugar.id}
              style={[s.fila, activo && s.filaActiva]}
              onPress={() => onSeleccionar(activo ? null : lugar.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
            >
              <View style={[s.punto, { backgroundColor: colorDe(lugar) }]} />
              <Text style={[tipografia.etiqueta, s.nombre]} numberOfLines={1}>
                {lugar.nombre}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  contenedor: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'column',
  },
  mapa: { flex: 3, minHeight: 240 },
  lista: { flex: 2, backgroundColor: colores.superficie },
  listaContenido: { padding: espacio.m, gap: espacio.xs },
  nota: { color: colores.textoSuave, marginBottom: espacio.s },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    minHeight: 48,
    paddingHorizontal: espacio.s,
    borderRadius: radios.m,
  },
  filaActiva: { backgroundColor: colores.primarioClaro },
  punto: { width: 12, height: 12, borderRadius: 6 },
  nombre: { color: colores.texto, flexShrink: 1 },
});
