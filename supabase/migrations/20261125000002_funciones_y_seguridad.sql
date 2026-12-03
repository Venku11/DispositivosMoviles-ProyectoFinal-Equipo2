-- =====================================================================
-- Migración 2: roles, funciones (RPC) y reglas de seguridad (RLS)
-- =====================================================================
-- Matriz de permisos (ver docs/permisos.md):
--
--                                   visitante  guia  admin
--   Ver lugares publicados y eventos     sí      sí     sí
--   Favoritos e historial propios        sí      sí     sí
--   Crear y editar lugares y fotos       no      sí     sí
--   Crear y editar eventos               no      sí     sí
--   Publicar u ocultar                   no      no     sí
--   Borrar lugares y eventos             no      no     sí
--   Ver estadísticas                     no      no     sí
--   Gestionar usuarios y roles           no      no     sí
--
-- Las peticiones con la service_role key o desde el editor SQL
-- (auth.uid() nulo) no pasan por estas restricciones.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Funciones de rol (security definer para evitar recursión en RLS)
-- ---------------------------------------------------------------------
create or replace function public.rol_actual()
returns public.rol_usuario
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = auth.uid();
$$;

create or replace function public.es_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() in ('guia', 'admin'), false);
$$;

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'admin', false);
$$;

-- ---------------------------------------------------------------------
-- Alta automática del perfil al registrarse
-- La app manda nombre_usuario y nombre_completo en options.data de signUp.
-- El rol SIEMPRE empieza como visitante, aunque el cliente mande otro.
-- ---------------------------------------------------------------------
create or replace function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base      text;
  candidato text;
  intento   integer := 0;
begin
  base := lower(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nombre_usuario'), ''),
    split_part(coalesce(new.email, 'usuario'), '@', 1)
  ));
  base := regexp_replace(base, '[^a-z0-9_.]', '', 'g');
  if char_length(base) < 3 then
    base := base || 'usuario';
  end if;
  base := left(base, 24);

  candidato := base;
  while exists (select 1 from public.perfiles where nombre_usuario = candidato) loop
    intento := intento + 1;
    candidato := base || '_' || intento::text;
  end loop;

  insert into public.perfiles (id, nombre_usuario, nombre_completo)
  values (
    new.id,
    candidato,
    nullif(left(trim(new.raw_user_meta_data ->> 'nombre_completo'), 120), '')
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- ---------------------------------------------------------------------
-- Protección del rol: solo un admin cambia roles, y nunca el suyo
-- ---------------------------------------------------------------------
create or replace function public.proteger_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;  -- service_role o editor SQL
  end if;

  if new.id is distinct from old.id then
    raise exception 'No se puede cambiar el id de un perfil' using errcode = '42501';
  end if;

  if new.rol is distinct from old.rol then
    if not public.es_admin() then
      raise exception 'Solo un administrador puede cambiar roles' using errcode = '42501';
    end if;
    if old.id = auth.uid() then
      raise exception 'No puedes cambiar tu propio rol' using errcode = '42501';
    end if;
  end if;

  new.creado_en := old.creado_en;
  return new;
end;
$$;

create trigger perfiles_proteger
  before update on public.perfiles
  for each row execute function public.proteger_perfil();

-- ---------------------------------------------------------------------
-- Control de contenido en lugares y eventos:
--   * creado_por siempre es quien lo crea.
--   * Lo que crea un guía nace como borrador (publicado = false).
--   * Solo un admin cambia publicado o notificado_en.
-- ---------------------------------------------------------------------
create or replace function public.controlar_contenido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  admin := public.es_admin();

  if tg_op = 'INSERT' then
    new.creado_por := auth.uid();
    if not admin then
      new.publicado := false;
    end if;
    if tg_table_name = 'eventos' then
      new.notificado_en := null;
    end if;
  else
    new.creado_por := old.creado_por;
    new.creado_en := old.creado_en;
    if new.publicado is distinct from old.publicado and not admin then
      raise exception 'Solo un administrador puede publicar u ocultar contenido'
        using errcode = '42501';
    end if;
    if tg_table_name = 'eventos' then
      if new.notificado_en is distinct from old.notificado_en then
        raise exception 'notificado_en solo lo cambia el servidor' using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger lugares_controlar
  before insert or update on public.lugares
  for each row execute function public.controlar_contenido();

create trigger eventos_controlar
  before insert or update on public.eventos
  for each row execute function public.controlar_contenido();

-- ---------------------------------------------------------------------
-- RPC: ¿está libre un nombre de usuario? (para el formulario de registro)
-- ---------------------------------------------------------------------
create or replace function public.nombre_usuario_disponible(p_nombre_usuario text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.perfiles where nombre_usuario = lower(trim(p_nombre_usuario))
  );
$$;

-- ---------------------------------------------------------------------
-- RPC: registrar una visita
-- Cuenta como máximo una visita por usuario y lugar cada 30 minutos.
-- Devuelve true si se registró y false si era repetida.
-- ---------------------------------------------------------------------
create or replace function public.registrar_visita(
  p_lugar_id uuid,
  p_origen   public.origen_visita default 'catalogo'
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para registrar visitas' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.lugares l
    where l.id = p_lugar_id and (l.publicado or public.es_staff())
  ) then
    raise exception 'Lugar no encontrado' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.visitas v
    where v.usuario_id = auth.uid()
      and v.lugar_id = p_lugar_id
      and v.creado_en > now() - interval '30 minutes'
  ) then
    return false;
  end if;

  insert into public.visitas (usuario_id, lugar_id, origen)
  values (auth.uid(), p_lugar_id, coalesce(p_origen, 'catalogo'));
  return true;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: registrar el token de notificaciones del dispositivo
