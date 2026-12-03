// =====================================================================
// API de la guía del campus: todo lo que la app y el panel necesitan
// de Supabase, en un solo lugar.
//
//   const supabase = crearClienteGuia(url, clave);
//   const api = crearApi(supabase);
//   const lugares = await api.lugares.listar();
//
// Todas las funciones lanzan ErrorGuia (con mensaje en español) si algo falla.
// =====================================================================
import {
  createClient,
  type SupabaseClient,
  type SupportedStorage,
  type Session,
} from '@supabase/supabase-js';

import { ErrorGuia, revisar, revisarOpcional, traducirError } from './errores';
import type {
  Categoria,
  Database,
  EstadisticaDia,
  EstadisticaLugar,
  Evento,
  EventoCambios,
  EventoConLugar,
  EventoNuevo,
  Lugar,
  LugarCambios,
  LugarDetalle,
  LugarFoto,
  LugarNuevo,
  OrigenVisita,
  Perfil,
  Plataforma,
  ResumenEstadisticas,
  Rol,
  UsuarioAdmin,
  VisitaHistorial,
} from './tipos';

export type ClienteGuia = SupabaseClient<Database>;

export type OpcionesCliente = {
  /** Dónde guardar la sesión. En la app: localStorage de expo-sqlite. En la web: se omite. */
  almacenamiento?: SupportedStorage;
  /** true en la web (para los enlaces de recuperar contraseña); false en la app. */
  detectarSesionEnUrl?: boolean;
};

export function crearClienteGuia(url: string, clavePublica: string, opciones: OpcionesCliente = {}) {
  if (!url || !clavePublica) {
    throw new ErrorGuia(
      'Faltan la URL o la clave pública de Supabase. Revisa el archivo .env (ver .env.example).',
    );
  }
  return createClient<Database>(url, clavePublica, {
    auth: {
      storage: opciones.almacenamiento,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: opciones.detectarSesionEnUrl ?? false,
    },
  });
}

/** Tipo de cambio recibido en tiempo real. */
export type CambioTiempoReal<T> = {
  tipo: 'INSERT' | 'UPDATE' | 'DELETE';
  nuevo: T | null;
  anterior: Partial<T> | null;
};

export type Bucket = 'fotos' | 'modelos' | 'avatares';
export type ContenidoArchivo = Blob | ArrayBuffer | ArrayBufferView;

const SELECT_LUGAR_DETALLE = '*, categoria:categorias(*), fotos:lugar_fotos(*)';
const SELECT_EVENTO = '*, lugar:lugares(id, nombre)';

