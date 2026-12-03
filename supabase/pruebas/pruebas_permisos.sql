-- =====================================================================
-- Pruebas de permisos (RLS, triggers y funciones)
-- =====================================================================
-- Cómo usarlo: Supabase > SQL Editor > pega todo este archivo > Run.
-- Al final aparece una tabla: la primera fila es el resumen y luego
-- cada prueba con OK o FALLO.
--
-- No deja basura: crea 4 usuarios de prueba (@prueba.local) y 2 lugares
-- y 2 eventos de prueba, y los borra al terminar. Cada prueba se ejecuta
-- dentro de una subtransacción que se deshace, así que tampoco quedan
-- visitas, favoritos, archivos ni cambios.
-- =====================================================================

-- ---------- 0. Limpieza por si una corrida anterior se interrumpió ----------
delete from public.lugares where id in ('0b0b0b0b-0000-4000-8000-000000000001',
                                        '0b0b0b0b-0000-4000-8000-000000000002');
delete from public.eventos where id in ('0e0e0e0e-0000-4000-8000-000000000001',
                                        '0e0e0e0e-0000-4000-8000-000000000002');
delete from auth.users where email like '%@prueba.local';

-- ---------- 1. Herramientas de prueba (solo viven en esta sesión) ----------
create temp table resultados (
  n         serial,
  rol       text,
  prueba    text,
  resultado text,
  detalle   text
);
grant all on resultados to anon, authenticated;
grant usage on sequence resultados_n_seq to anon, authenticated;

-- Ejecuta p_sql. Si p_espera_error es false, p_sql debe devolver true.
-- Si p_espera_error es true, p_sql debe ser rechazado con un error.
-- p_antes (opcional) se ejecuta primero, en la misma subtransacción.
create function pg_temp.probar(p_prueba text, p_sql text, p_espera_error boolean default false,
                               p_antes text default null)
returns void
language plpgsql
as $$
declare
  v         boolean;
  v_estado  text;
  v_detalle text;
begin
  begin
    if p_antes is not null then
      execute p_antes;
    end if;
    if p_espera_error then
      execute p_sql;
    else
      execute p_sql into v;
    end if;
    if p_espera_error then
      v_estado := 'FALLO';
      v_detalle := 'Se esperaba que se bloqueara y se permitió';
    elsif v is distinct from true then
      v_estado := 'FALLO';
      v_detalle := 'La condición dio ' || coalesce(v::text, 'null');
    else
      v_estado := 'OK';
    end if;
    raise exception '__deshacer__';
  exception when others then
    if sqlerrm = '__deshacer__' then
      null;
    elsif p_espera_error and sqlstate in ('42501', 'P0002', '22023') then
      -- 42501: sin permiso o bloqueado por RLS; P0002: no encontrado; 22023: dato inválido
      v_estado := 'OK';
      v_detalle := 'Bloqueado: ' || sqlerrm;
    else
      v_estado := 'FALLO';
      v_detalle := sqlerrm;
    end if;
  end;

  insert into pg_temp.resultados (rol, prueba, resultado, detalle)
  values (coalesce(current_setting('pruebas.rol', true), '?'), p_prueba, v_estado, v_detalle);
end;
$$;

-- ---------- 2. Datos de prueba (como postgres) ----------
insert into auth.users (id, email, raw_user_meta_data) values
  ('0a0a0a0a-0000-4000-8000-000000000001', 'admin@prueba.local',
     '{"nombre_usuario":"prueba_admin","nombre_completo":"Admin de prueba"}'),
  ('0a0a0a0a-0000-4000-8000-000000000002', 'guia@prueba.local',
     '{"nombre_usuario":"prueba_guia"}'),
  ('0a0a0a0a-0000-4000-8000-000000000003', 'visitante@prueba.local',
     '{"nombre_usuario":"prueba_visitante"}'),
  -- Intenta registrarse como admin mandando el rol en los metadatos:
  ('0a0a0a0a-0000-4000-8000-000000000004', 'tramposo@prueba.local',
     '{"nombre_usuario":"prueba_visitante","rol":"admin"}');

select set_config('pruebas.rol', 'registro', false);
select pg_temp.probar('Registrarse crea el perfil automáticamente',
  $q$ select count(*) = 4 from public.perfiles
      where id::text like '0a0a0a0a-%' $q$);
select pg_temp.probar('Todo usuario nuevo empieza como visitante, aunque pida ser admin',
  $q$ select bool_and(rol = 'visitante') from public.perfiles
      where id::text like '0a0a0a0a-%' $q$);
select pg_temp.probar('Un nombre de usuario repetido recibe sufijo',
  $q$ select nombre_usuario = 'prueba_visitante_1' from public.perfiles
      where id = '0a0a0a0a-0000-4000-8000-000000000004' $q$);