-- Si el token ya existía (otro usuario en el mismo celular), se reasigna.
-- ---------------------------------------------------------------------
create or replace function public.registrar_dispositivo(
  p_token      text,
  p_plataforma text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión' using errcode = '42501';
  end if;
  if p_token !~ '^Expo(nent)?PushToken\[.+\]$' then
    raise exception 'Token de notificaciones no válido' using errcode = '22023';
  end if;

  insert into public.dispositivos (token, usuario_id, plataforma, actualizado_en)
  values (p_token, auth.uid(), p_plataforma, now())
  on conflict (token) do update
    set usuario_id = excluded.usuario_id,
        plataforma = excluded.plataforma,
        actualizado_en = now();
end;
$$;

-- ---------------------------------------------------------------------
-- Estadísticas (solo admin)
-- Los días se agrupan con la hora de la Ciudad de México.
-- ---------------------------------------------------------------------
create or replace function public.estadisticas_lugares(
  p_desde timestamptz default now() - interval '30 days',
  p_hasta timestamptz default now()
)
returns table (
  lugar_id          uuid,
  nombre            text,
  categoria         text,
  publicado         boolean,
  total_visitas     bigint,
  visitantes_unicos bigint,
  ultima_visita     timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver estadísticas' using errcode = '42501';
  end if;

  return query
  select l.id,
         l.nombre,
         c.nombre,
         l.publicado,
         count(v.id),
         count(distinct v.usuario_id),
         max(v.creado_en)
  from public.lugares l
  left join public.categorias c on c.id = l.categoria_id
  left join public.visitas v
         on v.lugar_id = l.id
        and v.creado_en >= p_desde
        and v.creado_en <  p_hasta
  group by l.id, l.nombre, c.nombre, l.publicado
  order by count(v.id) desc, l.nombre;
end;
$$;

create or replace function public.estadisticas_por_dia(p_dias integer default 30)
returns table (
  dia               date,
  total_visitas     bigint,
  visitantes_unicos bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  hoy date := (now() at time zone 'America/Mexico_City')::date;
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver estadísticas' using errcode = '42501';
  end if;
  if p_dias is null or p_dias < 1 or p_dias > 366 then
    raise exception 'p_dias debe estar entre 1 y 366' using errcode = '22023';
  end if;

  return query
  select d::date,
         count(v.id),
         count(distinct v.usuario_id)
  from generate_series(hoy - (p_dias - 1), hoy, interval '1 day') as d
  left join public.visitas v
         on (v.creado_en at time zone 'America/Mexico_City')::date = d::date
  group by d
  order by d;
end;
$$;

create or replace function public.estadisticas_resumen()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  hoy       date := (now() at time zone 'America/Mexico_City')::date;
  resultado json;
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver estadísticas' using errcode = '42501';
  end if;

  select json_build_object(
    'total_visitas',        (select count(*) from public.visitas),
    'visitas_hoy',          (select count(*) from public.visitas
                              where (creado_en at time zone 'America/Mexico_City')::date = hoy),
    'visitantes_30_dias',   (select count(distinct usuario_id) from public.visitas
                              where creado_en >= now() - interval '30 days'),
    'lugares_publicados',   (select count(*) from public.lugares where publicado),
    'lugares_borrador',     (select count(*) from public.lugares where not publicado),
    'eventos_proximos',     (select count(*) from public.eventos
                              where publicado and coalesce(fin, inicio) >= now()),
    'usuarios_por_rol',     (select coalesce(json_object_agg(rol, total), '{}'::json)
                              from (select rol, count(*) as total
                                    from public.perfiles group by rol) r),
    'visitas_por_origen',   (select coalesce(json_object_agg(origen, total), '{}'::json)
                              from (select origen, count(*) as total
                                    from public.visitas group by origen) o)
  ) into resultado;

  return resultado;
end;
$$;

-- ---------------------------------------------------------------------
-- Gestión de usuarios (solo admin): lista con correo y último acceso
-- ---------------------------------------------------------------------
create or replace function public.usuarios_admin()
returns table (
  id              uuid,
  nombre_usuario  text,
  nombre_completo text,
  correo          text,
  rol             public.rol_usuario,
  creado_en       timestamptz,
  ultimo_acceso   timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver la lista de usuarios' using errcode = '42501';
  end if;

  return query
  select p.id, p.nombre_usuario, p.nombre_completo, u.email::text, p.rol,
         p.creado_en, u.last_sign_in_at
  from public.perfiles p
  join auth.users u on u.id = p.id
  order by p.creado_en desc;
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos de ejecución de las funciones
-- ---------------------------------------------------------------------
revoke execute on function public.crear_perfil_nuevo_usuario() from public, anon, authenticated;
revoke execute on function public.proteger_perfil()            from public, anon, authenticated;
revoke execute on function public.controlar_contenido()        from public, anon, authenticated;

revoke execute on function public.registrar_visita(uuid, public.origen_visita) from public, anon;
revoke execute on function public.registrar_dispositivo(text, text)            from public, anon;
revoke execute on function public.estadisticas_lugares(timestamptz, timestamptz) from public, anon;
revoke execute on function public.estadisticas_por_dia(integer)                from public, anon;
revoke execute on function public.estadisticas_resumen()                       from public, anon;
revoke execute on function public.usuarios_admin()                             from public, anon;

grant execute on function public.registrar_visita(uuid, public.origen_visita) to authenticated;
grant execute on function public.registrar_dispositivo(text, text)            to authenticated;
grant execute on function public.estadisticas_lugares(timestamptz, timestamptz) to authenticated;
grant execute on function public.estadisticas_por_dia(integer)                to authenticated;
grant execute on function public.estadisticas_resumen()                       to authenticated;
grant execute on function public.usuarios_admin()                             to authenticated;
grant execute on function public.nombre_usuario_disponible(text)              to anon, authenticated;
grant execute on function public.rol_actual() to anon, authenticated;
grant execute on function public.es_staff()   to anon, authenticated;
grant execute on function public.es_admin()   to anon, authenticated;

-- ---------------------------------------------------------------------
-- Permisos de tablas (RLS decide qué filas)
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.categorias, public.lugares, public.lugar_fotos, public.eventos
  to anon, authenticated;
grant insert, update, delete on public.categorias, public.lugares, public.lugar_fotos, public.eventos
  to authenticated;
grant select, update on public.perfiles     to authenticated;
grant select, insert, delete on public.favoritos to authenticated;
grant select on public.visitas              to authenticated;
grant select, delete on public.dispositivos to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.perfiles     enable row level security;
alter table public.categorias   enable row level security;
alter table public.lugares      enable row level security;
alter table public.lugar_fotos  enable row level security;
alter table public.eventos      enable row level security;
alter table public.favoritos    enable row level security;
alter table public.visitas      enable row level security;
alter table public.dispositivos enable row level security;

-- perfiles ------------------------------------------------------------
create policy "perfiles: cada quien ve el suyo; admin ve todos"
  on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.es_admin()));

create policy "perfiles: cada quien edita el suyo; admin edita todos"
  on public.perfiles for update to authenticated
  using (id = (select auth.uid()) or (select public.es_admin()))
  with check (id = (select auth.uid()) or (select public.es_admin()));

-- categorias ----------------------------------------------------------
create policy "categorias: lectura pública"
  on public.categorias for select to anon, authenticated
  using (true);

create policy "categorias: solo admin crea"
  on public.categorias for insert to authenticated
  with check ((select public.es_admin()));

create policy "categorias: solo admin edita"
  on public.categorias for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "categorias: solo admin borra"
  on public.categorias for delete to authenticated
  using ((select public.es_admin()));

-- lugares -------------------------------------------------------------
create policy "lugares: publicados para todos; borradores para staff"
  on public.lugares for select to anon, authenticated
  using (publicado or (select public.es_staff()));

create policy "lugares: staff crea"
  on public.lugares for insert to authenticated
  with check ((select public.es_staff()));

create policy "lugares: staff edita"
  on public.lugares for update to authenticated
  using ((select public.es_staff())) with check ((select public.es_staff()));

create policy "lugares: solo admin borra"
  on public.lugares for delete to authenticated
  using ((select public.es_admin()));

-- lugar_fotos ---------------------------------------------------------
create policy "lugar_fotos: visibles si el lugar es visible"
  on public.lugar_fotos for select to anon, authenticated
  using (exists (
    select 1 from public.lugares l
    where l.id = lugar_id and (l.publicado or (select public.es_staff()))
  ));

create policy "lugar_fotos: staff agrega"
  on public.lugar_fotos for insert to authenticated
  with check ((select public.es_staff()));

create policy "lugar_fotos: staff edita"
  on public.lugar_fotos for update to authenticated
  using ((select public.es_staff())) with check ((select public.es_staff()));

create policy "lugar_fotos: staff borra"
  on public.lugar_fotos for delete to authenticated
  using ((select public.es_staff()));

-- eventos -------------------------------------------------------------
create policy "eventos: publicados para todos; borradores para staff"
  on public.eventos for select to anon, authenticated
  using (publicado or (select public.es_staff()));

create policy "eventos: staff crea"
  on public.eventos for insert to authenticated
  with check ((select public.es_staff()));

create policy "eventos: staff edita"
  on public.eventos for update to authenticated
  using ((select public.es_staff())) with check ((select public.es_staff()));

create policy "eventos: solo admin borra"
  on public.eventos for delete to authenticated
  using ((select public.es_admin()));

-- favoritos -----------------------------------------------------------
create policy "favoritos: cada quien ve los suyos"
  on public.favoritos for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy "favoritos: cada quien agrega los suyos"
  on public.favoritos for insert to authenticated
  with check (usuario_id = (select auth.uid()));

create policy "favoritos: cada quien borra los suyos"
  on public.favoritos for delete to authenticated
  using (usuario_id = (select auth.uid()));

-- visitas (se insertan solo con registrar_visita) ---------------------
create policy "visitas: cada quien ve su historial; admin ve todas"
  on public.visitas for select to authenticated
  using (usuario_id = (select auth.uid()) or (select public.es_admin()));

-- dispositivos (se insertan solo con registrar_dispositivo) -----------
create policy "dispositivos: cada quien ve los suyos"
  on public.dispositivos for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy "dispositivos: cada quien borra los suyos"
  on public.dispositivos for delete to authenticated
  using (usuario_id = (select auth.uid()));
