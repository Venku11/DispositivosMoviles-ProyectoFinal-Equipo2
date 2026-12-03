# Guía para los equipos

## Calendario

La fecha límite es el **10 de diciembre**. Los sprints avanzan en paralelo:

| Fechas | Qué se hace |
|---|---|
| 25 – 29 nov | **Sprint 1** listo. Mientras, los demás diseñan pantallas y empiezan los modelos 3D |
| 30 nov – 5 dic | **Sprints 2 y 3** en paralelo |
| 1 – 7 dic | **Sprint 4**: realidad aumentada con los modelos que ya estén listos |
| 8 – 9 dic | Unir todo, probar de punta a punta y ensayar |
| 10 dic | Entrega |

## Antes de empezar (todos)

1. Acepta la invitación al repositorio de GitHub y clónalo.
2. En la raíz, ejecuta `npm install`.
3. Pide al responsable del Sprint 1 la **URL** y la **clave publicable** de Supabase y crea `app/.env` y `web/.env` a partir de los `.env.example`.
4. Corre `npm run web` y `npm run app` y entra con las cuentas de demostración del README. Si ves los 10 lugares de ejemplo, ya estás conectado.
5. Lee [api.md](api.md): casi todo lo que vas a necesitar ya existe.

## Qué recibe cada sprint

### Sprint 2: CRUD en el panel y catálogo en la app

**Panel** (`web/src/paginas/`): reemplazar los marcadores `Pendiente` de **Lugares**, **Eventos** y **Usuarios**.
- Lugares: tabla con filtro publicados o borradores, formulario de crear y editar (nombre, descripción, categoría, latitud, longitud, edificio, piso), subir foto de portada, galería y modelo `.glb`. Botones **Publicar** y **Borrar** solo para admin (`puede.publicar(perfil)`).
- Eventos: lo mismo, más el botón **Notificar** (`api.eventos.notificar(id)`).
- Usuarios: tabla de `api.usuarios.listar()` con selector de rol.
- Mostrar `lugar.codigo_qr` en la ficha; el Sprint 3 genera la imagen del QR.

**App** (`app/src/app/(app)/`): cambiar el `Stack` por pestañas (`Tabs` de Expo Router), por ejemplo **Catálogo**, **Mapa**, **Escanear** y **Perfil**.
- Catálogo con búsqueda y filtro por categoría, detalle del lugar con galería, botón de favorito.
- Registrar la visita al abrir el detalle: `api.visitas.registrar(id, 'catalogo')`.
- Perfil: datos del usuario, favoritos, historial y cerrar sesión (llamar antes a `desactivarNotificaciones()`).

### Sprint 3: QR, mapa y estadísticas

- **Escanear QR** en la app con `expo-camera` → `api.lugares.porCodigoQR(data)` → `api.visitas.registrar(id, 'qr')`.
- **Generar e imprimir los QR** desde el panel: el contenido de cada QR es `lugar.codigo_qr`.
- **Mapa** en la app con `react-native-maps` usando `latitud` y `longitud`. Registrar con origen `'mapa'`.
- **Estadísticas** en el panel (sección ya protegida para admin): `api.estadisticas.resumen()`, `lugares()` y `porDia()`.
- Reemplazar las **coordenadas de ejemplo** de `seed.sql` por las reales del campus.

### Sprint 4: realidad aumentada y pulido

- Cada lugar tiene `modelo_url` y `modelo_escala`. Dos lugares de ejemplo ya traen un modelo público para probar.
- Registrar la visita con origen `'ar'`.
- Si eligen una opción con módulos nativos (ARCore, ViroReact), la app necesitará una *development build*; Expo Go ya no alcanza.
- Generar el APK final: `cd app && npx eas-cli build --profile preview --platform android`.

### Notificaciones (las integra el Sprint 2 o el 4)

- El backend y la Edge Function ya están listos. El panel solo llama a `api.eventos.notificar(id)`.
- La app ya registra el celular al entrar (`activarNotificaciones()`). Falta abrir el evento al tocar la notificación (`Notifications.addNotificationResponseReceivedListener`, leyendo `data.evento_id`).
- Requiere *development build* para probarse en Android.

## Reglas de trabajo

### Base de datos
- **Nunca edites una migración que ya está en `main`.** Crea una nueva en `supabase/migrations/` con fecha y hora más recientes (`AAAAMMDDhhmmss_descripcion.sql`).
- Avisa al responsable del Sprint 1 antes de aplicarla en Supabase.
- Si agregas o cambias columnas, actualiza `compartido/src/tipos.ts` y, si aplica, las funciones de `compartido/src/api.ts` **en el mismo Pull Request**.
- Después de cualquier cambio de permisos, corre `supabase/pruebas/pruebas_permisos.sql`.

### Claves
- En la app y en el panel solo va la **clave publicable**.
- Los archivos `.env` **no se suben** (ya están en `.gitignore`).

### Git
- Una rama por tarea: `sprint-2-catalogo`, `sprint-2-panel-lugares`, `sprint-3-qr`, `sprint-4-ar`…
- Commits pequeños y en español: `Agrega formulario de lugares`.
- Para integrar: Pull Request hacia `main`. Que lo revise alguien de otro equipo antes de unirlo.
- Antes de abrir el PR, corre `npm run typecheck` en la raíz: debe terminar sin errores.

### Código
- Usa `api` de `@guia/compartido`; no escribas `supabase.from(...)` en las pantallas.
- Muestra los errores con `e.message`: ya vienen en español.
- Pantallas de la app en `app/src/app/` (cada archivo es una ruta); componentes en `app/src/componentes/`.
- Páginas del panel en `web/src/paginas/`; se registran en `web/src/App.tsx`.
- Los colores de la app están en `app/src/componentes/tema.ts` y los del panel en `web/src/index.css`.

## Definición de “terminado”

Una tarea está terminada cuando:

1. Funciona con las tres cuentas de demostración (y lo que no deben ver, no lo ven).
2. `npm run typecheck` pasa sin errores.
3. Muestra un mensaje claro si no hay conexión o algo falla.
4. Está en `main` por medio de un Pull Request revisado.
