# Sprint 2: CRUD en el panel y catálogo en la app

Este sprint llena el panel de administración con el manejo de lugares, eventos y usuarios, y le da a la app móvil su catálogo, el detalle de lugares y eventos, y el perfil.

## Qué se hizo

### App móvil

| Pantalla | Archivo | Qué hace |
|---|---|---|
| Pestañas | `app/src/app/(app)/(tabs)/_layout.tsx` | Barra inferior con Catálogo, Mapa, Escanear y Perfil. Mapa y Escanear son marcadores para el Sprint 3 |
| Catálogo | `(tabs)/index.tsx` | Lista con portada, búsqueda (con espera de 300 ms), filtro por categoría y corazón de favorito. Se actualiza en tiempo real y permite recargar deslizando. Muestra estados de cargando, vacío y error |
| Detalle de lugar | `lugar/[id].tsx` | Galería de fotos, edificio y piso, favorito y registro de la visita con su origen. "Ver en AR" aparece solo si el lugar tiene modelo 3D, y tanto ese botón como "Ver en el mapa" avisan por ahora que estarán disponibles pronto |
| Perfil | `(tabs)/perfil.tsx` | Nombre, usuario y rol, favoritos, historial de visitas (últimas 20), próximos eventos (10) y cerrar sesión, que antes desactiva las notificaciones |
| Detalle de evento | `evento/[id].tsx` | Imagen, título, inicio, fin, lugar y descripción del evento, con insignia "Borrador" si no está publicado |

![Catálogo](img/app-catalogo.jpeg)
![Detalle de lugar](img/app-detalle-lugar.jpeg)
![Perfil](img/app-perfil.jpeg)
![Detalle de evento](img/app-detalle-evento.jpeg)

### Panel web

| Página | Archivo | Qué hace |
|---|---|---|
| Lista de lugares | `web/src/paginas/Lugares.tsx` | Búsqueda, filtro por estado y por categoría, insignia "Borrador", y acciones de editar, publicar u ocultar y borrar (con confirmación) según el rol. Se actualiza en tiempo real |
| Formulario de lugar | `LugarFormulario.tsx` | Crea y edita lugares con las mismas validaciones que la base de datos. Muestra el `codigo_qr` |
| Fotos y modelo 3D | `LugarMedios.tsx` | Portada, galería y modelo `.glb` del lugar |
| Eventos | `Eventos.tsx`, `EventoFormulario.tsx` | Lista (con pasados y borradores, en tiempo real) y formulario con título, descripción, lugar, inicio, fin e imagen. El admin puede publicar u ocultar, borrar con confirmación y pulsar **Notificar** (solo en eventos publicados): muestra cuántas notificaciones se enviaron, cuántas fallaron y la fecha de la última |
| Usuarios | `Usuarios.tsx` | Tabla con correo, nombre, rol y último acceso, y un selector de rol (solo admin). El selector se desactiva en la fila propia |

![Lista de lugares](img/panel-lugares.jpeg)
![Formulario de lugar](img/panel-lugar-formulario.jpeg)
![Fotos y modelo 3D](img/panel-lugar-medios.jpeg)
![Eventos](img/panel-eventos.jpeg)
![Usuarios](img/panel-usuarios.jpeg)

## Funciones de `api` que se usan

| Función | Dónde |
|---|---|
| `api.lugares.listar`, `obtener`, `suscribirse` | Catálogo, detalle y lista del panel |
| `api.lugares.crear`, `actualizar` | Formulario de lugar |
| `api.categorias.listar` | Filtros y formulario de lugar |
| `api.favoritos.ids`, `alternar`, `listar` | Catálogo, detalle y perfil |
| `api.visitas.registrar`, `historial` | Detalle de lugar y perfil |
| `api.lugares.publicar`, `eliminar`, `agregarFoto`, `eliminarFoto` | Lista del panel y fotos |
| `api.eventos.proximos`, `obtener` | Perfil, detalle de evento y panel |
| `api.eventos.crear`, `actualizar`, `publicar`, `eliminar`, `notificar`, `suscribirse` | Eventos del panel |
| `api.archivos.subirFotoLugar`, `subirModelo`, `subirFotoEvento`, `eliminarPorUrl` | Fotos, imagen de evento y modelo 3D |
| `api.usuarios.listar`, `cambiarRol` | Página de usuarios |

Ninguna pantalla llama a `supabase.from` directamente: todo pasa por `api`.

## Decisiones

- **Los lugares nuevos nacen como borrador.** Solo un admin puede publicarlos. Si quien crea el lugar es guía, el formulario se lo avisa.
- **Los permisos del panel solo ocultan botones.** La seguridad real está en las políticas RLS de la base de datos.
- **Al quitar una foto se borra también el archivo** de Storage, salvo que otra parte del lugar lo siga usando (por ejemplo, la portada).
- **Las fotos y los modelos se suben con un nombre único** (marca de tiempo más nombre original), para que subir un archivo con el mismo nombre no pise al anterior.
- **Los eventos de un guía también quedan como borrador**, igual que los lugares.
- **El corazón de favorito es un botón aparte** de la tarjeta, para evitar botones anidados en la versión web.

## Cómo probarlo

1. Sigue [instalacion.md](instalacion.md) y [guia-equipos.md](guia-equipos.md) para el `.env` y `npm install`.
2. Panel: `npm run web`, entra como admin, crea un lugar, súbele portada, fotos y un `.glb`, y publícalo.
3. App: `npm run app` (desde `app/` si usas Expo directamente), escanea el QR con Expo Go y revisa que el lugar publicado aparezca en el catálogo.
4. Marca favoritos, abre un lugar y revisa el perfil: debe mostrar favoritos, historial y eventos próximos.

## Limitaciones conocidas

- "Ver en AR" y "Ver en el mapa" son marcadores: los resuelven los Sprints 3 y 4.
- Las notificaciones push no funcionan en Expo Go en Android; requieren el APK. Por eso, al pulsar **Notificar** probando con Expo Go, es normal ver 0 enviados.
- No hay avatar de perfil, CRUD de categorías ni vista previa del modelo 3D en el panel.
