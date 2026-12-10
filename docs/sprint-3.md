# Sprint 3: QR, mapa y estadísticas

Este sprint conecta el recorrido físico con la app: cada lugar tiene un código QR impreso que la app escanea, un mapa del campus con todos los lugares y, en el panel, las estadísticas de visitas para el administrador.

No se cambió la base de datos: todo usa funciones que ya existían en `api` (Sprint 1).

## Qué se hizo

### App móvil

| Pantalla | Archivo | Qué hace |
|---|---|---|
| Escanear | `app/src/app/(app)/(tabs)/escanear.tsx` | Cámara con `expo-camera` que solo lee QR. Busca el lugar con `api.lugares.porCodigoQR` y abre su detalle con origen `qr`. Si el código no es de la guía, lo avisa y deja escanear otro. Pide el permiso de cámara (o manda a la configuración si está bloqueado) y permite escribir el código a mano |
| Mapa | `app/src/app/(app)/(tabs)/mapa.tsx` | Mapa con `react-native-maps`: un marcador por lugar con el color de su categoría, filtro por categoría, tarjeta del lugar elegido con **Ver detalle** (origen `mapa`) y **Cómo llegar** (Google Maps a pie). Botón para ir a la ubicación del usuario. Se actualiza en tiempo real |
| Mapa (componente) | `app/src/componentes/MapaCampus.tsx` y `MapaCampus.web.tsx` | La versión nativa usa `react-native-maps`; la versión web (que no tiene mapa nativo) muestra OpenStreetMap y una lista de lugares |
| Detalle de lugar | `app/src/app/(app)/lugar/[id].tsx` | **Ver en el mapa** ya funciona: regresa a la pestaña Mapa con el lugar seleccionado. Para guías y admins aparece **Usar mi ubicación para este lugar**, que guarda la posición GPS actual como coordenadas del lugar |
| Datos del campus | `app/src/lib/campus.ts` | Centro del campus, tipos del mapa y enlace de "Cómo llegar" |

### Panel web

| Página | Archivo | Qué hace |
|---|---|---|
| Códigos QR | `web/src/paginas/CodigosQR.tsx` | Genera el QR de cada lugar (contenido: `lugar.codigo_qr`). Búsqueda, filtro por estado, selección de cuáles imprimir, tres tamaños (4, 6 y 9 cm) e impresión directa: solo salen las tarjetas elegidas, con nombre, instrucción y código. **Descargar PNG** baja una imagen de 1000 px con el nombre y el código. Guías y admins |
| QR en el formulario | `web/src/paginas/LugarFormulario.tsx` | Al editar un lugar se ve su QR y un botón **Imprimir o descargar** que abre la página anterior con ese lugar seleccionado |
| Estadísticas | `web/src/paginas/Estadisticas.tsx` | Solo admin. Resumen general (visitas totales, de hoy, visitantes de 30 días, lugares, borradores, eventos), visitas por origen y usuarios por rol. Con el selector de periodo (7, 30 o 90 días): gráfica de visitas por día con detalle al pasar el mouse (y como tabla) y la tabla de lugares más visitados, que se puede **exportar a CSV**. Se vuelve a pedir cada minuto y con el botón **Actualizar** |
| Componente QR | `web/src/componentes/CodigoQR.tsx` | Dibuja el QR con `qrcode.react` (corrección de errores nivel Q, aguanta ~25 % del código dañado) y genera el PNG |

### Coordenadas del campus

- El centro del mapa es la ubicación real de la UPIIT: Plaza Bicentenario, Blvd. Guillermo Valle, Tlaxcala (**19.323142, -98.233699**, según el registro de escuelas de la SEP, CCT 29DPN0001E).
- `supabase/seed.sql` ya pone los 10 lugares de ejemplo alrededor de ese punto.
- `supabase/coordenadas_campus.sql` hace lo mismo en una base que ya tiene los datos de ejemplo, **sin borrarlos** (conserva visitas, favoritos y los QR ya impresos).
- La posición de cada edificio es aproximada: hay que afinarla en el campus (ver abajo).

## Funciones de `api` que se usan

| Función | Dónde |
|---|---|
| `api.lugares.porCodigoQR` | Escáner |
| `api.lugares.listar`, `suscribirse` | Mapa y página de códigos QR |
| `api.lugares.actualizar` | "Usar mi ubicación para este lugar" |
| `api.categorias.listar` | Colores y filtro del mapa |
| `api.visitas.registrar(id, 'qr' \| 'mapa')` | Detalle de lugar, con el origen que le pasan el escáner y el mapa |
| `api.estadisticas.resumen`, `porDia`, `lugares` | Estadísticas |

Ninguna pantalla llama a `supabase.from` directamente.

## Dependencias nuevas

| Paquete | Dónde | Para qué |
|---|---|---|
| `expo-camera` | app | Cámara y lector de QR (incluido en Expo Go) |
| `expo-location` | app | Ubicación del usuario en el mapa y herramienta de coordenadas |
| `react-native-maps` | app | Mapa (incluido en Expo Go) |
| `qrcode.react` | panel | Dibujar los códigos QR |

