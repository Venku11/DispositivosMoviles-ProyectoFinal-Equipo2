-- =====================================================================
-- Lugares reales del campus (Sprint 4)
-- =====================================================================
-- Organiza el catálogo según la distribución real de la UPIIT:
--   1. Actualiza los 8 lugares de ejemplo que sí existen (piso, orden y,
--      en un caso, el nombre). Conservan su id, fotos, favoritos, visitas
--      y su código QR (UPIIT-EJ-…), así que los QR ya impresos siguen
--      sirviendo.
--   2. Agrega 16 lugares nuevos, ya publicados, con códigos QR fijos y
--      legibles (UPIIT-AUDITORIO, UPIIT-LABFISICA, …).
--   3. Opcional (comentado): borra Biblioteca y Cafetería y quita los
--      modelos 3D de prueba.
--
-- Cómo usarlo: Supabase > SQL Editor > pega este archivo > Run.
-- Lo corre Daniel (responsable de la base de datos).
--
-- Se puede correr más de una vez: los lugares nuevos se insertan solo si
-- su código QR no existe (on conflict do nothing) y las actualizaciones
-- dejan los mismos valores.
--
-- IMPORTANTE:
--   * NO vuelvan a correr seed.sql después de esto. Borra y recrea los
--     lugares UPIIT-EJ-… y desharía estos cambios (y sus visitas).
--   * Coordenadas: los lugares nuevos quedan en el centro del campus
--     (19.323142, -98.233699, el mismo de coordenadas_campus.sql). Hay que
--     AFINARLAS en el campus: en la app, con cuenta de guía o admin, abrir el
--     lugar y pulsar "Usar mi ubicación para este lugar" parado en su
--     entrada. También se pueden editar en el panel.
--   * Descripciones: son textos breves y genéricos. Revísenlos y ajústenlos
--     desde el panel (Lugares > editar).
--   * Los QR de los lugares nuevos se imprimen desde el panel (Códigos QR).
--   * Las categorías se buscan por nombre; si alguna no existe, el lugar
--     queda sin categoría (no falla).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Lugares que ya existían: piso, orden y nombre
-- ---------------------------------------------------------------------
update public.lugares as l
set nombre = coalesce(v.nombre, l.nombre),
    piso   = v.piso,
    orden  = v.orden
from (values
  ('UPIIT-EJ-JARDIN',         null::text,                  'Planta baja', 1),
  ('UPIIT-EJ-ENTRADA',        null,                        'Piso 1',      10),
  ('UPIIT-EJ-LOBBY',          null,                        'Piso 1',      11),
  ('UPIIT-EJ-AULAS',          null,                        'Piso 1',      12),
  ('UPIIT-EJ-LABELECTRONICA', null,                        'Piso 1',      18),
  ('UPIIT-EJ-DOMO',           null,                        'Piso 1',      23),
  ('UPIIT-EJ-LABCOMPUTO',     'Laboratorio de cómputo 1',  'Piso 2',      30),
  ('UPIIT-EJ-ESCOLARES',      null,                        'Piso 2',      33)
) as v (codigo_qr, nombre, piso, orden)
where l.codigo_qr = v.codigo_qr;

-- ---------------------------------------------------------------------
-- 2. Lugares nuevos (16), publicados
-- ---------------------------------------------------------------------
insert into public.lugares
  (nombre, descripcion, categoria_id, latitud, longitud, piso,
   codigo_qr, publicado, orden)
select v.nombre,
       v.descripcion,
       (select c.id from public.categorias c where c.nombre = v.categoria),
       19.323142,
       -98.233699,
       v.piso,
       v.codigo_qr,
       true,
       v.orden
