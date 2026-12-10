# API compartida (`@guia/compartido`)

La app y el panel **no** escriben consultas a Supabase en cada pantalla: usan el objeto `api`, que ya tiene los tipos, las rutas de archivos y los mensajes de error en español.

```ts
// En la app
import { api } from '@/lib/supabase';
// En el panel
import { api } from '../lib/supabase';
```

Todas las funciones son `async` y, si algo falla, **lanzan un `ErrorGuia`** cuyo `message` ya se puede mostrar al usuario:

```ts
try {
  await api.lugares.publicar(id);
} catch (e) {
  setError((e as Error).message); // "Solo un administrador puede publicar u ocultar contenido"
}
```

Los tipos (`Lugar`, `LugarDetalle`, `Evento`, `Perfil`, `Rol`…) se importan de `@guia/compartido`.

---

## Sesión y perfil — `api.auth`

| Función | Devuelve | Notas |
|---|---|---|
| `registrar({ correo, contrasena, nombreUsuario, nombreCompleto })` | `{ necesitaConfirmarCorreo }` | Valida el nombre de usuario y que esté libre |
| `iniciarSesion(correo, contrasena)` | `Session` | |
| `cerrarSesion()` | — | |
| `recuperarContrasena(correo, urlRegreso?)` | — | Manda el correo con el enlace |
| `cambiarContrasena(nueva)` | — | Usado en `/restablecer` del panel |
| `sesionActual()` | `Session \| null` | |
| `perfilActual()` | `Perfil \| null` | Incluye el **rol** |
| `actualizarPerfil({ nombre_completo, nombre_usuario, avatar_url })` | `Perfil` | |
| `nombreUsuarioDisponible(nombre)` | `boolean` | |
| `alCambiarSesion(callback)` | función para dejar de escuchar | |

En las pantallas normalmente no hace falta llamar a `perfilActual()`: usa el contexto.

```tsx
const { sesion, perfil, cargando } = useSesion();
if (perfil?.rol === 'admin') { /* ... */ }
```

## Lugares — `api.lugares`

| Función | Quién | Devuelve |
|---|---|---|
| `listar({ categoriaId?, busqueda?, estado? })` | Todos | `Lugar[]` ordenados. `estado`: `'todos'`, `'publicados'` o `'borradores'` |
| `obtener(id)` | Todos | `LugarDetalle \| null` (con `categoria` y `fotos`) |
| `porCodigoQR(textoEscaneado)` | Todos | `LugarDetalle \| null` |
| `crear(datos)` | Guía, admin | `Lugar` (si lo crea un guía, queda como borrador) |
| `actualizar(id, cambios)` | Guía, admin | `Lugar` |
| `publicar(id, true \| false)` | Admin | `Lugar` |
| `eliminar(id)` | Admin | — |
| `agregarFoto(lugarId, url, descripcion?, orden?)` | Guía, admin | `LugarFoto` |
| `eliminarFoto(fotoId)` | Guía, admin | — |
| `suscribirse(callback)` | Todos | función para dejar de escuchar |

Un visitante solo recibe lugares publicados aunque pida `estado: 'todos'`: lo decide la base de datos.

### Catálogo con actualización en tiempo real (Sprint 2)

```tsx
const [lugares, setLugares] = useState<Lugar[]>([]);

useEffect(() => {
  const cargar = () => api.lugares.listar().then(setLugares);
  void cargar();
  return api.lugares.suscribirse(() => void cargar()); // se limpia sola al salir
}, []);
```

### Crear un lugar desde el panel (Sprint 2)

```ts
const lugar = await api.lugares.crear({
  nombre: 'Biblioteca',
  descripcion: '...',
  categoria_id: 4,
  latitud: 19.317,
  longitud: -98.2377,
});
// lugar.codigo_qr ya trae el texto para generar el QR, p. ej. "UPIIT-3F9A1C2B"
```

## Archivos — `api.archivos`

| Función | Bucket | Devuelve |
|---|---|---|
| `subirFotoLugar(lugarId, contenido, nombre?, tipo?)` | `fotos` | URL pública |
| `subirFotoEvento(eventoId, contenido, nombre?, tipo?)` | `fotos` | URL pública |
| `subirModelo(lugarId, contenido, nombre?)` | `modelos` | URL pública del `.glb` |
| `subirAvatar(contenido, tipo?)` | `avatares` | `Perfil` ya actualizado |
| `eliminarPorUrl(url)` | cualquiera | — |

Subir un archivo **no** lo liga al lugar: después guarda la URL.

**En el panel web** (`<input type="file">`):

```ts
const archivo = evento.target.files![0];
const url = await api.archivos.subirFotoLugar(lugar.id, archivo, archivo.name, archivo.type);
await api.lugares.actualizar(lugar.id, { foto_portada_url: url });

const urlModelo = await api.archivos.subirModelo(lugar.id, archivoGlb, archivoGlb.name);
await api.lugares.actualizar(lugar.id, { modelo_url: urlModelo });
```

**En la app** (con `expo-image-picker`):