Los permisos de cámara y ubicación (con su texto en español) y el plugin del mapa están en `app/app.json`.

## Decisiones

- **La visita la registra el detalle, no el escáner ni el mapa.** El escáner y el mapa abren `lugar/[id]` con `origen: 'qr'` u `origen: 'mapa'`, y el detalle llama a `api.visitas.registrar(id, origen)` una sola vez. Así no se registra dos veces y las estadísticas por origen salen bien.
- **El QR contiene solo el código** (`UPIIT-3F9A1C2B`), como pide la guía de equipos. `porCodigoQR` también acepta enlaces que terminen en el código.
- **La cámara solo está activa en su pestaña**: se desmonta al cambiar de pestaña (solo puede haber una cámara a la vez) y, al regresar del detalle, ignora unos segundos el mismo código para no volver a abrirlo solo.
- **El mapa no pide la ubicación al abrirlo**: la pide hasta que se pulsa el botón de ubicación. Si ya estaba concedida, muestra el punto azul.
- **Las estadísticas no usan tiempo real** porque la tabla `visitas` no está publicada en Realtime (y no hace falta cambiar la base). La página se vuelve a pedir cada minuto mientras está visible.
- **El periodo solo afecta a lo que está debajo del selector**: el resumen general y las visitas por origen son históricos porque así los da `estadisticas_resumen()`.
- **Gráficas sin librerías**: SVG hecho a mano con los colores del panel, en modo claro y oscuro, con tooltip, foco con teclado y vista de tabla.
- **El CSV evita fórmulas**: si un nombre empieza con `=`, `+`, `-` o `@`, se le antepone `'` para que Excel no lo ejecute.

## Cómo probarlo

1. En la raíz: `npm install` (instala `expo-camera`, `expo-location`, `react-native-maps` y `qrcode.react`). Si Expo avisa versiones incompatibles: `cd app && npx expo install --fix`.
2. Si su base ya tenía el seed: corran `supabase/coordenadas_campus.sql` en el SQL Editor. Si es nueva, basta con `seed.sql`.
3. **Panel** (`npm run web`), como admin:
   - Abre **Códigos QR**, deja seleccionados dos o tres lugares e imprime (o guarda como PDF). Prueba **Descargar PNG**.
   - Abre **Estadísticas**: al principio todo puede estar en cero.
4. **App** (`npm run app`, Expo Go):
   - Pestaña **Escanear**: acepta el permiso y apunta a un QR impreso o en la pantalla de la computadora. Debe abrir el lugar. Prueba también un QR cualquiera (debe decir "Código no reconocido") y escribir un código a mano.
   - Pestaña **Mapa**: toca un marcador, luego **Ver detalle**. Filtra por categoría. Pulsa el botón de ubicación.
   - En un detalle abierto desde el catálogo, pulsa **Ver en el mapa**.
5. Regresa a **Estadísticas** y pulsa **Actualizar**: deben aparecer las visitas, con su origen (Código QR, Mapa, Catálogo).
6. Con la cuenta de guía, el panel muestra **Códigos QR** pero no **Estadísticas**; con la de visitante, la app no muestra las herramientas del equipo en el detalle.

## Pendiente para afinar en el campus (10 minutos)

Las coordenadas de cada edificio son aproximadas. Para dejarlas exactas:

1. Entren a la app con la cuenta de **guía** o **admin** en un celular con GPS.
2. Párense en la entrada de cada lugar, abran su detalle y pulsen **Usar mi ubicación para este lugar**.
3. Si la precisión dice más de 15 m, esperen unos segundos al aire libre y repitan.

El cambio aparece en el mapa de todos al instante (tiempo real). También se pueden escribir las coordenadas en el formulario del panel.

## Limitaciones conocidas

- **APK (Sprint 4): el mapa de Android necesita una clave de Google Maps.** En Expo Go funciona sin clave. Para la *development build* o el APK, creen una clave en Google Cloud (habilitar "Maps SDK for Android"; Google pide registrar una cuenta de facturación, aunque el mapa en apps móviles normalmente no genera cobro), restrínjanla al paquete `mx.upiit.guiacampus` y péguenla en `app/app.json`, en el plugin `react-native-maps` (`androidGoogleMapsApiKey`, donde dice `PEGA_AQUI_LA_CLAVE_DE_GOOGLE_MAPS`). Sin una clave válida, el mapa del APK sale en gris o vacío.
- En la versión web de la app el mapa es OpenStreetMap con un solo marcador (el lugar elegido); el mapa completo es para Android e iOS.
- La cámara no funciona en emuladores sin cámara: usen la opción de escribir el código.
- Las coordenadas de los edificios son aproximadas hasta que se afinen en el campus.
- Faltan capturas de pantalla de este sprint en `docs/img/`.
