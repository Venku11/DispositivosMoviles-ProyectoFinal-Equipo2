// Detalle de un evento abierto desde la lista de próximos eventos del perfil.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { EventoConLugar } from '@guia/compartido';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import {
  BotonIcono,
  Esqueleto,
  EstadoError,
  EstadoVacio,
  ImagenConFondo,
  Insignia,
  Lienzo,
  type NombreIcono,
} from '@/ui/componentes';
import { useEspacioDock } from '@/ui/hooks';
import {
  colores,
  espacio,
  MARGEN_PANTALLA,
  numerosTabulares,
  radios,
  tipografia,
} from '@/ui/tokens';
import { api } from '@/lib/supabase';

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return 'Fecha no disponible';
  return fecha.toLocaleString('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DetalleEvento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const espacioDock = useEspacioDock();
  const [evento, setEvento] = useState<EventoConLugar | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setError(null);
    setEvento(undefined);
    try {
      setEvento(await api.eventos.obtener(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el evento.');
      setEvento(null);
    }
  }, [id]);

  useEffect(() => {
    let activo = true;
    async function obtenerEvento() {
      try {
        const datos = await api.eventos.obtener(id);
        if (activo) setEvento(datos);
      } catch (e) {
        if (!activo) return;
        setError(e instanceof Error ? e.message : 'No se pudo cargar el evento.');
        setEvento(null);
      }
    }
    void obtenerEvento();
    return () => {
      activo = false;
    };
  }, [id]);

  // Con imagen, la cabecera es transparente sobre ella (regresar de cristal); sin imagen
  // es plana. En los dos casos el título va en el cuerpo, no en la cabecera.
  const hayImagen = Boolean(evento?.imagen_url);

  return (
    <Lienzo>
      <Stack.Screen
        options={{
          title: evento?.titulo ?? 'Evento',
          headerTitle: '',
          headerTransparent: hayImagen,
          headerShadowVisible: false,
          headerLeft: hayImagen
            ? ({ canGoBack }) =>
                canGoBack ? (
                  <BotonIcono
                    icono="arrow-left"
                    etiqueta="Regresar"
                    variante="cristalClaro"
                    onPress={() => router.back()}
                  />
                ) : null
            : undefined,
        }}
      />

      {evento === undefined ? (
        <EsqueletoEvento />
      ) : evento === null ? (
        error ? (
          <EstadoError mensaje={error} onReintentar={() => void cargar()} />
        ) : (
          <EstadoVacio titulo="Este evento ya no está disponible." />
        )
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: espacioDock + espacio.m }}>
          {evento.imagen_url ? (
            <ImagenConFondo
              uri={evento.imagen_url}
              accessibilityLabel={`Imagen de ${evento.titulo}`}
              style={{ width, height: ALTO_IMAGEN }}
            />
          ) : null}

          <View style={[s.hoja, hayImagen && s.hojaSobreImagen]}>
            <View style={s.cuerpo}>
              <View style={s.encabezado}>
                {!evento.publicado ? <Insignia variante="borrador" texto="Borrador" /> : null}
                <Text accessibilityRole="header" style={[tipografia.titulo, s.titulo]}>
                  {evento.titulo}
                </Text>
              </View>

              <View style={s.datos}>
                <Dato icono="calendar-start" etiqueta="Inicio" valor={formatearFechaHora(evento.inicio)} />
                {evento.fin ? (
                  <Dato icono="calendar-end" etiqueta="Fin" valor={formatearFechaHora(evento.fin)} />
                ) : null}
                {evento.lugar ? (
                  <Dato icono="map-marker" etiqueta="Lugar" valor={evento.lugar.nombre} />
                ) : null}
              </View>

              <View style={s.descripcionBloque}>
                <Text accessibilityRole="header" style={[tipografia.subtitulo, s.subtitulo]}>
                  Descripción
                </Text>
                <Text style={[tipografia.cuerpo, s.descripcion]}>
                  {evento.descripcion || 'No hay una descripción disponible.'}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </Lienzo>
  );
}

// Fila de dato: mosaico de ícono guinda suave, rótulo en mayúscula inicial y valor.
function Dato({ icono, etiqueta, valor }: { icono: NombreIcono; etiqueta: string; valor: string }) {
  return (
    <View accessible accessibilityLabel={`${etiqueta}: ${valor}`} style={s.dato}>
      <View style={s.mosaico}>
        <MaterialCommunityIcons name={icono} size={22} color={colores.secundario} />
      </View>
      <View style={s.datoTextos}>
        <Text style={[tipografia.etiqueta, s.etiqueta]}>{etiqueta}</Text>
        <Text style={[tipografia.cuerpo, numerosTabulares, s.valor]}>{valor}</Text>
      </View>
    </View>
  );
}

// Espera con la forma del detalle: título, tres datos y descripción.
function EsqueletoEvento() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando evento"
      style={s.hoja}
    >
      <View style={s.cuerpo}>
        <Esqueleto ancho="75%" alto={26} />
        <View style={s.datos}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={s.dato}>
              <Esqueleto ancho={ALTO_MOSAICO} alto={ALTO_MOSAICO} radio={radios.m} />
              <View style={s.datoTextos}>
                <Esqueleto ancho="25%" alto={14} />
                <Esqueleto ancho="70%" alto={16} />
              </View>
            </View>
          ))}
        </View>
        <View style={s.descripcionBloque}>
          <Esqueleto alto={16} />
          <Esqueleto ancho="60%" alto={16} />
        </View>
      </View>
    </View>
  );
}

const ALTO_IMAGEN = 260;
const SOLAPE_HOJA = 24;
const ALTO_MOSAICO = 40;
// En tabletas el contenido se centra y no se estira.
const ANCHO_MAX_CONTENIDO = 560;

const s = StyleSheet.create({
  hoja: {
    paddingTop: espacio.s,
    paddingHorizontal: MARGEN_PANTALLA,
  },
  // Con imagen, la hoja sube sobre ella igual que en el detalle de lugar.
  hojaSobreImagen: {
    marginTop: -SOLAPE_HOJA,
    backgroundColor: colores.fondo,
    borderTopLeftRadius: radios.xl,
    borderTopRightRadius: radios.xl,
    paddingTop: espacio.l,
  },
  cuerpo: {
    width: '100%',
    maxWidth: ANCHO_MAX_CONTENIDO,
    alignSelf: 'center',
    gap: espacio.l,
  },
  encabezado: { gap: espacio.s },
  titulo: { color: colores.texto },
  datos: { gap: espacio.m },
  dato: { flexDirection: 'row', alignItems: 'center', gap: espacio.sm },
  mosaico: {
    width: ALTO_MOSAICO,
    height: ALTO_MOSAICO,
    borderRadius: radios.m,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.secundarioClaro,
  },
  datoTextos: { flex: 1, gap: espacio.xxs },
  etiqueta: { color: colores.textoSuave },
  valor: { color: colores.texto },
  descripcionBloque: { gap: espacio.s },
  subtitulo: { color: colores.texto },
  descripcion: { color: colores.texto },
});