```ts
const resultado = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
if (!resultado.canceled) {
  const foto = resultado.assets[0];
  const datos = await (await fetch(foto.uri)).arrayBuffer();
  await api.archivos.subirAvatar(datos, foto.mimeType ?? 'image/jpeg');
}
```

## Categorías — `api.categorias`

`listar()` para todos; `crear()`, `actualizar()` y `eliminar()` solo para admin.

## Favoritos — `api.favoritos`

| Función | Devuelve |
|---|---|
| `listar()` | `Lugar[]`, del más reciente al más antiguo |
| `ids()` | `Set<string>` para pintar el corazón en listas |
| `agregar(lugarId)` / `quitar(lugarId)` | — |
| `alternar(lugarId, esFavoritoAhora)` | nuevo estado (`boolean`) |

## Visitas e historial — `api.visitas`

| Función | Devuelve |
|---|---|
| `registrar(lugarId, origen)` | `true` si se contó, `false` si ya había una en los últimos 30 min |
| `historial(limite = 50)` | `VisitaHistorial[]` (con `lugar.nombre` y `lugar.foto_portada_url`) |

`origen` es `'qr'`, `'mapa'`, `'catalogo'` o `'ar'`. **Cada equipo debe registrar la visita** desde su pantalla: así salen bien las estadísticas por origen.

### Escaneo de QR (Sprint 3)

```ts
// onBarcodeScanned de expo-camera (versión completa en app/src/app/(app)/(tabs)/escanear.tsx)
async function alEscanear({ data }: { data: string }) {
  const lugar = await api.lugares.porCodigoQR(data);
  if (!lugar) return Alert.alert('Código no reconocido');
  // El detalle registra la visita con api.visitas.registrar(id, 'qr') al abrirse.
  router.push({ pathname: '/lugar/[id]', params: { id: lugar.id, origen: 'qr' } });
}
```

El QR puede contener solo el código (`UPIIT-3F9A1C2B`) o un enlace que termine en él (`guiacampus://lugar/UPIIT-3F9A1C2B`); `porCodigoQR` acepta ambos.

## Eventos — `api.eventos`

| Función | Quién | Devuelve |
|---|---|---|
| `proximos({ incluirPasados?, limite? })` | Todos | `EventoConLugar[]` |
| `obtener(id)` | Todos | `EventoConLugar \| null` |
| `crear(datos)` / `actualizar(id, cambios)` | Guía, admin | `Evento` |
| `publicar(id, true \| false)` | Admin | `Evento` |
| `eliminar(id)` | Admin | — |
| `notificar(id)` | Admin | `{ enviados, fallidos, tokens_eliminados }` |
| `suscribirse(callback)` | Todos | función para dejar de escuchar |

Para notificar, el evento debe estar publicado. La notificación lleva `data: { tipo: 'evento', evento_id }` para abrir el detalle al tocarla.

## Notificaciones — `api.dispositivos`

La app ya llama a `activarNotificaciones()` (en `app/src/lib/notificaciones.ts`) al entrar y a `desactivarNotificaciones()` al cerrar sesión. Solo funciona en una *development build*, no en Expo Go para Android (ver [instalacion.md](instalacion.md)).

## Estadísticas — `api.estadisticas` (solo admin)

| Función | Devuelve |
|---|---|
| `resumen()` | `{ total_visitas, visitas_hoy, visitantes_30_dias, lugares_publicados, lugares_borrador, eventos_proximos, usuarios_por_rol, visitas_por_origen }` |
| `lugares(desde?, hasta?)` | Lugares del más al menos visitado, con `total_visitas` y `visitantes_unicos`. Por defecto, últimos 30 días |
| `porDia(dias = 30)` | Una fila por día con `total_visitas` y `visitantes_unicos` |

## Usuarios — `api.usuarios` (solo admin)

`listar()` devuelve `UsuarioAdmin[]` con correo y último acceso. `cambiarRol(id, 'guia')` cambia el rol de otro usuario.

## Permisos para la interfaz

```ts
import { puede, NOMBRE_ROL } from '@guia/compartido';

{puede.publicar(perfil) && <button onClick={...}>Publicar</button>}
<span>{NOMBRE_ROL[perfil.rol]}</span>  // "Administrador"
```

## Realidad aumentada (Sprint 4)

Cada lugar tiene `modelo_url` (un `.glb` público) y `modelo_escala`. Los lugares de ejemplo **Entrada principal** y **Laboratorio de cómputo** ya traen un modelo de prueba para empezar antes de tener los propios.

Con `<model-viewer>` (WebAR):

```html
<model-viewer src="{lugar.modelo_url}" ar ar-modes="webxr scene-viewer quick-look"
              camera-controls auto-rotate scale="{s} {s} {s}"></model-viewer>
```

Al abrir la AR, registra la visita con `api.visitas.registrar(lugar.id, 'ar')`.

## Si necesitas algo que no está aquí

Pídelo al responsable del Sprint 1 en lugar de escribir la consulta en tu pantalla. Así la función queda disponible para todos y con sus permisos probados.
