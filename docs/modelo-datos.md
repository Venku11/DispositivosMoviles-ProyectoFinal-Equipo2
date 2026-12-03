# Modelo de datos

Todo vive en el esquema `public` de Supabase (Postgres). Los usuarios y contraseñas los guarda Supabase Auth en `auth.users`; nosotros solo guardamos el **perfil**.

## Diagrama

```mermaid
erDiagram
    AUTH_USERS ||--|| PERFILES : "1 a 1 (se crea solo)"
    PERFILES ||--o{ FAVORITOS : guarda
    PERFILES ||--o{ VISITAS : hace
    PERFILES ||--o{ DISPOSITIVOS : registra
    CATEGORIAS ||--o{ LUGARES : agrupa
    LUGARES ||--o{ LUGAR_FOTOS : tiene
    LUGARES ||--o{ FAVORITOS : ""
    LUGARES ||--o{ VISITAS : ""
    LUGARES ||--o{ EVENTOS : "sede de"

    PERFILES {
        uuid id PK
        text nombre_usuario UK
        text nombre_completo
        text avatar_url
        rol_usuario rol
    }
    CATEGORIAS {
        smallint id PK
        text nombre UK
        text icono
        text color
        int orden
    }
    LUGARES {
        uuid id PK
        text nombre
        text descripcion
        smallint categoria_id FK
        float latitud
        float longitud
        text edificio
        text piso
        text foto_portada_url
        text modelo_url
        real modelo_escala
        text codigo_qr UK
        bool publicado
        int orden
        uuid creado_por FK
    }
    LUGAR_FOTOS {
        uuid id PK
        uuid lugar_id FK
        text url
        text descripcion
        int orden
    }
    EVENTOS {
        uuid id PK
        text titulo
        text descripcion
        uuid lugar_id FK
        timestamptz inicio
        timestamptz fin
        text imagen_url
        bool publicado
        timestamptz notificado_en
    }
    FAVORITOS {
        uuid usuario_id PK
        uuid lugar_id PK
    }
    VISITAS {
        bigint id PK
        uuid usuario_id FK
        uuid lugar_id FK
        origen_visita origen
        timestamptz creado_en
    }
    DISPOSITIVOS {
        text token PK
        uuid usuario_id FK
        text plataforma
    }
```

## Tablas

Todas las tablas tienen `creado_en`. Las que se editan tienen además `actualizado_en`, que se actualiza solo.

### `perfiles`
Uno por usuario. **Se crea automáticamente al registrarse** (trigger `al_crear_usuario`), con los datos que la app manda en el registro.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | Mismo id que en `auth.users` |
| `nombre_usuario` | text, único | 3 a 30 caracteres: `a-z`, `0-9`, `_` y `.`. Si ya existe, se le agrega `_1`, `_2`… |
| `nombre_completo` | text | Opcional |
| `avatar_url` | text | URL del bucket `avatares` |
| `rol` | `visitante` \| `guia` \| `admin` | Siempre empieza en `visitante`. Solo un admin lo cambia |

