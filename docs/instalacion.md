# Instalación del backend (Supabase)

Esta guía la sigue **una sola persona**, el responsable del Sprint 1. Al terminar, comparte con el equipo la **URL del proyecto** y la **clave publicable**. La clave secreta no se comparte.

Tiempo aproximado: 20 minutos.

---

## 1. Crear el proyecto

1. Entra a [supabase.com](https://supabase.com) y abre **New project**.
2. Nombre: `guia-campus`. Región: la más cercana que aparezca (por ejemplo, *East US*).
3. Escribe una contraseña para la base de datos y **guárdala**. Solo la necesitarás si usas la CLI.
4. Espera un par de minutos a que el proyecto termine de crearse.

## 2. Crear las tablas, las reglas y los buckets

Abre **SQL Editor** en el menú izquierdo. Para cada archivo, en este orden:

| Orden | Archivo | Qué hace |
|---|---|---|
| 1 | `supabase/migrations/20261125000001_esquema.sql` | Tablas, tipos e índices |
| 2 | `supabase/migrations/20261125000002_funciones_y_seguridad.sql` | Roles, funciones y reglas RLS |
| 3 | `supabase/migrations/20261125000003_storage_y_realtime.sql` | Buckets de archivos y tiempo real |
| 4 | `supabase/seed.sql` | 10 lugares, 5 categorías y 3 eventos de ejemplo |

1. Abre una consulta nueva (**New query**).
2. Copia todo el contenido del archivo y pégalo.
3. Presiona **Run**. Debe decir *Success*.

Si un archivo da error, **no sigas con el siguiente**: copia el mensaje y revísalo antes.

> **Alternativa con la CLI** (no necesita Docker):
> ```bash
> npx supabase login
> npx supabase link --project-ref TU_PROJECT_REF
> npx supabase db push
> ```
> El `project-ref` es la parte de la URL antes de `.supabase.co`. Después corre `seed.sql` en el SQL Editor.

## 3. Comprobar los permisos

En una consulta nueva del SQL Editor pega `supabase/pruebas/pruebas_permisos.sql` y presiona **Run**.

La primera fila debe decir **57 de 57 pruebas pasaron** con resultado **OK**. Si alguna dice FALLO, la columna *detalle* explica por qué.

La prueba crea usuarios y datos temporales y los borra al terminar. Puedes correrla cuantas veces quieras, por ejemplo después de cada migración nueva.

## 4. Configurar la autenticación

En **Authentication**:

1. **Sign In / Providers → Email**: desactiva **Confirm email** para la demo. El correo gratuito de Supabase solo permite enviar unos pocos correos por hora, y con la confirmación activa los registros se atoran. Antes de una entrega real se puede volver a activar con un servicio de correo propio.
2. **URL Configuration**:
   - **Site URL**: `http://localhost:5173` (cámbiala por la dirección del panel cuando lo publiquen).
   - **Redirect URLs**: agrega `http://localhost:5173/restablecer`. Es la página a la que lleva el enlace de “olvidé mi contraseña”.

## 5. Copiar las claves

En **Project Settings → API Keys**:

| Dato | Dónde va | ¿Se comparte? |
|---|---|---|
| **Project URL** | `app/.env`, `web/.env` y `.env` de la raíz | Sí, con el equipo |
| **Publishable key** (`sb_publishable_…`) | `app/.env` y `web/.env` | Sí, con el equipo |
| **Secret key** (`sb_secret_…`) | Solo en `.env` de la raíz, para el script | **No**. Nunca en la app, la web ni GitHub |

Si en lugar de esas claves ves `anon` y `service_role`, también funcionan: `anon` hace el papel de la publicable y `service_role` el de la secreta. Supabase dejará de usar las antiguas a finales de 2026, así que conviene crear las nuevas con **Create new API keys**.

## 6. Crear las cuentas de demostración

En la raíz del repositorio:

```bash
npm install
cp .env.example .env        # En PowerShell: Copy-Item .env.example .env
```

Abre `.env`, pega la URL y la **secret key**, y ejecuta:

```bash
npm run usuarios-demo
```

Se crean tres cuentas (admin, guía y visitante) con la contraseña `GuiaCampus2026!`. Si el script se vuelve a correr, no duplica las cuentas: solo restablece la contraseña.

## 7. Hacerte administrador con tu propia cuenta

1. Regístrate en la app o en el panel con tu correo.
2. En el SQL Editor ejecuta, con tu nombre de usuario:

```sql
update public.perfiles set rol = 'admin' where nombre_usuario = 'tu_usuario';
```

Desde ese momento puedes cambiar el rol de los demás desde el panel, cuando el Sprint 2 haga la sección de usuarios. Mientras tanto, usa el mismo comando con `'guia'` o `'admin'`.

## 8. Publicar la función de notificaciones

**Opción A, desde el navegador (más fácil):**

1. Abre **Edge Functions → Deploy a new function → Via editor**.
2. Nombre: `enviar-notificacion`.
3. Borra el código de ejemplo y pega el contenido de `supabase/functions/enviar-notificacion/index.ts`.
4. Presiona **Deploy**.
5. En la configuración de la función, desactiva **Verify JWT**. La función ya revisa por su cuenta que quien llama sea administrador.

**Opción B, con la CLI (sin Docker):**

```bash
npx supabase functions deploy enviar-notificacion --project-ref TU_PROJECT_REF --use-api
```

La CLI toma `verify_jwt = false` de `supabase/config.toml`.

## 9. Probar que todo funciona

1. Corre el panel con `npm run web` y entra con `admin@guia-campus.demo`. Debes ver 10 lugares publicados y 2 eventos próximos.
2. Entra al panel con `visitante@guia-campus.demo`. Debe decir **Sin acceso al panel**.
3. Corre la app con `npm run app`, ábrela en Expo Go y entra con la cuenta de visitante. Deben aparecer los 10 lugares.
4. Con la app abierta, cambia el nombre de un lugar desde **Table Editor → lugares** en Supabase. La app lo actualiza sola en unos segundos, sin recargar.

## 10. Cosas a tener en cuenta

- **Pausa por inactividad**: en el plan gratuito, el proyecto se pausa si pasa una semana sin usarse. Se reactiva desde el dashboard con **Restore project**. Ábrelo el día anterior a cada entrega.
- **Notificaciones push**: en Android, Expo Go ya no recibe notificaciones push. Para probarlas hace falta una *development build*:
  ```bash
  cd app
  npx expo install expo-dev-client
  npx eas-cli login
  npx eas-cli init              # vincula la app con un proyecto de Expo
  npx eas-cli build --profile development --platform android
  ```
  El resto de la app sí funciona en Expo Go. Para la demo final, `npx eas-cli build --profile preview --platform android` genera un APK que se instala como cualquier app (los perfiles ya están en `app/eas.json`).
- **Cambios a la base de datos**: nunca se edita una migración que ya se aplicó. Se crea un archivo nuevo en `supabase/migrations/` con fecha más reciente, se corre en el SQL Editor y se vuelve a correr `pruebas_permisos.sql`.
