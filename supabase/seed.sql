-- =====================================================================
-- Datos de prueba: categorías, 10 lugares y 3 eventos
-- =====================================================================
-- Cómo usarlo: Supabase > SQL Editor > pega este archivo > Run.
-- Se puede correr varias veces: borra los lugares y eventos de ejemplo y los
-- vuelve a crear (no toca usuarios ni lugares que ustedes hayan creado).
--
-- IMPORTANTE: los nombres y descripciones son de ejemplo.
-- Coordenadas (Sprint 3): el centro es la ubicación real de la UPIIT
-- (Plaza Bicentenario, Blvd. Guillermo Valle, Tlaxcala: 19.323142, -98.233699,
-- según el registro de escuelas de la SEP, CCT 29DPN0001E). Cada lugar está
-- repartido alrededor de ese punto y hay que AFINARLO en el campus: en la app,
-- entra como guía o admin, abre el lugar y pulsa "Usar mi ubicación para este
-- lugar" parado en su entrada. También se pueden editar en el panel.
-- Si ya cargaron este seed antes, usen coordenadas_campus.sql: mueve los
-- lugares de ejemplo sin borrarlos (conserva visitas y favoritos).
-- =====================================================================

delete from public.eventos where titulo like '[Ejemplo]%';
delete from public.lugares where codigo_qr like 'UPIIT-EJ-%';
insert into public.categorias (nombre, icono, color, orden) values
  ('Académico',         'school',          '#1E88E5', 1),
  ('Laboratorios',      'flask',           '#8E24AA', 2),
  ('Servicios',         'room-service',    '#F4511E', 3),
  ('Cultura y deporte', 'basketball',      '#43A047', 4),
  ('Áreas comunes',     'tree',            '#00897B', 5)
on conflict (nombre) do update
  set icono = excluded.icono, color = excluded.color, orden = excluded.orden;

-- Modelo 3D de ejemplo (público) para que el equipo de AR pueda probar
-- antes de tener los modelos propios del campus.
with c as (select id, nombre from public.categorias)
insert into public.lugares
  (nombre, descripcion, categoria_id, latitud, longitud, edificio, piso,
   modelo_url, codigo_qr, publicado, orden)
values
  ('Entrada principal',
   'Punto de inicio del recorrido. Aquí se registran los visitantes y se entrega el mapa del campus.',
   (select id from c where nombre = 'Áreas comunes'), 19.323026, -98.233807, null, 'Planta baja',
   'https://modelviewer.dev/shared-assets/models/Astronaut.glb', 'UPIIT-EJ-ENTRADA', true, 1),
  ('Lobby',
   'Vestíbulo principal. Se usa para exposiciones y para la feria de ciencias.',
   (select id from c where nombre = 'Áreas comunes'), 19.323146, -98.233657, 'Edificio principal', 'Planta baja',
   null, 'UPIIT-EJ-LOBBY', true, 2),
  ('Domo',
   'Espacio techado para eventos, ceremonias y actividades deportivas.',
   (select id from c where nombre = 'Cultura y deporte'), 19.323376, -98.233407, null, null,
   null, 'UPIIT-EJ-DOMO', true, 3),
  ('Biblioteca',
   'Consulta de libros, revistas y bases de datos. Cuenta con área de estudio en silencio.',
   (select id from c where nombre = 'Académico'), 19.322926, -98.233507, 'Edificio principal', 'Primer piso',
   null, 'UPIIT-EJ-BIBLIOTECA', true, 4),
  ('Laboratorio de cómputo',
   'Equipos para programación, ciencia de datos y diseño asistido por computadora.',
   (select id from c where nombre = 'Laboratorios'), 19.322826, -98.233757, 'Edificio de laboratorios', 'Planta baja',
   'https://modelviewer.dev/shared-assets/models/NeilArmstrong.glb', 'UPIIT-EJ-LABCOMPUTO', true, 5),
  ('Laboratorio de electrónica',
   'Prácticas de circuitos, sistemas embebidos y robótica.',
   (select id from c where nombre = 'Laboratorios'), 19.322746, -98.233927, 'Edificio de laboratorios', 'Primer piso',
   null, 'UPIIT-EJ-LABELECTRONICA', true, 6),
  ('Aulas',
   'Salones de clase de las distintas carreras.',
   (select id from c where nombre = 'Académico'), 19.323246, -98.234007, 'Edificio de aulas', null,
   null, 'UPIIT-EJ-AULAS', true, 7),
  ('Servicios escolares',
   'Trámites de inscripción, constancias, credenciales y becas.',
   (select id from c where nombre = 'Servicios'), 19.323076, -98.233457, 'Edificio principal', 'Planta baja',
   null, 'UPIIT-EJ-ESCOLARES', true, 8),
  ('Cafetería',
   'Alimentos y bebidas. Zona de mesas para comer y convivir.',
   (select id from c where nombre = 'Servicios'), 19.323476, -98.233857, null, null,
   null, 'UPIIT-EJ-CAFETERIA', true, 9),
  ('Áreas verdes',
   'Jardines para descansar entre clases.',
   (select id from c where nombre = 'Áreas comunes'), 19.323576, -98.233607, null, null,
   null, 'UPIIT-EJ-JARDIN', true, 10);

insert into public.eventos (titulo, descripcion, lugar_id, inicio, fin, publicado) values
  ('[Ejemplo] Feria de ciencias',
   'Exposición de proyectos de los estudiantes.',
   (select id from public.lugares where codigo_qr = 'UPIIT-EJ-LOBBY'),
   date_trunc('day', now()) + interval '7 days 10 hours',
   date_trunc('day', now()) + interval '7 days 15 hours', true),
  ('[Ejemplo] Torneo de básquetbol',
   'Final del torneo interno.',
   (select id from public.lugares where codigo_qr = 'UPIIT-EJ-DOMO'),
   date_trunc('day', now()) + interval '3 days 12 hours',
   date_trunc('day', now()) + interval '3 days 14 hours', true),
  ('[Ejemplo] Taller de realidad aumentada (borrador)',
   'Evento sin publicar: solo lo ven guías y administradores.',
   (select id from public.lugares where codigo_qr = 'UPIIT-EJ-LABCOMPUTO'),
   date_trunc('day', now()) + interval '10 days 9 hours', null, false);

select 'Listo: ' || (select count(*) from public.lugares where codigo_qr like 'UPIIT-EJ-%')
       || ' lugares y ' || (select count(*) from public.eventos where titulo like '[Ejemplo]%')
       || ' eventos de ejemplo' as resultado;
