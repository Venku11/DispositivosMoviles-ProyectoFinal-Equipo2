# Guía interactiva del campus UPIIT

Instrucciones para asistentes de IA (Claude u otros) que trabajen en este repositorio. Léelas completas antes de cambiar código.

## Qué es

Proyecto escolar en equipos (fecha límite: 10 de diciembre de 2026). Monorepo con npm workspaces:

- `app/`: React Native con Expo SDK 58 y Expo Router. Rutas en `app/src/app/`. Lee también `app/AGENTS.md`.
- `web/`: panel de administración con React + Vite + react-router-dom.
- `compartido/`: paquete `@guia/compartido` con los tipos de la base de datos (`tipos.ts`), la API (`api.ts`), los errores en español (`errores.ts`) y los permisos para la interfaz (`permisos.ts`).
- `supabase/`: migraciones SQL, pruebas de permisos, seed y Edge Function de notificaciones.

Documentación en `docs/`: `modelo-datos.md`, `permisos.md`, `api.md`, `guia-equipos.md`, `instalacion.md`.

## Reglas que no se rompen

1. **No edites migraciones existentes** en `supabase/migrations/`. Para cambiar la base de datos, crea una migración nueva con fecha más reciente.
2. **Toda tabla nueva lleva RLS** (`enable row level security`) y políticas explícitas, y sus pruebas en `supabase/pruebas/pruebas_permisos.sql`.
3. **Funciones `security definer`** siempre con `set search_path = ''` y nombres totalmente calificados (`public.tabla`).
4. **Nunca uses la clave secreta** (`sb_secret_…` o `service_role`) en `app/` ni en `web/`. Solo la clave publicable vía `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` o `VITE_SUPABASE_PUBLISHABLE_KEY`.
5. **Las pantallas usan `api`** (`app/src/lib/supabase.ts` o `web/src/lib/supabase.ts`), no `supabase.from(...)` directo. Si falta una función, agrégala en `compartido/src/api.ts`.
6. **Si cambias una tabla**, actualiza `compartido/src/tipos.ts` en el mismo cambio.
7. **La seguridad vive en la base de datos.** `puede.*` en la interfaz solo oculta botones; nunca lo trates como control de acceso.
8. **Registra visitas** con `api.visitas.registrar(id, origen)` usando el origen correcto: `catalogo`, `qr`, `mapa` o `ar`.
9. **Archivos**: usa `api.archivos.subir…`, que respeta las rutas `lugares/<id>/…`, `eventos/<id>/…` y `<usuario_id>/…` que exigen las políticas de Storage.
10. **En la app, instala paquetes con `npx expo install`**, no con `npm install`, para obtener versiones compatibles con el SDK.

## Roles

`visitante` (app), `guia` (crea y edita contenido; lo suyo nace como borrador) y `admin` (publica, borra, ve estadísticas, gestiona usuarios). Detalle en `docs/permisos.md`.

## Antes de terminar una tarea

- `npm run typecheck` en la raíz, sin errores.
- Si tocaste SQL: correr `supabase/pruebas/pruebas_permisos.sql` en el SQL Editor y que diga “N de N pruebas pasaron”.
- Textos de la interfaz y mensajes de error en español.

## Agentes de este repositorio

En `.claude/agents/` hay dos revisores. Úsalos antes de abrir un Pull Request:

- `guardian-del-esquema`: revisa que los cambios respeten el modelo de datos, los tipos y la API compartida.
- `revisor-de-seguridad`: revisa RLS, triggers, funciones, Storage y manejo de claves.
