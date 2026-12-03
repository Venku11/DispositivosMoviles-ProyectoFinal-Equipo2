-- =====================================================================
-- Guía interactiva del campus · Sprint 1
-- Migración 1: tipos, tablas, índices y triggers
-- =====================================================================
-- Convenciones:
--   * Nombres en español, snake_case, sin acentos.
--   * Todas las tablas tienen creado_en y, si se editan, actualizado_en.
--   * Las URLs de archivos son URLs públicas de Supabase Storage.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.rol_usuario as enum ('visitante', 'guia', 'admin');

-- De dónde viene una visita. Sirve para las estadísticas del Sprint 3.
create type public.origen_visita as enum ('qr', 'mapa', 'catalogo', 'ar');

-- ---------------------------------------------------------------------
-- Funciones auxiliares sin dependencias de tablas
-- ---------------------------------------------------------------------

-- Pone actualizado_en = now() en cada UPDATE.
create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- Genera el texto que va dentro del código QR de un lugar, p. ej. UPIIT-3F9A1C2B.
create or replace function public.generar_codigo_qr()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'UPIIT-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
$$;

-- ---------------------------------------------------------------------
-- Perfiles (uno por cada usuario de Supabase Auth)
-- ---------------------------------------------------------------------
create table public.perfiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  nombre_usuario   text not null unique
                   check (nombre_usuario ~ '^[a-z0-9_.]{3,30}$'),
  nombre_completo  text check (char_length(nombre_completo) <= 120),
  avatar_url       text,
  rol              public.rol_usuario not null default 'visitante',
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

comment on table public.perfiles is
  'Datos públicos de cada usuario. Se crea solo al registrarse (trigger en auth.users).';
comment on column public.perfiles.rol is
  'visitante | guia | admin. Solo un administrador puede cambiarlo.';

create trigger perfiles_actualizado_en
  before update on public.perfiles
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------
-- Categorías de lugares
-- ---------------------------------------------------------------------
create table public.categorias (
  id      smallint generated always as identity primary key,
  nombre  text not null unique check (char_length(nombre) between 2 and 60),
  icono   text,                       -- nombre de ícono (p. ej. de MaterialCommunityIcons)
  color   text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  orden   integer not null default 0
);

-- ---------------------------------------------------------------------
-- Lugares o piezas del recorrido
-- ---------------------------------------------------------------------
create table public.lugares (
  id               uuid primary key default gen_random_uuid(),
  nombre           text not null check (char_length(nombre) between 2 and 120),
  descripcion      text not null default '',
  categoria_id     smallint references public.categorias (id) on delete set null,
  latitud          double precision not null check (latitud between -90 and 90),
  longitud         double precision not null check (longitud between -180 and 180),
  edificio         text,
  piso             text,
  foto_portada_url text,
  modelo_url       text,               -- modelo 3D .glb para la realidad aumentada
  modelo_escala    real not null default 1 check (modelo_escala > 0),
  codigo_qr        text not null unique default public.generar_codigo_qr(),
  publicado        boolean not null default false,
  orden            integer not null default 0,
  creado_por       uuid references public.perfiles (id) on delete set null,
  creado_en        timestamptz not null default now(),
  actualizado_en   timestamptz not null default now()
);

comment on column public.lugares.codigo_qr is
  'Texto exacto que contiene el código QR impreso del lugar.';
comment on column public.lugares.publicado is
  'Solo los lugares publicados son visibles para visitantes. Solo un administrador publica.';

create index lugares_categoria_idx on public.lugares (categoria_id);
create index lugares_publicado_idx on public.lugares (publicado, orden);

create trigger lugares_actualizado_en
  before update on public.lugares
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------
-- Galería de fotos de cada lugar
-- ---------------------------------------------------------------------
create table public.lugar_fotos (
  id           uuid primary key default gen_random_uuid(),
  lugar_id     uuid not null references public.lugares (id) on delete cascade,
  url          text not null,
  descripcion  text,
  orden        integer not null default 0,
  creado_en    timestamptz not null default now()
);

create index lugar_fotos_lugar_idx on public.lugar_fotos (lugar_id, orden);

-- ---------------------------------------------------------------------
-- Eventos (se notifican a la app)
-- ---------------------------------------------------------------------
create table public.eventos (
  id              uuid primary key default gen_random_uuid(),
  titulo          text not null check (char_length(titulo) between 2 and 120),
  descripcion     text not null default '',
  lugar_id        uuid references public.lugares (id) on delete set null,
  inicio          timestamptz not null,
  fin             timestamptz,
  imagen_url      text,
  publicado       boolean not null default false,
  notificado_en   timestamptz,           -- cuándo se envió la notificación push
  creado_por      uuid references public.perfiles (id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint eventos_fechas_validas check (fin is null or fin >= inicio)
);

create index eventos_inicio_idx on public.eventos (publicado, inicio);

create trigger eventos_actualizado_en
  before update on public.eventos
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------
-- Favoritos de cada usuario
-- ---------------------------------------------------------------------
create table public.favoritos (
  usuario_id  uuid not null default auth.uid()
              references public.perfiles (id) on delete cascade,
  lugar_id    uuid not null references public.lugares (id) on delete cascade,
  creado_en   timestamptz not null default now(),
  primary key (usuario_id, lugar_id)
);

create index favoritos_lugar_idx on public.favoritos (lugar_id);

-- ---------------------------------------------------------------------
-- Visitas (historial del usuario y estadísticas)
-- Solo se insertan con la función registrar_visita().
-- ---------------------------------------------------------------------
create table public.visitas (
  id          bigint generated always as identity primary key,
  usuario_id  uuid references public.perfiles (id) on delete set null,
  lugar_id    uuid not null references public.lugares (id) on delete cascade,
  origen      public.origen_visita not null default 'catalogo',
  creado_en   timestamptz not null default now()
);

create index visitas_lugar_fecha_idx on public.visitas (lugar_id, creado_en desc);
create index visitas_usuario_fecha_idx on public.visitas (usuario_id, creado_en desc);
create index visitas_fecha_idx on public.visitas (creado_en);

-- ---------------------------------------------------------------------
-- Dispositivos para notificaciones push (Expo)
-- Solo se escriben con la función registrar_dispositivo().
-- ---------------------------------------------------------------------
create table public.dispositivos (
  token           text primary key,      -- ExponentPushToken[...]
  usuario_id      uuid not null references public.perfiles (id) on delete cascade,
  plataforma      text not null check (plataforma in ('android', 'ios', 'web')),
  actualizado_en  timestamptz not null default now()
);

create index dispositivos_usuario_idx on public.dispositivos (usuario_id);