update public.perfiles set rol = 'admin' where id = '0a0a0a0a-0000-4000-8000-000000000001';
update public.perfiles set rol = 'guia'  where id = '0a0a0a0a-0000-4000-8000-000000000002';

insert into public.lugares (id, nombre, latitud, longitud, publicado) values
  ('0b0b0b0b-0000-4000-8000-000000000001', 'PRUEBA publicado', 19.31, -98.24, true),
  ('0b0b0b0b-0000-4000-8000-000000000002', 'PRUEBA borrador',  19.31, -98.24, false);

insert into public.eventos (id, titulo, inicio, publicado) values
  ('0e0e0e0e-0000-4000-8000-000000000001', 'PRUEBA evento publicado', now() + interval '1 day', true),
  ('0e0e0e0e-0000-4000-8000-000000000002', 'PRUEBA evento borrador',  now() + interval '1 day', false);

-- ---------- 3. Anónimo (sin sesión) ----------
select set_config('request.jwt.claims', '{"role":"anon"}', false),
       set_config('pruebas.rol', 'anónimo', false);
set role anon;

select pg_temp.probar('Ve lugares publicados',
  $q$ select count(*) = 1 from public.lugares where id = '0b0b0b0b-0000-4000-8000-000000000001' $q$);
select pg_temp.probar('No ve borradores',
  $q$ select count(*) = 0 from public.lugares where id = '0b0b0b0b-0000-4000-8000-000000000002' $q$);
select pg_temp.probar('No ve eventos en borrador',
  $q$ select count(*) = 0 from public.eventos where id = '0e0e0e0e-0000-4000-8000-000000000002' $q$);
select pg_temp.probar('No puede crear lugares',
  $q$ insert into public.lugares (nombre, latitud, longitud) values ('X', 1, 1) $q$, true);
select pg_temp.probar('No puede registrar visitas',
  $q$ select public.registrar_visita('0b0b0b0b-0000-4000-8000-000000000001') $q$, true);
select pg_temp.probar('No puede ver perfiles',
  $q$ select count(*) >= 0 from public.perfiles $q$, true);
select pg_temp.probar('Puede comprobar si un nombre de usuario está libre',
  $q$ select not public.nombre_usuario_disponible('prueba_admin')
         and public.nombre_usuario_disponible('nombre_que_no_existe_123') $q$);

-- ---------- 4. Visitante ----------
reset role;
select set_config('request.jwt.claims',
         '{"sub":"0a0a0a0a-0000-4000-8000-000000000003","role":"authenticated"}', false),
       set_config('pruebas.rol', 'visitante', false);
set role authenticated;

select pg_temp.probar('Ve lugares publicados y no borradores',
  $q$ select count(*) = 1 from public.lugares where id::text like '0b0b0b0b-%' $q$);
select pg_temp.probar('Busca un lugar por su código QR',
  $q$ select count(*) = 1 from public.lugares
      where codigo_qr = (select codigo_qr from public.lugares
                         where id = '0b0b0b0b-0000-4000-8000-000000000001') $q$);
select pg_temp.probar('No puede crear lugares',
  $q$ insert into public.lugares (nombre, latitud, longitud) values ('X', 1, 1) $q$, true);
select pg_temp.probar('No puede editar lugares (0 filas afectadas)',
  $q$ with x as (update public.lugares set nombre = 'hackeado'
                 where id = '0b0b0b0b-0000-4000-8000-000000000001' returning 1)
      select count(*) = 0 from x $q$);
select pg_temp.probar('No puede borrar lugares (0 filas afectadas)',
  $q$ with x as (delete from public.lugares
                 where id = '0b0b0b0b-0000-4000-8000-000000000001' returning 1)
      select count(*) = 0 from x $q$);
select pg_temp.probar('Solo ve su propio perfil',
  $q$ select count(*) = 1 from public.perfiles $q$);
