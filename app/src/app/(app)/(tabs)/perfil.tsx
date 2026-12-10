// Perfil: datos del usuario, favoritos, historial de visitas, próximos eventos y cerrar sesión.
import { NOMBRE_ROL, type Lugar } from '@guia/compartido';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSesion } from '@/contexto/Sesion';
import { desactivarNotificaciones } from '@/lib/notificaciones';
import { api } from '@/lib/supabase';
import { Aparecer } from '@/ui/animaciones';
import {
  Avatar,
  Boton,
  EncabezadoSeccion,
  EsqueletoFila,
  EstadoError,
  EstadoVacio,
  FilaLista,
  Insignia,
  Lienzo,
  Tarjeta,
} from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import { colores, espacio, tipografia } from '@/ui/tokens';

type Visita = Awaited<ReturnType<typeof api.visitas.historial>>[number];
type Evento = Awaited<ReturnType<typeof api.eventos.proximos>>[number];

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
  // La barra de pestañas flota sobre la pantalla: se deja espacio al final para que no tape nada.
  const { rellenoContenido } = useEspacioBarra();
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
  const cargando = favoritos === null && historial === null && eventos === null && !error;

  return (
    <Lienzo>
      <ScrollView
        style={s.pantalla}
        contentContainerStyle={[s.contenido, { paddingBottom: rellenoContenido }]}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => void refrescar()}
            tintColor={colores.primario}
            colors={[colores.primario]}
            progressBackgroundColor={colores.superficie}
          />
        }
      >
        <Aparecer indice={0}>
          <Tarjeta variante="clay" padding={espacio.m} style={s.tarjetaPerfil}>
            <Avatar uri={perfil?.avatar_url} inicial={nombre} tamano={64} />
            <View style={s.tarjetaTexto}>
              <Text style={[tipografia.encabezado, s.nombre]} numberOfLines={1}>
                {nombre}
              </Text>
              {perfil && (
                <View style={s.filaRol}>
                  <Insignia variante="rol" texto={NOMBRE_ROL[perfil.rol]} />
                  <Text style={[tipografia.cuerpoChico, s.usuario]} numberOfLines={1}>
                    @{perfil.nombre_usuario}
                  </Text>
                </View>
              )}
            </View>
          </Tarjeta>
        </Aparecer>

        {error && <EstadoError compacto mensaje={error} onReintentar={() => void refrescar()} />}

        <Aparecer indice={1}>
          <Seccion titulo="Mis favoritos">
            {favoritos === null ? (
              cargando ? (
                <Esqueletos />
              ) : null
            ) : favoritos.length === 0 ? (
              <EstadoVacio
                compacto
                titulo="Todavía no tienes favoritos"
                texto="Toca el corazón de un lugar para guardarlo aquí."
              />
            ) : (
              favoritos.map((lugar, i) => (
                <FilaLista
                  key={lugar.id}
                  foto={lugar.foto_portada_url ?? null}
                  icono="image-outline"
                  titulo={lugar.nombre}
                  detalle={[lugar.edificio, lugar.piso].filter(Boolean).join(' · ')}
                  onPress={() => abrirLugar(lugar.id)}
                  divisor={i < favoritos.length - 1}
                />
              ))
            )}
          </Seccion>
        </Aparecer>

        <Aparecer indice={2}>
          <Seccion titulo="Historial de visitas">
            {historial === null ? (
              cargando ? (
                <Esqueletos />
              ) : null
            ) : historial.length === 0 ? (
              <EstadoVacio compacto titulo="Aún no has visitado ningún lugar." />
            ) : (
              historial.map((visita, i) => {
                const origen = ORIGEN_TEXTO[visita.origen] ?? visita.origen;
                const detalle = `${origen} · ${formatearFechaHora(visita.creado_en)}`;
                const divisor = i < historial.length - 1;
                return visita.lugar ? (
                  <FilaLista
                    key={String(visita.id)}
                    foto={visita.lugar.foto_portada_url ?? null}
                    icono="image-outline"
                    titulo={visita.lugar.nombre}
                    detalle={detalle}
                    onPress={() => abrirLugar(visita.lugar!.id)}
                    divisor={divisor}
                  />
                ) : (
                  <FilaLista
                    key={String(visita.id)}
                    foto={null}
                    icono="image-off-outline"
                    titulo="Lugar eliminado"
                    detalle={detalle}
                    divisor={divisor}
                  />
                );
              })
            )}
          </Seccion>
        </Aparecer>

        <Aparecer indice={3}>
          <Seccion titulo="Próximos eventos">
            {eventos === null ? (
              cargando ? (
                <Esqueletos />
              ) : null
            ) : eventos.length === 0 ? (
              <EstadoVacio compacto titulo="No hay eventos próximos." />
            ) : (
              eventos.map((evento, i) => (
                <FilaLista
                  key={evento.id}
                  icono="calendar-clock"
                  tintaIcono="secundario"
                  titulo={evento.titulo}
                  detalle={[formatearFechaHora(evento.inicio), evento.lugar?.nombre]
                    .filter(Boolean)
                    .join('\n')}
                  accessibilityHint="Ver detalles del evento"
                  onPress={() => abrirEvento(evento.id)}
                  divisor={i < eventos.length - 1}
                />
              ))
            )}
          </Seccion>
        </Aparecer>

        <Aparecer indice={4}>
          <Boton
            titulo="Cerrar sesión"
            icono="logout"
            variante="secundario"
            anchoCompleto
            onPress={() => void salir()}
            cargando={saliendo}
          />
        </Aparecer>
      </ScrollView>
    </Lienzo>
  );
}

// Un encabezado y una tarjeta plana que agrupa las filas de la sección (no una tarjeta por fila).
function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={s.seccion}>
      <EncabezadoSeccion titulo={titulo} />
      {children ? (
        <Tarjeta variante="plana" style={s.grupo}>
          {children}
        </Tarjeta>
      ) : null}
    </View>
  );
}

// Filas de espera mientras llegan las tres listas.
function Esqueletos() {
  return (
    <>
      <EsqueletoFila />
      <EsqueletoFila />
    </>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: espacio.m, gap: espacio.l },
  tarjetaPerfil: { flexDirection: 'row', alignItems: 'center', gap: espacio.m },
  tarjetaTexto: { flex: 1, gap: espacio.xs },
  nombre: { color: colores.texto },
  filaRol: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: espacio.s },
  usuario: { flexShrink: 1, color: colores.textoSuave },
  seccion: { gap: espacio.xs },
  // Sin sombra: el recorte hace que la onda de Android respete las esquinas redondeadas.
  grupo: { overflow: 'hidden' },
});
