-- =====================================================================
-- Migración 3: Storage (fotos, modelos 3D, avatares) y tiempo real
-- =====================================================================
-- Rutas de archivos (convención obligatoria para todos los equipos):
--   fotos/lugares/<lugar_id>/<archivo>.jpg
--   fotos/eventos/<evento_id>/<archivo>.jpg
--   modelos/lugares/<lugar_id>/<archivo>.glb
--   avatares/<usuario_id>/<archivo>.jpg
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fotos', 'fotos', true, 5242880,                       -- 5 MB
     array['image/jpeg', 'image/png', 'image/webp']),
  ('modelos', 'modelos', true, 26214400,                  -- 25 MB
     array['model/gltf-binary', 'application/octet-stream', 'model/vnd.usdz+zip']),
  ('avatares', 'avatares', true, 2097152,                 -- 2 MB
     array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Lectura pública de los tres buckets -------------------------------
create policy "storage: lectura pública de fotos, modelos y avatares"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('fotos', 'modelos', 'avatares'));

-- Fotos y modelos: los sube y cambia el staff (guía o admin) ----------
create policy "storage: staff sube fotos y modelos"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos', 'modelos') and (select public.es_staff()));

create policy "storage: staff reemplaza fotos y modelos"
  on storage.objects for update to authenticated
  using (bucket_id in ('fotos', 'modelos') and (select public.es_staff()))
  with check (bucket_id in ('fotos', 'modelos') and (select public.es_staff()));

create policy "storage: staff borra fotos y modelos"
  on storage.objects for delete to authenticated
  using (bucket_id in ('fotos', 'modelos') and (select public.es_staff()));

-- Avatares: cada usuario solo en su carpeta avatares/<su id>/ -------
create policy "storage: cada quien sube su avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "storage: cada quien reemplaza su avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "storage: cada quien borra su avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------
-- Tiempo real: lo que el admin publica en la web aparece en la app
-- (Supabase Realtime respeta las políticas RLS de cada usuario).
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime
      add table public.lugares, public.lugar_fotos, public.eventos, public.categorias;
  end if;
end;
$$;