### `categorias`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | smallint | Autonumérico |
| `nombre` | text, único | |
| `icono` | text | Nombre de ícono de [MaterialCommunityIcons](https://icons.expo.fyi) |
| `color` | text | Hexadecimal, `#RRGGBB` |
| `orden` | int | Para ordenar en la app |

### `lugares`
Cada punto del recorrido (un edificio, un laboratorio, una pieza).

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `nombre` | text | 2 a 120 caracteres |
| `descripcion` | text | Texto largo de la ficha |
| `categoria_id` | smallint | Opcional |
| `latitud`, `longitud` | double | Obligatorias, para el mapa |
| `edificio`, `piso` | text | Opcionales |
| `foto_portada_url` | text | Foto principal (bucket `fotos`) |
| `modelo_url` | text | Modelo 3D `.glb` para la realidad aumentada (bucket `modelos`) |
| `modelo_escala` | real | Escala del modelo en AR. 1 = tamaño original |
| `codigo_qr` | text, único | **Texto que va dentro del QR impreso**. Se genera solo (`UPIIT-3F9A1C2B`) |
| `publicado` | bool | Los visitantes solo ven los publicados |
| `orden` | int | Orden en el catálogo y en el recorrido |
| `creado_por` | uuid | Quién lo creó (lo pone la base de datos) |

### `lugar_fotos`
Galería de cada lugar: `lugar_id`, `url`, `descripcion`, `orden`. Se borran solas al borrar el lugar.

### `eventos`
| Columna | Tipo | Notas |
|---|---|---|
| `titulo`, `descripcion` | text | |
| `lugar_id` | uuid | Dónde ocurre (opcional) |
| `inicio`, `fin` | timestamptz | `fin` es opcional y debe ser mayor o igual a `inicio` |
| `imagen_url` | text | Bucket `fotos` |
| `publicado` | bool | Solo un admin publica |
| `notificado_en` | timestamptz | Cuándo se mandó la notificación push. Lo llena la Edge Function |

### `favoritos`
Llave primaria `(usuario_id, lugar_id)`: un lugar no puede quedar dos veces en favoritos.

### `visitas`
Historial del usuario y fuente de las estadísticas. **No se inserta directamente**: se usa `api.visitas.registrar(lugarId, origen)`, que llama a la función `registrar_visita`.

- `origen`: `qr`, `mapa`, `catalogo` o `ar`. Indica desde dónde se abrió el lugar.
- Una visita del mismo usuario al mismo lugar se cuenta como máximo una vez cada 30 minutos.

### `dispositivos`
Tokens de Expo para notificaciones push. Se escriben con `api.dispositivos.registrar()`. Si otro usuario inicia sesión en el mismo celular, el token pasa a su cuenta.

## Funciones en la base de datos

| Función | Quién | Para qué |
|---|---|---|
| `nombre_usuario_disponible(texto)` | Cualquiera | Validar el formulario de registro |
| `registrar_visita(lugar, origen)` | Con sesión | Guardar una visita |
| `registrar_dispositivo(token, plataforma)` | Con sesión | Guardar el token de notificaciones |
| `estadisticas_resumen()` | Admin | Totales para el inicio del panel |
| `estadisticas_lugares(desde, hasta)` | Admin | Lugares del más al menos visitado |
| `estadisticas_por_dia(dias)` | Admin | Una fila por día, incluidos los días sin visitas |
| `usuarios_admin()` | Admin | Lista de usuarios con correo y último acceso |
| `rol_actual()`, `es_staff()`, `es_admin()` | Interno | Las usan las reglas de seguridad |

Las estadísticas agrupan los días con la hora de la Ciudad de México.

## Archivos (Storage)

| Bucket | Límite | Tipos permitidos | Ruta |
|---|---|---|---|
| `fotos` | 5 MB | jpg, png, webp | `lugares/<lugar_id>/<archivo>` o `eventos/<evento_id>/<archivo>` |
| `modelos` | 25 MB | `.glb` (y `.usdz` para iOS) | `lugares/<lugar_id>/<archivo>.glb` |
| `avatares` | 2 MB | jpg, png, webp | `<usuario_id>/<archivo>` |

Los tres son públicos para lectura: cualquiera con la URL puede ver el archivo, lo que permite que la realidad aumentada web (`<model-viewer>`) cargue los modelos sin sesión. Las funciones `api.archivos.subir…` ya arman las rutas correctas.

**Recomendación para los modelos 3D:** menos de 10 MB para que carguen rápido en el celular. En Blender: *File → Export → glTF 2.0*, formato *glTF Binary (.glb)*, con compresión Draco activada.

## Tiempo real

Las tablas `lugares`, `lugar_fotos`, `eventos` y `categorias` envían sus cambios en tiempo real. Cada usuario solo recibe los cambios que sus permisos le dejan ver. Ver `api.lugares.suscribirse()` en [api.md](api.md).
