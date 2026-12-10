-- =====================================================================
-- Coordenadas del campus (Sprint 3)
-- =====================================================================
-- Mueve los 10 lugares de ejemplo del seed a la ubicación real de la UPIIT
-- (Plaza Bicentenario, Blvd. Guillermo Valle, Tlaxcala). A diferencia de
-- volver a correr seed.sql, NO borra los lugares: conserva sus fotos,
-- favoritos, visitas y códigos QR ya impresos.
--
-- Cómo usarlo: Supabase > SQL Editor > pega este archivo > Run.
--
-- Centro del campus: 19.323142, -98.233699 (registro de escuelas de la SEP,
-- CCT 29DPN0001E). Los lugares quedan repartidos alrededor del centro y hay
-- que afinarlos en el campus con el botón "Usar mi ubicación para este lugar"
-- (detalle del lugar en la app, cuenta de guía o admin) o desde el panel.
-- =====================================================================

update public.lugares as l
set latitud = c.latitud,
    longitud = c.longitud
from (values
  ('UPIIT-EJ-ENTRADA', 19.323026, -98.233807),
  ('UPIIT-EJ-LOBBY', 19.323146, -98.233657),
  ('UPIIT-EJ-DOMO', 19.323376, -98.233407),
  ('UPIIT-EJ-BIBLIOTECA', 19.322926, -98.233507),
  ('UPIIT-EJ-LABCOMPUTO', 19.322826, -98.233757),
  ('UPIIT-EJ-LABELECTRONICA', 19.322746, -98.233927),
  ('UPIIT-EJ-AULAS', 19.323246, -98.234007),
  ('UPIIT-EJ-ESCOLARES', 19.323076, -98.233457),
  ('UPIIT-EJ-CAFETERIA', 19.323476, -98.233857),
  ('UPIIT-EJ-JARDIN', 19.323576, -98.233607)
) as c (codigo_qr, latitud, longitud)
where l.codigo_qr = c.codigo_qr;

select nombre, latitud, longitud
from public.lugares
where codigo_qr like 'UPIIT-EJ-%'
order by orden;
