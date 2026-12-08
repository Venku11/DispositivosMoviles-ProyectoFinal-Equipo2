// Perfil: datos del usuario, favoritos, historial de visitas, próximos eventos y cerrar sesión.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NOMBRE_ROL, type Lugar } from '@guia/compartido';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { useSesion } from '@/contexto/Sesion';
import { desactivarNotificaciones } from '@/lib/notificaciones';
import { api } from '@/lib/supabase';

type Visita = Awaited<ReturnType<typeof api.visitas.historial>>[number];
type Evento = Awaited<ReturnType<typeof api.eventos.proximos>>[number];

// La barra de pestañas flota sobre la pantalla: se deja espacio al final para que no tape nada.
const ESPACIO_BARRA = 110;

const ORIGEN_TEXTO: Record<string, string> = {
  catalogo: 'Catálogo',
  qr: 'Código QR',
  mapa: 'Mapa',
  ar: 'Realidad aumentada',
};

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Perfil() {
  const router = useRouter();
  const { perfil } = useSesion();
  const [favoritos, setFavoritos] = useState<Lugar[] | null>(null);
  const [historial, setHistorial] = useState<Visita[] | null>(null);
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  // Las tres listas se piden a la vez; si una falla, las otras se muestran igual.
  const cargar = useCallback(async () => {
    const [f, h, e] = await Promise.allSettled([
      api.favoritos.listar(),
      api.visitas.historial(20),
      api.eventos.proximos({ limite: 10 }),
    ]);
    if (f.status === 'fulfilled') setFavoritos(f.value);
    if (h.status === 'fulfilled') setHistorial(h.value);
    if (e.status === 'fulfilled') setEventos(e.value);

    let mensaje: string | null = null;
    for (const r of [f, h, e]) {
      if (r.status === 'rejected') {
        mensaje =
          r.reason instanceof Error ? r.reason.message : 'No se pudo cargar parte de tu perfil.';
        break;
      }
    }
    setError(mensaje);
  }, []);

  // Se recarga cada vez que la pestaña vuelve a verse (por ejemplo, tras marcar un favorito).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function refrescar() {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  }

  async function salir() {
    setSaliendo(true);
    await desactivarNotificaciones();
    await api.auth.cerrarSesion().catch(() => {});
    setSaliendo(false);
  }

  function abrirLugar(id: string) {
    router.push({ pathname: '/lugar/[id]', params: { id, origen: 'catalogo' } });
  }

  function abrirEvento(id: string) {
    router.push({ pathname: '/evento/[id]', params: { id } });
  }

  const nombre = perfil?.nombre_completo || perfil?.nombre_usuario || '…';
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
  const cargando = favoritos === null && historial === null && eventos === null && !error;

  return (
    <ScrollView
      style={s.pantalla}
      contentContainerStyle={s.contenido}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={() => void refrescar()}
          tintColor={colores.primario}
          colors={[colores.primario]}
        />
      }
    >
      <View style={s.tarjeta}>
        {perfil?.avatar_url ? (
          <Image source={{ uri: perfil.avatar_url }} style={s.avatar} />
        ) : (
          <View style={[s.avatar, s.avatarInicial]}>
            <Text style={s.avatarTexto}>{inicial}</Text>
          </View>
        )}
        <View style={s.tarjetaTexto}>
          <Text style={s.nombre} numberOfLines={1}>
            {nombre}
          </Text>
          {perfil && (
            <Text style={s.rol}>
              {NOMBRE_ROL[perfil.rol]} · @{perfil.nombre_usuario}
            </Text>
          )}
        </View>
      </View>

      {error && <MensajeError mensaje={error} />}
      {cargando && <ActivityIndicator color={colores.primario} style={s.cargando} />}

      <Seccion titulo="Mis favoritos">
        {favoritos === null ? null : favoritos.length === 0 ? (
          <Text style={s.vacio}>
            Todavía no tienes favoritos. Toca el corazón de un lugar para guardarlo aquí.
          </Text>
        ) : (
          favoritos.map((lugar) => (
            <FilaLugar
              key={lugar.id}
              foto={lugar.foto_portada_url}
              titulo={lugar.nombre}
              detalle={[lugar.edificio, lugar.piso].filter(Boolean).join(' · ')}
              onPress={() => abrirLugar(lugar.id)}
            />
          ))
        )}
      </Seccion>

      <Seccion titulo="Historial de visitas">
        {historial === null ? null : historial.length === 0 ? (
          <Text style={s.vacio}>Aún no has visitado ningún lugar.</Text>
        ) : (
          historial.map((visita) => {
            const origen = ORIGEN_TEXTO[visita.origen] ?? visita.origen;
            const detalle = `${origen} · ${formatearFechaHora(visita.creado_en)}`;
            return visita.lugar ? (
              <FilaLugar
                key={String(visita.id)}
                foto={visita.lugar.foto_portada_url}
                titulo={visita.lugar.nombre}
                detalle={detalle}
                onPress={() => abrirLugar(visita.lugar!.id)}
              />
            ) : (
              <View key={String(visita.id)} style={s.fila}>
                <View style={[s.miniatura, s.sinFoto]} />
                <View style={s.filaTexto}>
                  <Text style={s.filaTitulo}>Lugar eliminado</Text>
                  <Text style={s.filaDetalle}>{detalle}</Text>
                </View>
              </View>
            );
          })
        )}
      </Seccion>

      <Seccion titulo="Próximos eventos">
        {eventos === null ? null : eventos.length === 0 ? (
          <Text style={s.vacio}>No hay eventos próximos.</Text>
        ) : (
          eventos.map((evento) => (
            <Pressable
              key={evento.id}
              style={({ pressed }) => [s.evento, pressed && s.eventoPresionado]}
              onPress={() => abrirEvento(evento.id)}
              accessibilityRole="button"
              accessibilityLabel={`Ver detalles del evento ${evento.titulo}`}
            >
              <MaterialCommunityIcons
                name="calendar-clock"
                size={24}
                color={colores.primario}
              />
              <View style={s.filaTexto}>
                <Text style={s.filaTitulo}>{evento.titulo}</Text>
                <Text style={s.filaDetalle}>{formatearFechaHora(evento.inicio)}</Text>
                {evento.lugar && <Text style={s.filaDetalle}>{evento.lugar.nombre}</Text>}
              </View>
            </Pressable>
          ))
        )}
      </Seccion>

      <Boton titulo="Cerrar sesión" variante="texto" onPress={() => void salir()} cargando={saliendo} />
    </ScrollView>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={s.seccion}>
      <Text style={s.seccionTitulo}>{titulo}</Text>
      {children}
    </View>
  );
}

