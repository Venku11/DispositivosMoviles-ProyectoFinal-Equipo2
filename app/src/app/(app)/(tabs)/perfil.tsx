// Perfil: datos del usuario, favoritos, historial de visitas, próximos eventos y cerrar sesión.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NOMBRE_ROL, type Lugar } from '@guia/compartido';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useApariencia } from '@/contexto/Apariencia';
import { useSesion } from '@/contexto/Sesion';
import { desactivarNotificaciones } from '@/lib/notificaciones';
import { api } from '@/lib/supabase';
import { Aparecer } from '@/ui/animaciones';
import {
  Avatar,
  Boton,
  BotonIcono,
  CampoTexto,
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
import { ALTURA_TACTIL, colores, espacio, tipografia } from '@/ui/tokens';

type Visita = Awaited<ReturnType<typeof api.visitas.historial>>[number];
type Evento = Awaited<ReturnType<typeof api.eventos.proximos>>[number];

// Mismo formato que exige la base de datos para nombre_usuario.
const USUARIO_VALIDO = /^[a-z0-9_.]{3,30}$/;

// El icono de perfil se guarda en perfiles.avatar_url con el formato "icono:<nombre>:<color>".
// Si avatar_url es una URL normal, se muestra como foto; si está vacío, la inicial del nombre.
const ICONOS = [
  'account',
  'school',
  'rocket-launch',
  'star',
  'compass',
  'book-open-variant',
  'lightbulb',
  'flask',
] as const;
type IconoAvatar = (typeof ICONOS)[number];

const COLORES_AVATAR = ['#742143', '#1E6FA8', '#1E7A46', '#B35C00', '#6A3FA0', '#37474F'] as const;

function leerAvatarIcono(url: string | null | undefined): { icono: IconoAvatar; color: string } | null {
  if (!url || !url.startsWith('icono:')) return null;
  const [, icono, color] = url.split(':');
  if (!(ICONOS as readonly string[]).includes(icono)) return null;
  if (!(COLORES_AVATAR as readonly string[]).includes(color)) return null;
  return { icono: icono as IconoAvatar, color };
}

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
  const { perfil, recargarPerfil } = useSesion();
  const [editando, setEditando] = useState(false);
  const [usuarioNuevo, setUsuarioNuevo] = useState('');
  const [guardandoUsuario, setGuardandoUsuario] = useState(false);
  const [errorUsuario, setErrorUsuario] = useState<string | null>(null);
  const [iconoElegido, setIconoElegido] = useState<IconoAvatar | null>(null);
  const [colorElegido, setColorElegido] = useState<string>(COLORES_AVATAR[0]);
  const [avatarTocado, setAvatarTocado] = useState(false);
  const { barraTransparente, cambiarBarraTransparente } = useApariencia();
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

  function empezarEdicion() {
    const actual = leerAvatarIcono(perfil?.avatar_url);
    setUsuarioNuevo(perfil?.nombre_usuario ?? '');
    setIconoElegido(actual?.icono ?? null);
    setColorElegido(actual?.color ?? COLORES_AVATAR[0]);
    setAvatarTocado(false);
    setErrorUsuario(null);
    setEditando(true);
  }

  function cancelarEdicion() {
    setEditando(false);
    setErrorUsuario(null);
  }

  async function guardarUsuario() {
    const nuevo = usuarioNuevo.trim().toLowerCase();
    const cambios: { nombre_usuario?: string; avatar_url?: string | null } = {};
    if (nuevo !== perfil?.nombre_usuario) {
      if (!USUARIO_VALIDO.test(nuevo)) {
        setErrorUsuario(
          'El nombre de usuario debe tener de 3 a 30 caracteres: letras minúsculas, números, punto o guion bajo.',
        );
        return;
      }
      cambios.nombre_usuario = nuevo;
    }
    // Solo se toca avatar_url si la persona eligió algo: así no se borra una foto existente sin querer.
    if (avatarTocado) {
      cambios.avatar_url = iconoElegido ? `icono:${iconoElegido}:${colorElegido}` : null;
    }
    if (Object.keys(cambios).length === 0) {
      cancelarEdicion();
      return;
    }
    setGuardandoUsuario(true);
    setErrorUsuario(null);
    try {
      await api.auth.actualizarPerfil(cambios);
      await recargarPerfil();
      setEditando(false);
    } catch (e) {
      const codigo = (e as { codigo?: string }).codigo;
      setErrorUsuario(
        codigo === '23505'
          ? 'Ese nombre de usuario ya está en uso. Prueba con otro.'
          : e instanceof Error
            ? e.message
            : 'No se pudo guardar el cambio.',
      );
    } finally {
      setGuardandoUsuario(false);
    }
  }

  function abrirLugar(id: string) {
    router.push({ pathname: '/lugar/[id]', params: { id, origen: 'catalogo' } });
  }

  function abrirEvento(id: string) {
    router.push({ pathname: '/evento/[id]', params: { id } });
  }

  const nombre = perfil?.nombre_completo || perfil?.nombre_usuario || '…';
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
  const avatarIcono = leerAvatarIcono(perfil?.avatar_url);
  // Un avatar "icono:…" no es una foto: no se le pasa al Avatar como imagen.
  const avatarFoto = perfil?.avatar_url?.startsWith('icono:') ? null : perfil?.avatar_url;
  const cargando = favoritos === null && historial === null && eventos === null && !error;

  return (
    <Lienzo>
      <ScrollView
        style={s.pantalla}
        contentContainerStyle={[s.contenido, { paddingBottom: rellenoContenido }]}
        keyboardShouldPersistTaps="handled"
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
            <Avatar
              uri={avatarFoto}
              inicial={nombre}
              icono={avatarIcono?.icono}
              colorFondo={avatarIcono?.color}
              tamano={64}
            />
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
            {perfil && !editando && (
              <BotonIcono icono="pencil" etiqueta="Editar perfil" onPress={empezarEdicion} />
            )}
          </Tarjeta>
        </Aparecer>

        {editando && (
          <Tarjeta variante="clay" padding={espacio.m} style={s.editor}>
            <CampoTexto
              etiqueta="Nombre de usuario"
              value={usuarioNuevo}
              onChangeText={(texto) => setUsuarioNuevo(texto.toLowerCase())}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
              returnKeyType="done"
              onSubmitEditing={() => void guardarUsuario()}
              ayuda="De 3 a 30 caracteres: minúsculas, números, punto o guion bajo."
              error={errorUsuario}
            />

            <Text style={[tipografia.etiqueta, s.etiquetaEditor]}>Icono de perfil</Text>
            <View style={s.opciones}>
              <Pressable
                style={[s.opcion, iconoElegido === null && s.opcionActiva]}
                onPress={() => {
                  setIconoElegido(null);
                  setAvatarTocado(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Usar la inicial de mi nombre"
                accessibilityState={{ selected: iconoElegido === null }}
              >
                <Text style={[tipografia.subtitulo, s.opcionInicial]}>{inicial}</Text>
              </Pressable>
              {ICONOS.map((icono) => (
                <Pressable
                  key={icono}
                  style={[s.opcion, iconoElegido === icono && s.opcionActiva]}
                  onPress={() => {
                    setIconoElegido(icono);
                    setAvatarTocado(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Icono ${icono}`}
                  accessibilityState={{ selected: iconoElegido === icono }}
                >
                  <MaterialCommunityIcons name={icono} size={26} color={colorElegido} />
                </Pressable>
              ))}
            </View>

            {iconoElegido !== null && (
              <>
                <Text style={[tipografia.etiqueta, s.etiquetaEditor]}>Color</Text>
                <View style={s.opciones}>
                  {COLORES_AVATAR.map((color) => (
                    <Pressable
                      key={color}
                      style={[s.bolaColor, { backgroundColor: color }, colorElegido === color && s.bolaActiva]}
                      onPress={() => {
                        setColorElegido(color);
                        setAvatarTocado(true);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Color ${color}`}
                      accessibilityState={{ selected: colorElegido === color }}
                    />
                  ))}
                </View>
              </>
            )}

            <Boton
              titulo="Guardar"
              anchoCompleto
              onPress={() => void guardarUsuario()}
              cargando={guardandoUsuario}
            />
            <Boton titulo="Cancelar" variante="texto" anchoCompleto onPress={cancelarEdicion} />
          </Tarjeta>
        )}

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
          <Seccion titulo="Apariencia">
            <View style={s.filaAjuste}>
              <View style={s.textoAjuste}>
                <Text style={[tipografia.etiqueta, s.tituloAjuste]}>Barra de cristal líquido</Text>
                <Text style={[tipografia.cuerpoChico, s.detalleAjuste]}>
                  La barra de abajo se vuelve translúcida, con brillo de vidrio.
                </Text>
              </View>
              <Switch
                value={barraTransparente}
                onValueChange={cambiarBarraTransparente}
                trackColor={{ false: colores.textoSuave, true: colores.primario }}
                thumbColor="#FFFFFF"
                accessibilityLabel="Barra de cristal líquido"
              />
            </View>
          </Seccion>
        </Aparecer>

        <Aparecer indice={5}>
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
  editor: { gap: espacio.s },
  etiquetaEditor: { color: colores.texto, marginTop: espacio.xs },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  opcion: {
    width: ALTURA_TACTIL,
    height: ALTURA_TACTIL,
    borderRadius: ALTURA_TACTIL / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficieSuave,
    borderWidth: 2,
    borderColor: colores.transparente,
  },
  opcionActiva: { borderColor: colores.primario },
  opcionInicial: { color: colores.textoSuave },
  // Bola de 36 dp centrada en una zona táctil de 48 dp (el margen completa la zona).
  bolaColor: {
    width: 36,
    height: 36,
    margin: (ALTURA_TACTIL - 36) / 2,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: colores.transparente,
  },
  bolaActiva: { borderColor: colores.texto },
  filaAjuste: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    minHeight: 64,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
  },
  textoAjuste: { flex: 1, gap: 2 },
  tituloAjuste: { color: colores.texto },
  detalleAjuste: { color: colores.textoSuave },
  seccion: { gap: espacio.xs },
  // Sin sombra: el recorte hace que la onda de Android respete las esquinas redondeadas.
  grupo: { overflow: 'hidden' },
});