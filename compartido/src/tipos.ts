// =====================================================================
// Tipos de la base de datos (escritos a mano a partir de las migraciones
// de supabase/migrations). Si cambian una tabla, actualicen este archivo
// en el mismo commit. También se pueden regenerar con:
//   npx supabase gen types typescript --project-id <id> > compartido/src/tipos-generados.ts
// =====================================================================

export type Rol = 'visitante' | 'guia' | 'admin';
export type OrigenVisita = 'qr' | 'mapa' | 'catalogo' | 'ar';
export type Plataforma = 'android' | 'ios' | 'web';

type Json = string | number | boolean | null | { [k: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      perfiles: {
        Row: {
          id: string;
          nombre_usuario: string;
          nombre_completo: string | null;
          avatar_url: string | null;
          rol: Rol;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: never;
        Update: {
          nombre_usuario?: string;
          nombre_completo?: string | null;
          avatar_url?: string | null;
          rol?: Rol;
        };
        Relationships: [];
      };
      categorias: {
        Row: {
          id: number;
          nombre: string;
          icono: string | null;
          color: string | null;
          orden: number;
        };
        Insert: {
          nombre: string;
          icono?: string | null;
          color?: string | null;
          orden?: number;
        };
        Update: {
          nombre?: string;
          icono?: string | null;
          color?: string | null;
          orden?: number;
        };
        Relationships: [];
      };
      lugares: {
        Row: {
          id: string;
          nombre: string;
          descripcion: string;
          categoria_id: number | null;
          latitud: number;
          longitud: number;
          edificio: string | null;
          piso: string | null;
          foto_portada_url: string | null;
          modelo_url: string | null;
          modelo_escala: number;
          codigo_qr: string;
          publicado: boolean;
          orden: number;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          descripcion?: string;
          categoria_id?: number | null;
          latitud: number;
          longitud: number;
          edificio?: string | null;
          piso?: string | null;
          foto_portada_url?: string | null;
          modelo_url?: string | null;
          modelo_escala?: number;
          codigo_qr?: string;
          publicado?: boolean;
          orden?: number;
        };
        Update: {
          nombre?: string;
          descripcion?: string;
          categoria_id?: number | null;
          latitud?: number;
          longitud?: number;
          edificio?: string | null;
          piso?: string | null;
          foto_portada_url?: string | null;
          modelo_url?: string | null;
          modelo_escala?: number;
          codigo_qr?: string;
          publicado?: boolean;
          orden?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'lugares_categoria_id_fkey';
            columns: ['categoria_id'];
            isOneToOne: false;
            referencedRelation: 'categorias';
            referencedColumns: ['id'];
          },
        ];
      };
      lugar_fotos: {
        Row: {
          id: string;
          lugar_id: string;
          url: string;
          descripcion: string | null;
          orden: number;
          creado_en: string;
        };
        Insert: {
          id?: string;
          lugar_id: string;
          url: string;
          descripcion?: string | null;
          orden?: number;
        };
        Update: {
          url?: string;
          descripcion?: string | null;
          orden?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'lugar_fotos_lugar_id_fkey';
            columns: ['lugar_id'];
            isOneToOne: false;
            referencedRelation: 'lugares';
            referencedColumns: ['id'];
          },
        ];
      };
      eventos: {
        Row: {
          id: string;
          titulo: string;
          descripcion: string;
          lugar_id: string | null;
          inicio: string;
          fin: string | null;
          imagen_url: string | null;
          publicado: boolean;
          notificado_en: string | null;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: {
          id?: string;
          titulo: string;
          descripcion?: string;
          lugar_id?: string | null;
          inicio: string;
          fin?: string | null;
          imagen_url?: string | null;
          publicado?: boolean;
        };
        Update: {
          titulo?: string;
          descripcion?: string;
          lugar_id?: string | null;
          inicio?: string;
          fin?: string | null;
          imagen_url?: string | null;
          publicado?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'eventos_lugar_id_fkey';
            columns: ['lugar_id'];
            isOneToOne: false;
            referencedRelation: 'lugares';
            referencedColumns: ['id'];
          },
        ];
      };
      favoritos: {
        Row: {
          usuario_id: string;
          lugar_id: string;
          creado_en: string;
        };
        Insert: {
          lugar_id: string;
          usuario_id?: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'favoritos_lugar_id_fkey';
            columns: ['lugar_id'];
            isOneToOne: false;
            referencedRelation: 'lugares';
            referencedColumns: ['id'];
          },
        ];
      };
      visitas: {
        Row: {
          id: number;
          usuario_id: string | null;
          lugar_id: string;
          origen: OrigenVisita;
          creado_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'visitas_lugar_id_fkey';
            columns: ['lugar_id'];
            isOneToOne: false;
            referencedRelation: 'lugares';
            referencedColumns: ['id'];
          },
        ];
      };
      dispositivos: {
        Row: {
          token: string;
          usuario_id: string;
          plataforma: Plataforma;
          actualizado_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      rol_actual: { Args: never; Returns: Rol | null };
      es_staff: { Args: never; Returns: boolean };
      es_admin: { Args: never; Returns: boolean };
      nombre_usuario_disponible: { Args: { p_nombre_usuario: string }; Returns: boolean };
      registrar_visita: {
        Args: { p_lugar_id: string; p_origen?: OrigenVisita };
        Returns: boolean;
      };
      registrar_dispositivo: {
        Args: { p_token: string; p_plataforma: Plataforma };
        Returns: undefined;
      };
      estadisticas_lugares: {
        Args: { p_desde?: string; p_hasta?: string };
        Returns: EstadisticaLugar[];
      };
      estadisticas_por_dia: {
        Args: { p_dias?: number };
        Returns: EstadisticaDia[];
      };
      estadisticas_resumen: { Args: never; Returns: Json };
      usuarios_admin: { Args: never; Returns: UsuarioAdmin[] };
    };
    Enums: {
      rol_usuario: Rol;
      origen_visita: OrigenVisita;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

// ---------------------------------------------------------------------
// Alias cómodos para usar en la app y en el panel
// ---------------------------------------------------------------------
type Tablas = Database['public']['Tables'];

export type Perfil = Tablas['perfiles']['Row'];
export type Categoria = Tablas['categorias']['Row'];
export type Lugar = Tablas['lugares']['Row'];
export type LugarNuevo = Tablas['lugares']['Insert'];
export type LugarCambios = Tablas['lugares']['Update'];
export type LugarFoto = Tablas['lugar_fotos']['Row'];
export type Evento = Tablas['eventos']['Row'];
export type EventoNuevo = Tablas['eventos']['Insert'];
export type EventoCambios = Tablas['eventos']['Update'];
export type Favorito = Tablas['favoritos']['Row'];
export type Visita = Tablas['visitas']['Row'];

/** Lugar con su categoría y su galería, como lo devuelve lugares.obtener(). */
export type LugarDetalle = Lugar & {
  categoria: Categoria | null;
  fotos: LugarFoto[];
};

/** Evento con el nombre del lugar donde ocurre. */
export type EventoConLugar = Evento & {
  lugar: Pick<Lugar, 'id' | 'nombre'> | null;
};

/** Visita del historial con datos básicos del lugar. */
export type VisitaHistorial = Visita & {
  lugar: Pick<Lugar, 'id' | 'nombre' | 'foto_portada_url'> | null;
};

export type EstadisticaLugar = {
  lugar_id: string;
  nombre: string;
  categoria: string | null;
  publicado: boolean;
  total_visitas: number;
  visitantes_unicos: number;
  ultima_visita: string | null;
};

export type EstadisticaDia = {
  dia: string; // AAAA-MM-DD
  total_visitas: number;
  visitantes_unicos: number;
};

export type ResumenEstadisticas = {
  total_visitas: number;
  visitas_hoy: number;
  visitantes_30_dias: number;
  lugares_publicados: number;
  lugares_borrador: number;
  eventos_proximos: number;
  usuarios_por_rol: Partial<Record<Rol, number>>;
  visitas_por_origen: Partial<Record<OrigenVisita, number>>;
};

export type UsuarioAdmin = {
  id: string;
  nombre_usuario: string;
  nombre_completo: string | null;
  correo: string;
  rol: Rol;
  creado_en: string;
  ultimo_acceso: string | null;
};