select pg_temp.probar('Puede editar su nombre completo',
  $q$ with x as (update public.perfiles set nombre_completo = 'Nuevo nombre'
                 where id = auth.uid() returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('No puede hacerse administrador',
  $q$ update public.perfiles set rol = 'admin' where id = auth.uid() $q$, true);
select pg_temp.probar('Agrega un favorito propio',
  $q$ with x as (insert into public.favoritos (lugar_id)
                 values ('0b0b0b0b-0000-4000-8000-000000000001') returning usuario_id)
      select usuario_id = auth.uid() from x $q$);
select pg_temp.probar('No puede agregar favoritos a nombre de otro',
  $q$ insert into public.favoritos (usuario_id, lugar_id)
      values ('0a0a0a0a-0000-4000-8000-000000000001', '0b0b0b0b-0000-4000-8000-000000000001') $q$, true);
select pg_temp.probar('Registra una visita y la repetida en 30 min no cuenta',
  $q$ select array[public.registrar_visita('0b0b0b0b-0000-4000-8000-000000000001', 'qr'),
                   public.registrar_visita('0b0b0b0b-0000-4000-8000-000000000001', 'qr')]
             = array[true, false] $q$);
select pg_temp.probar('La visita aparece en su historial',
  $q$ select count(*) = 1 from public.visitas where usuario_id = auth.uid() and origen = 'mapa' $q$,
  false,
  $q$ select public.registrar_visita('0b0b0b0b-0000-4000-8000-000000000001', 'mapa') $q$);
select pg_temp.probar('No puede registrar visitas a un borrador',
  $q$ select public.registrar_visita('0b0b0b0b-0000-4000-8000-000000000002') $q$, true);
select pg_temp.probar('No puede insertar visitas directamente',
  $q$ insert into public.visitas (usuario_id, lugar_id)
      values (auth.uid(), '0b0b0b0b-0000-4000-8000-000000000001') $q$, true);
select pg_temp.probar('No puede ver estadísticas',
  $q$ select public.estadisticas_resumen() is not null $q$, true);
select pg_temp.probar('No puede ver la lista de usuarios',
  $q$ select count(*) >= 0 from public.usuarios_admin() $q$, true);
select pg_temp.probar('Registra su token de notificaciones',
  $q$ select count(*) = 1 from public.dispositivos where token = 'ExponentPushToken[prueba123]' $q$,
  false,
  $q$ select public.registrar_dispositivo('ExponentPushToken[prueba123]', 'android') $q$);
select pg_temp.probar('Rechaza un token de notificaciones inválido',
  $q$ select public.registrar_dispositivo('token-falso', 'android') $q$, true);
select pg_temp.probar('No puede subir fotos de lugares',
  $q$ insert into storage.objects (bucket_id, name) values ('fotos', 'lugares/x/a.jpg') $q$, true);
select pg_temp.probar('Puede subir su avatar en su carpeta',
  $q$ with x as (insert into storage.objects (bucket_id, name)
                 values ('avatares', '0a0a0a0a-0000-4000-8000-000000000003/avatar.jpg') returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('No puede subir avatar en la carpeta de otro',
  $q$ insert into storage.objects (bucket_id, name)
      values ('avatares', '0a0a0a0a-0000-4000-8000-000000000001/avatar.jpg') $q$, true);

-- ---------- 5. Guía ----------
reset role;
select set_config('request.jwt.claims',
         '{"sub":"0a0a0a0a-0000-4000-8000-000000000002","role":"authenticated"}', false),
       set_config('pruebas.rol', 'guía', false);
set role authenticated;

select pg_temp.probar('Ve también los borradores',
  $q$ select count(*) = 2 from public.lugares where id::text like '0b0b0b0b-%' $q$);
select pg_temp.probar('Crea un lugar: queda como borrador y a su nombre',
  $q$ with x as (insert into public.lugares (nombre, latitud, longitud, publicado)
                 values ('PRUEBA del guía', 19.31, -98.24, true)
                 returning publicado, creado_por, codigo_qr)
      select not publicado and creado_por = auth.uid() and codigo_qr like 'UPIIT-%' from x $q$);
select pg_temp.probar('Edita un lugar',
  $q$ with x as (update public.lugares set descripcion = 'Editado por el guía'
                 where id = '0b0b0b0b-0000-4000-8000-000000000001' returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('No puede publicar',
  $q$ update public.lugares set publicado = true
      where id = '0b0b0b0b-0000-4000-8000-000000000002' $q$, true);
select pg_temp.probar('No puede ocultar',
  $q$ update public.lugares set publicado = false
      where id = '0b0b0b0b-0000-4000-8000-000000000001' $q$, true);
select pg_temp.probar('No puede borrar lugares (0 filas afectadas)',
  $q$ with x as (delete from public.lugares
                 where id = '0b0b0b0b-0000-4000-8000-000000000001' returning 1)
      select count(*) = 0 from x $q$);
select pg_temp.probar('Agrega fotos a la galería de un lugar',
  $q$ with x as (insert into public.lugar_fotos (lugar_id, url)
                 values ('0b0b0b0b-0000-4000-8000-000000000001', 'https://ejemplo/foto.jpg') returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('Crea un evento (queda como borrador)',
  $q$ with x as (insert into public.eventos (titulo, inicio, publicado)
                 values ('PRUEBA evento del guía', now(), true) returning publicado)
      select not publicado from x $q$);
select pg_temp.probar('No puede borrar eventos (0 filas afectadas)',
  $q$ with x as (delete from public.eventos
                 where id = '0e0e0e0e-0000-4000-8000-000000000001' returning 1)
      select count(*) = 0 from x $q$);
select pg_temp.probar('Sube fotos y modelos 3D',
  $q$ with x as (insert into storage.objects (bucket_id, name) values
                   ('fotos',   'lugares/0b0b0b0b-0000-4000-8000-000000000001/portada.jpg'),
                   ('modelos', 'lugares/0b0b0b0b-0000-4000-8000-000000000001/modelo.glb')
                 returning 1)
      select count(*) = 2 from x $q$);
select pg_temp.probar('No puede crear categorías',
  $q$ insert into public.categorias (nombre) values ('PRUEBA categoría') $q$, true);
select pg_temp.probar('No puede ver estadísticas',
  $q$ select count(*) >= 0 from public.estadisticas_lugares() $q$, true);
select pg_temp.probar('No puede cambiar roles (0 filas afectadas)',
  $q$ with x as (update public.perfiles set rol = 'guia'
                 where id = '0a0a0a0a-0000-4000-8000-000000000003' returning 1)
      select count(*) = 0 from x $q$);

-- ---------- 6. Administrador ----------
reset role;
select set_config('request.jwt.claims',
         '{"sub":"0a0a0a0a-0000-4000-8000-000000000001","role":"authenticated"}', false),
       set_config('pruebas.rol', 'admin', false);
set role authenticated;

select pg_temp.probar('Ve todos los perfiles',
  $q$ select count(*) >= 4 from public.perfiles $q$);
select pg_temp.probar('Publica un borrador',
  $q$ with x as (update public.lugares set publicado = true
                 where id = '0b0b0b0b-0000-4000-8000-000000000002' returning publicado)
      select bool_and(publicado) from x $q$);
select pg_temp.probar('Crea un lugar ya publicado',
  $q$ with x as (insert into public.lugares (nombre, latitud, longitud, publicado)
                 values ('PRUEBA del admin', 19.31, -98.24, true) returning publicado)
      select publicado from x $q$);
select pg_temp.probar('Cambia el rol de otro usuario',
  $q$ with x as (update public.perfiles set rol = 'guia'
                 where id = '0a0a0a0a-0000-4000-8000-000000000003' returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('No puede cambiar su propio rol',
  $q$ update public.perfiles set rol = 'visitante' where id = auth.uid() $q$, true);
select pg_temp.probar('Borra un lugar',
  $q$ with x as (delete from public.lugares
                 where id = '0b0b0b0b-0000-4000-8000-000000000002' returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('Borra un evento',
  $q$ with x as (delete from public.eventos
                 where id = '0e0e0e0e-0000-4000-8000-000000000002' returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('Crea categorías',
  $q$ with x as (insert into public.categorias (nombre) values ('PRUEBA categoría') returning 1)
      select count(*) = 1 from x $q$);
select pg_temp.probar('Ve el resumen de estadísticas',
  $q$ select (public.estadisticas_resumen() ->> 'lugares_publicados') is not null $q$);
select pg_temp.probar('Ve los lugares más visitados',
  $q$ select count(*) >= 2 from public.estadisticas_lugares() $q$);
select pg_temp.probar('Ve las visitas por día (7 días = 7 filas)',
  $q$ select count(*) = 7 from public.estadisticas_por_dia(7) $q$);
select pg_temp.probar('Ve la lista de usuarios con correo',
  $q$ select count(*) >= 4 and bool_or(correo = 'admin@prueba.local')
      from public.usuarios_admin() $q$);
select pg_temp.probar('No puede marcar notificado_en a mano',
  $q$ update public.eventos set notificado_en = now()
      where id = '0e0e0e0e-0000-4000-8000-000000000001' $q$, true);

-- ---------- 7. Limpieza y resultados ----------
reset role;
select set_config('request.jwt.claims', '', false);

delete from public.lugares where id in ('0b0b0b0b-0000-4000-8000-000000000001',
                                        '0b0b0b0b-0000-4000-8000-000000000002');
delete from public.eventos where id in ('0e0e0e0e-0000-4000-8000-000000000001',
                                        '0e0e0e0e-0000-4000-8000-000000000002');
delete from auth.users where email like '%@prueba.local';

select 'RESUMEN' as rol,
       count(*) filter (where resultado = 'OK') || ' de ' || count(*) || ' pruebas pasaron' as prueba,
       case when bool_and(resultado = 'OK') then 'OK' else 'FALLO' end as resultado,
       null as detalle,
       0 as n
from resultados
union all
select rol, prueba, resultado, detalle, n from resultados
order by n;
