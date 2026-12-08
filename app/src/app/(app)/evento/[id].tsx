// Detalle de un evento abierto desde la lista de próximos eventos del perfil.
import type { EventoConLugar } from '@guia/compartido';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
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

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: evento?.titulo ?? 'Evento' }} />

      {evento === undefined ? (
        <View style={s.centro}>
          <ActivityIndicator color={colores.primario} />
        </View>
      ) : evento === null ? (
        <View style={s.centro}>
          {error ? <Text style={s.error}>{error}</Text> : <Text style={s.texto}>Este evento ya no está disponible.</Text>}
          {error ? <Boton titulo="Reintentar" variante="texto" onPress={() => void cargar()} /> : null}
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.contenido}>
          {evento.imagen_url ? (
            <Image source={{ uri: evento.imagen_url }} style={s.imagen} accessibilityLabel={`Imagen de ${evento.titulo}`} />
          ) : null}

          <View style={s.cuerpo}>
            {!evento.publicado ? <Text style={s.borrador}>Borrador</Text> : null}
            <Text style={s.titulo}>{evento.titulo}</Text>

            <View style={s.dato}>
              <Text style={s.etiqueta}>Inicio</Text>
              <Text style={s.valor}>{formatearFechaHora(evento.inicio)}</Text>
            </View>
            {evento.fin ? (
              <View style={s.dato}>
                <Text style={s.etiqueta}>Fin</Text>
                <Text style={s.valor}>{formatearFechaHora(evento.fin)}</Text>
              </View>
            ) : null}
            {evento.lugar ? (
              <View style={s.dato}>
                <Text style={s.etiqueta}>Lugar</Text>
                <Text style={s.valor}>{evento.lugar.nombre}</Text>
              </View>
            ) : null}

            <Text style={s.subtitulo}>Descripción</Text>
            <Text style={s.descripcion}>{evento.descripcion || 'No hay una descripción disponible.'}</Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: espacio.l, gap: espacio.s },
  contenido: { paddingBottom: espacio.xl },
  imagen: { width: '100%', height: 240, backgroundColor: colores.borde },
  cuerpo: { padding: espacio.l, gap: espacio.m },
  borrador: { color: colores.primario, fontWeight: '700', alignSelf: 'flex-start', backgroundColor: colores.superficie, paddingHorizontal: espacio.s, paddingVertical: espacio.xs, borderRadius: radio },
  titulo: { color: colores.texto, fontSize: 26, fontWeight: '700' },
  dato: { gap: espacio.xs },
  etiqueta: { color: colores.textoSuave, fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  valor: { color: colores.texto, fontSize: 16 },
  subtitulo: { color: colores.texto, fontSize: 18, fontWeight: '700', marginTop: espacio.s },
  descripcion: { color: colores.texto, fontSize: 16, lineHeight: 24 },
  texto: { color: colores.textoSuave, textAlign: 'center' },
  error: { color: colores.error, textAlign: 'center' },
});