function FilaLugar({
  foto,
  titulo,
  detalle,
  onPress,
}: {
  foto: string | null | undefined;
  titulo: string;
  detalle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={s.fila}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${titulo}`}
    >
      {foto ? (
        <Image source={{ uri: foto }} style={s.miniatura} resizeMode="cover" />
      ) : (
        <View style={[s.miniatura, s.sinFoto]}>
          <MaterialCommunityIcons name="image-outline" size={22} color={colores.textoSuave} />
        </View>
      )}
      <View style={s.filaTexto}>
        <Text style={s.filaTitulo} numberOfLines={1}>
          {titulo}
        </Text>
        {!!detalle && (
          <Text style={s.filaDetalle} numberOfLines={1}>
            {detalle}
          </Text>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colores.textoSuave} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.m, gap: espacio.m, paddingBottom: ESPACIO_BARRA },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
  },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarInicial: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
  },
  avatarTexto: { color: colores.primarioTexto, fontSize: 26, fontWeight: '700' },
  tarjetaTexto: { flex: 1, gap: espacio.xs },
  nombre: { fontSize: 20, fontWeight: '700', color: colores.texto },
  rol: { color: colores.textoSuave },
  cargando: { marginTop: espacio.m },
  seccion: { gap: espacio.s },
  seccionTitulo: { fontSize: 16, fontWeight: '700', color: colores.texto },
  vacio: { color: colores.textoSuave },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.s + 2,
  },
  miniatura: { width: 52, height: 52, borderRadius: radio - 4 },
  sinFoto: { alignItems: 'center', justifyContent: 'center', backgroundColor: colores.borde },
  filaTexto: { flex: 1, gap: 2 },
  filaTitulo: { fontSize: 15, fontWeight: '600', color: colores.texto },
  filaDetalle: { color: colores.textoSuave, fontSize: 13 },
  evento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
  },
  eventoPresionado: { opacity: 0.75 },
});