/** Acepta el texto del QR tal cual o como enlace (guiacampus://lugar/UPIIT-XXXX). */
export function normalizarCodigoQR(texto: string): string {
  const limpio = texto.trim();
  const partes = limpio.split(/[/?#=]/).filter(Boolean);
  return (partes[partes.length - 1] ?? limpio).toUpperCase();
}

function nombreSeguro(nombre: string): string {
  const base = nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-');
  return `${Date.now()}-${base || 'archivo'}`;
}

function ordenarFotos<T extends { fotos?: LugarFoto[] | null }>(lugar: T): T {
  if (lugar.fotos) lugar.fotos.sort((a, b) => a.orden - b.orden);
  return lugar;
}

export function crearApi(sb: ClienteGuia) {
  // -------------------------------------------------------------------
  // Utilidades internas
  // -------------------------------------------------------------------
  async function idUsuario(): Promise<string> {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new ErrorGuia('Inicia sesión para continuar');
    return id;
  }

  function suscribirseATabla<T>(
    tabla: 'lugares' | 'eventos' | 'lugar_fotos' | 'categorias',
    alCambiar: (cambio: CambioTiempoReal<T>) => void,
  ): () => void {
    const canal = sb
      .channel(`${tabla}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, (payload) => {
        alCambiar({
          tipo: payload.eventType,
          nuevo: payload.eventType === 'DELETE' ? null : (payload.new as T),
          anterior: payload.eventType === 'INSERT' ? null : (payload.old as Partial<T>),
        });
      })
      .subscribe();
    return () => {
      void sb.removeChannel(canal);
    };
  }

  // -------------------------------------------------------------------
  // Autenticación y perfil
  // -------------------------------------------------------------------
  const auth = {
    async nombreUsuarioDisponible(nombreUsuario: string): Promise<boolean> {
      return revisar(
        await sb.rpc('nombre_usuario_disponible', { p_nombre_usuario: nombreUsuario }),
      );
    },

    /**
     * Crea la cuenta. El perfil se crea solo en la base de datos, con rol visitante.
     * Si en Supabase está activa la confirmación por correo, la sesión llega después
     * de confirmar y necesitaConfirmarCorreo es true.
     */
    async registrar(datos: {
      correo: string;
      contrasena: string;
      nombreUsuario: string;
      nombreCompleto?: string;
    }): Promise<{ necesitaConfirmarCorreo: boolean }> {
      const nombreUsuario = datos.nombreUsuario.trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,30}$/.test(nombreUsuario)) {
        throw new ErrorGuia(
          'El nombre de usuario debe tener de 3 a 30 caracteres: letras sin acentos, números, punto o guion bajo',
        );
      }
      if (!(await auth.nombreUsuarioDisponible(nombreUsuario))) {
        throw new ErrorGuia('Ese nombre de usuario ya está ocupado');
      }
      const { data, error } = await sb.auth.signUp({
        email: datos.correo.trim(),
        password: datos.contrasena,
        options: {
          data: { nombre_usuario: nombreUsuario, nombre_completo: datos.nombreCompleto?.trim() },
        },
      });
      if (error) throw new ErrorGuia(traducirError(error), error.code, error);
      return { necesitaConfirmarCorreo: !data.session };
    },

    async iniciarSesion(correo: string, contrasena: string): Promise<Session> {
      const { data, error } = await sb.auth.signInWithPassword({
        email: correo.trim(),
        password: contrasena,
      });
      if (error) throw new ErrorGuia(traducirError(error), error.code, error);
      return data.session;
    },

    async cerrarSesion(): Promise<void> {
      const { error } = await sb.auth.signOut();
      if (error) throw new ErrorGuia(traducirError(error), error.code, error);
    },

    /** Envía el correo para restablecer la contraseña. */
    async recuperarContrasena(correo: string, urlRegreso?: string): Promise<void> {
      const { error } = await sb.auth.resetPasswordForEmail(correo.trim(), {
        redirectTo: urlRegreso,
      });
      if (error) throw new ErrorGuia(traducirError(error), error.code, error);
    },

    async cambiarContrasena(nueva: string): Promise<void> {
      const { error } = await sb.auth.updateUser({ password: nueva });
      if (error) throw new ErrorGuia(traducirError(error), error.code, error);
    },

    async sesionActual(): Promise<Session | null> {
      const { data } = await sb.auth.getSession();
      return data.session;
    },

    async perfilActual(): Promise<Perfil | null> {
      const { data } = await sb.auth.getSession();
      const id = data.session?.user.id;
      if (!id) return null;
      return revisarOpcional(await sb.from('perfiles').select('*').eq('id', id).maybeSingle());
    },

    async actualizarPerfil(cambios: {
      nombre_completo?: string | null;
      nombre_usuario?: string;
      avatar_url?: string | null;
    }): Promise<Perfil> {
      const id = await idUsuario();
      return revisar(await sb.from('perfiles').update(cambios).eq('id', id).select().single());
    },

    /** Avisa cada vez que se inicia o cierra sesión. Devuelve la función para dejar de escuchar. */
    alCambiarSesion(alCambiar: (sesion: Session | null) => void): () => void {
      const { data } = sb.auth.onAuthStateChange((_evento, sesion) => alCambiar(sesion));
      return () => data.subscription.unsubscribe();
    },
  };

  // -------------------------------------------------------------------
  // Categorías
  // -------------------------------------------------------------------
  const categorias = {
    async listar(): Promise<Categoria[]> {
      return revisar(await sb.from('categorias').select('*').order('orden').order('nombre'));
    },
    async crear(datos: { nombre: string; icono?: string; color?: string; orden?: number }) {
      return revisar(await sb.from('categorias').insert(datos).select().single());
    },
    async actualizar(id: number, cambios: Partial<Omit<Categoria, 'id'>>) {
      return revisar(await sb.from('categorias').update(cambios).eq('id', id).select().single());
    },
    async eliminar(id: number): Promise<void> {
      revisar(await sb.from('categorias').delete().eq('id', id));
    },
  };

  // -------------------------------------------------------------------
  // Lugares
  // -------------------------------------------------------------------
  const lugares = {
    /**
     * Lista de lugares ordenada. Un visitante solo recibe los publicados;
     * guía y admin reciben también los borradores (usa estado para filtrar).
     */
    async listar(filtros: {
      categoriaId?: number;
      busqueda?: string;
      estado?: 'todos' | 'publicados' | 'borradores';
    } = {}): Promise<Lugar[]> {
      let consulta = sb.from('lugares').select('*');
      if (filtros.categoriaId) consulta = consulta.eq('categoria_id', filtros.categoriaId);
      if (filtros.estado === 'publicados') consulta = consulta.eq('publicado', true);
      if (filtros.estado === 'borradores') consulta = consulta.eq('publicado', false);
      const texto = filtros.busqueda?.trim().replace(/[%,()]/g, ' ');
      if (texto) consulta = consulta.or(`nombre.ilike.%${texto}%,descripcion.ilike.%${texto}%`);
      return revisar(await consulta.order('orden').order('nombre'));
    },

    /** Un lugar con su categoría y su galería de fotos. null si no existe o no se puede ver. */
    async obtener(id: string): Promise<LugarDetalle | null> {
      const datos = revisarOpcional(
        await sb.from('lugares').select(SELECT_LUGAR_DETALLE).eq('id', id).maybeSingle(),
      );
      return datos ? ordenarFotos(datos as unknown as LugarDetalle) : null;
    },

    /** Busca el lugar al que pertenece un código QR escaneado. */
    async porCodigoQR(textoEscaneado: string): Promise<LugarDetalle | null> {
      const codigo = normalizarCodigoQR(textoEscaneado);
      const datos = revisarOpcional(
        await sb.from('lugares').select(SELECT_LUGAR_DETALLE).eq('codigo_qr', codigo).maybeSingle(),
      );
      return datos ? ordenarFotos(datos as unknown as LugarDetalle) : null;
    },

    /** Guía o admin. Si lo crea un guía, queda como borrador aunque mande publicado: true. */
    async crear(datos: LugarNuevo): Promise<Lugar> {
      return revisar(await sb.from('lugares').insert(datos).select().single());
    },

    async actualizar(id: string, cambios: LugarCambios): Promise<Lugar> {
      return revisar(await sb.from('lugares').update(cambios).eq('id', id).select().single());
    },

    /** Solo admin. */
    async publicar(id: string, publicado = true): Promise<Lugar> {
      return revisar(await sb.from('lugares').update({ publicado }).eq('id', id).select().single());
    },

    /** Solo admin. Borra también su galería, favoritos y visitas. */
    async eliminar(id: string): Promise<void> {
      const borrados = revisar(await sb.from('lugares').delete().eq('id', id).select('id'));
      if (!borrados || borrados.length === 0) {
        throw new ErrorGuia('No se borró: no existe o no tienes permiso');
      }
    },

    async agregarFoto(lugarId: string, url: string, descripcion?: string, orden = 0) {
      return revisar(
        await sb.from('lugar_fotos').insert({ lugar_id: lugarId, url, descripcion, orden }).select().single(),
      );
    },

    async eliminarFoto(fotoId: string): Promise<void> {
      revisar(await sb.from('lugar_fotos').delete().eq('id', fotoId));
    },

    /** Escucha altas, cambios y bajas de lugares en tiempo real. Devuelve la función para dejar de escuchar. */
    suscribirse(alCambiar: (cambio: CambioTiempoReal<Lugar>) => void) {
      return suscribirseATabla<Lugar>('lugares', alCambiar);
    },
  };

  // -------------------------------------------------------------------
  // Archivos (Storage)
  // -------------------------------------------------------------------
  const archivos = {
    urlPublica(bucket: Bucket, ruta: string): string {
      return sb.storage.from(bucket).getPublicUrl(ruta).data.publicUrl;
    },

    /** Sube (o reemplaza) un archivo y devuelve su URL pública. */
    async subir(bucket: Bucket, ruta: string, contenido: ContenidoArchivo, tipo: string): Promise<string> {
      const { error } = await sb.storage.from(bucket).upload(ruta, contenido, {
        contentType: tipo,
        upsert: true,
      });
      if (error) throw new ErrorGuia(traducirError(error), undefined, error);
      return archivos.urlPublica(bucket, ruta);
    },

    /** Borra un archivo a partir de su URL pública. */
    async eliminarPorUrl(url: string): Promise<void> {
      const coincidencia = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
      if (!coincidencia) return;
      const [, bucket, ruta] = coincidencia;
      const { error } = await sb.storage.from(bucket).remove([decodeURIComponent(ruta)]);
      if (error) throw new ErrorGuia(traducirError(error), undefined, error);
    },

    /** Guía o admin. Devuelve la URL para guardarla en foto_portada_url o en lugar_fotos. */
    subirFotoLugar(lugarId: string, contenido: ContenidoArchivo, nombre = 'foto.jpg', tipo = 'image/jpeg') {
      return archivos.subir('fotos', `lugares/${lugarId}/${nombreSeguro(nombre)}`, contenido, tipo);
    },

    subirFotoEvento(eventoId: string, contenido: ContenidoArchivo, nombre = 'foto.jpg', tipo = 'image/jpeg') {
      return archivos.subir('fotos', `eventos/${eventoId}/${nombreSeguro(nombre)}`, contenido, tipo);
    },

    /** Guía o admin. Modelo .glb; devuelve la URL para guardarla en modelo_url. */
    subirModelo(lugarId: string, contenido: ContenidoArchivo, nombre = 'modelo.glb') {
      return archivos.subir('modelos', `lugares/${lugarId}/${nombreSeguro(nombre)}`, contenido, 'model/gltf-binary');
    },

    /** Sube la foto de perfil del usuario actual y la guarda en su perfil. */
    async subirAvatar(contenido: ContenidoArchivo, tipo = 'image/jpeg'): Promise<Perfil> {
      const id = await idUsuario();
      const extension = tipo.split('/')[1] ?? 'jpg';
      const url = await archivos.subir('avatares', `${id}/${nombreSeguro('avatar.' + extension)}`, contenido, tipo);
      return auth.actualizarPerfil({ avatar_url: url });
    },
  };

  // -------------------------------------------------------------------
  // Favoritos
  // -------------------------------------------------------------------
  const favoritos = {
    /** Lugares favoritos del usuario actual, del más reciente al más antiguo. */
    async listar(): Promise<Lugar[]> {
      const filas = revisar(
        await sb
          .from('favoritos')
          .select('creado_en, lugar:lugares(*)')
          .order('creado_en', { ascending: false }),
      );
      return (filas ?? [])
        .map((f) => (f as unknown as { lugar: Lugar | null }).lugar)
        .filter((l): l is Lugar => l !== null);
    },

    /** Solo los ids, para pintar el corazón en listas. */
    async ids(): Promise<Set<string>> {
      const filas = revisar(await sb.from('favoritos').select('lugar_id'));
      return new Set((filas ?? []).map((f) => f.lugar_id));
    },

    async agregar(lugarId: string): Promise<void> {
      const { error } = await sb.from('favoritos').insert({ lugar_id: lugarId });
      if (error && error.code !== '23505') revisar({ data: null, error });
    },

    async quitar(lugarId: string): Promise<void> {
      const id = await idUsuario();
      revisar(await sb.from('favoritos').delete().eq('usuario_id', id).eq('lugar_id', lugarId));
    },

    /** Agrega o quita según el estado actual. Devuelve el nuevo estado. */
    async alternar(lugarId: string, esFavoritoAhora: boolean): Promise<boolean> {
      if (esFavoritoAhora) {
        await favoritos.quitar(lugarId);
        return false;
      }
      await favoritos.agregar(lugarId);
      return true;
    },
  };

  // -------------------------------------------------------------------
  // Visitas e historial
  // -------------------------------------------------------------------
  const visitas = {
    /**
     * Registra que el usuario visitó un lugar. Llamar al abrir el detalle,
     * al escanear el QR o al abrir la realidad aumentada.
     * Devuelve false si ya se contó una visita a ese lugar en los últimos 30 minutos.
     */
    async registrar(lugarId: string, origen: OrigenVisita = 'catalogo'): Promise<boolean> {
      return revisar(await sb.rpc('registrar_visita', { p_lugar_id: lugarId, p_origen: origen }));
    },

    /** Historial del usuario actual, de la más reciente a la más antigua. */
    async historial(limite = 50): Promise<VisitaHistorial[]> {
      const id = await idUsuario();
      const filas = revisar(
        await sb
          .from('visitas')
          .select('*, lugar:lugares(id, nombre, foto_portada_url)')
          .eq('usuario_id', id)
          .order('creado_en', { ascending: false })
          .limit(limite),
      );
      return (filas ?? []) as unknown as VisitaHistorial[];
    },
  };

  // -------------------------------------------------------------------
  // Eventos
  // -------------------------------------------------------------------
  const eventos = {
    /** Eventos que no han terminado, del más cercano al más lejano. */
    async proximos(opciones: { incluirPasados?: boolean; limite?: number } = {}): Promise<EventoConLugar[]> {
      let consulta = sb.from('eventos').select(SELECT_EVENTO);
      if (!opciones.incluirPasados) {
        const ahora = new Date().toISOString();
        consulta = consulta.or(`fin.gte.${ahora},and(fin.is.null,inicio.gte.${ahora})`);
      }
      const filas = revisar(await consulta.order('inicio').limit(opciones.limite ?? 100));
      return (filas ?? []) as unknown as EventoConLugar[];
    },

    async obtener(id: string): Promise<EventoConLugar | null> {
      const fila = revisarOpcional(await sb.from('eventos').select(SELECT_EVENTO).eq('id', id).maybeSingle());
      return (fila as unknown as EventoConLugar) ?? null;
    },

    async crear(datos: EventoNuevo): Promise<Evento> {
      return revisar(await sb.from('eventos').insert(datos).select().single());
    },

    async actualizar(id: string, cambios: EventoCambios): Promise<Evento> {
      return revisar(await sb.from('eventos').update(cambios).eq('id', id).select().single());
    },

    /** Solo admin. */
    async publicar(id: string, publicado = true): Promise<Evento> {
      return revisar(await sb.from('eventos').update({ publicado }).eq('id', id).select().single());
    },

    /** Solo admin. */
    async eliminar(id: string): Promise<void> {
      const borrados = revisar(await sb.from('eventos').delete().eq('id', id).select('id'));
      if (!borrados || borrados.length === 0) {
        throw new ErrorGuia('No se borró: no existe o no tienes permiso');
      }
    },

    /** Solo admin. Manda la notificación push del evento a todos los celulares registrados. */
    async notificar(id: string): Promise<{ enviados: number; fallidos: number; tokens_eliminados: number }> {
      const { data, error } = await sb.functions.invoke('enviar-notificacion', {
        body: { evento_id: id },
      });
      if (error) {
        let mensaje = 'No se pudo enviar la notificación';
        try {
          const cuerpo = await (error as { context?: Response }).context?.json();
          if (cuerpo?.error) mensaje = cuerpo.error;
        } catch {
          /* sin cuerpo */
        }
        throw new ErrorGuia(mensaje, undefined, error);
      }
      return data;
    },

    suscribirse(alCambiar: (cambio: CambioTiempoReal<Evento>) => void) {
      return suscribirseATabla<Evento>('eventos', alCambiar);
    },
  };

  // -------------------------------------------------------------------
  // Notificaciones: dispositivos del usuario
  // -------------------------------------------------------------------
  const dispositivos = {
    /** Guarda el token de Expo del celular para recibir notificaciones. */
    async registrar(token: string, plataforma: Plataforma): Promise<void> {
      revisar(await sb.rpc('registrar_dispositivo', { p_token: token, p_plataforma: plataforma }));
    },
    /** Llamar al cerrar sesión para dejar de recibir notificaciones en ese celular. */
    async quitar(token: string): Promise<void> {
      revisar(await sb.from('dispositivos').delete().eq('token', token));
    },
  };

  // -------------------------------------------------------------------
  // Estadísticas (solo admin)
  // -------------------------------------------------------------------
  const estadisticas = {
    async resumen(): Promise<ResumenEstadisticas> {
      return revisar(await sb.rpc('estadisticas_resumen')) as unknown as ResumenEstadisticas;
    },
    /** Lugares ordenados del más visitado al menos visitado. Por defecto, últimos 30 días. */
    async lugares(desde?: Date, hasta?: Date): Promise<EstadisticaLugar[]> {
      return revisar(
        await sb.rpc('estadisticas_lugares', {
          p_desde: desde?.toISOString(),
          p_hasta: hasta?.toISOString(),
        }),
      );
    },
    /** Una fila por día (incluye días sin visitas). */
    async porDia(dias = 30): Promise<EstadisticaDia[]> {
      return revisar(await sb.rpc('estadisticas_por_dia', { p_dias: dias }));
    },
  };

  // -------------------------------------------------------------------
  // Usuarios (solo admin)
  // -------------------------------------------------------------------
  const usuarios = {
    async listar(): Promise<UsuarioAdmin[]> {
      return revisar(await sb.rpc('usuarios_admin'));
    },
    async cambiarRol(usuarioId: string, rol: Rol): Promise<Perfil> {
      return revisar(await sb.from('perfiles').update({ rol }).eq('id', usuarioId).select().single());
    },
  };

  return {
    cliente: sb,
    auth,
    categorias,
    lugares,
    archivos,
    favoritos,
    visitas,
    eventos,
    dispositivos,
    estadisticas,
    usuarios,
  };
}

export type ApiGuia = ReturnType<typeof crearApi>;
