-- =====================================================================
-- Permisos para service_role (clave secreta)
--
-- En proyectos nuevos de Supabase, las tablas creadas por SQL no reciben
-- permisos automáticos para los roles de la API si no se marcó la opción
-- "Grant API access to new tables automatically". service_role se salta
-- RLS, pero igual necesita GRANT sobre las tablas.
--
-- La usan: scripts/crear-usuarios-demo.mjs y la Edge Function
-- enviar-notificacion (actualiza eventos y borra tokens inválidos).
-- anon y authenticated NO cambian: siguen limitados por RLS y por los
-- grants de la migración 2.
-- =====================================================================

grant usage on schema public to service_role;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;