from (values
  -- Planta baja
  ('Estacionamiento',
   'Estacionamiento del campus para estudiantes, personal y visitantes.',
   'Áreas comunes', 'Planta baja', 'UPIIT-ESTACIONAMIENTO', 2),

  -- Piso 1
  ('Patio de maniobras',
   'Patio de maniobras del campus.',
   'Áreas comunes', 'Piso 1', 'UPIIT-PATIOMANIOBRAS', 13),
  ('Entrada patio de maniobras',
   'Acceso al patio de maniobras.',
   'Áreas comunes', 'Piso 1', 'UPIIT-ENTRADAPATIO', 14),
  ('Baños abajo',
   'Sanitarios del piso 1.',
   'Servicios', 'Piso 1', 'UPIIT-BANOSABAJO', 15),
  ('Baños afuera',
   'Sanitarios exteriores.',
   'Servicios', 'Piso 1', 'UPIIT-BANOSAFUERA', 16),
  ('Auditorio',
   'Espacio para conferencias, presentaciones y ceremonias.',
   'Cultura y deporte', 'Piso 1', 'UPIIT-AUDITORIO', 17),
  ('Laboratorio de física',
   'Laboratorio para las prácticas de las asignaturas de física.',
   'Laboratorios', 'Piso 1', 'UPIIT-LABFISICA', 19),
  ('Laboratorio de biotecnología 1',
   'Laboratorio para las prácticas de biotecnología.',
   'Laboratorios', 'Piso 1', 'UPIIT-LABBIOTEC1', 20),
  ('Laboratorio de biotecnología 2',
   'Laboratorio para las prácticas de biotecnología.',
   'Laboratorios', 'Piso 1', 'UPIIT-LABBIOTEC2', 21),
  ('Ágora',
   'Espacio abierto de reunión y convivencia.',
   'Áreas comunes', 'Piso 1', 'UPIIT-AGORA', 22),

  -- Piso 2
  ('Laboratorio de cómputo 2',
   'Laboratorio de cómputo para clases y prácticas.',
   'Laboratorios', 'Piso 2', 'UPIIT-LABCOMPUTO2', 31),
  ('Laboratorio de cómputo 3',
   'Laboratorio de cómputo para clases y prácticas.',
   'Laboratorios', 'Piso 2', 'UPIIT-LABCOMPUTO3', 32),
  ('Baños arriba',
   'Sanitarios del piso 2.',
   'Servicios', 'Piso 2', 'UPIIT-BANOSARRIBA', 34),
  ('Oficinas',
   'Oficinas administrativas.',
   'Servicios', 'Piso 2', 'UPIIT-OFICINAS', 35),
  ('Dirección',
   'Dirección de la unidad académica.',
   'Servicios', 'Piso 2', 'UPIIT-DIRECCION', 36),
  ('Recursos materiales',
   'Departamento de recursos materiales.',
   'Servicios', 'Piso 2', 'UPIIT-RECMATERIALES', 37)
) as v (nombre, descripcion, categoria, piso, codigo_qr, orden)
on conflict (codigo_qr) do nothing;

-- ---------------------------------------------------------------------
-- 3. Opcional: quiten los dos guiones (--) del inicio de cada línea para usarlo
-- ---------------------------------------------------------------------

-- 3a. Borrar Biblioteca y Cafetería (no existen en el campus).
--     Si ya se borraron desde el panel, no hace nada.
--     Borra también sus fotos, favoritos y visitas; sus eventos quedan sin
--     lugar. NO se puede deshacer.
-- delete from public.lugares
-- where codigo_qr in ('UPIIT-EJ-BIBLIOTECA', 'UPIIT-EJ-CAFETERIA');

-- 3b. Quitar los modelos 3D de prueba (astronauta y Neil Armstrong), que no
--     representan al campus.
-- update public.lugares
-- set modelo_url = null
-- where codigo_qr in ('UPIIT-EJ-ENTRADA', 'UPIIT-EJ-LABCOMPUTO');

commit;

-- ---------------------------------------------------------------------
-- Comprobación: debe listar 24 lugares (26 si no se borraron Biblioteca
-- y Cafetería), ordenados por piso y orden.
-- ---------------------------------------------------------------------
select l.orden, l.nombre, l.piso, c.nombre as categoria, l.codigo_qr, l.publicado
from public.lugares l
left join public.categorias c on c.id = l.categoria_id
order by l.orden, l.nombre;
