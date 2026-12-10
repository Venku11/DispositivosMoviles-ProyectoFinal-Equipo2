# Guía interactiva del campus UPIIT

Proyecto final de **Programación de Dispositivos Móviles** (IPN UPIIT Tlaxcala).

Los visitantes recorren los lugares del campus con su celular, un administrador gestiona el contenido desde la web y, al apuntar la cámara a un punto del recorrido, aparece información en realidad aumentada.

| Componente | Tecnología | Carpeta |
|---|---|---|
| App móvil | React Native con Expo (Expo Router) | `app/` |
| Panel web de administración | React + Vite | `web/` |
| Backend compartido | Supabase: Auth, Postgres, Storage, Realtime y Edge Functions | `supabase/` |
| Código común (tipos y API) | TypeScript | `compartido/` |
| Realidad aumentada | Ficha viva sobre el código QR en Escanear (`expo-camera`) y visor "Ver 3D" / "Ver en AR" con `<model-viewer>` y Scene Viewer en Android | `app/` |
| Recorrido 3D del campus | Maqueta del campus por niveles con Three.js dentro de un WebView | `app/` |
| Modelos 3D | 18 modelos `.glb` propios, generados por script, sin licencias de terceros | `modelos-3d/` |

## Sprints

| Sprint | Contenido | Estado |
|---|---|---|
| 1 | Modelo de datos, backend y autenticación | **Listo** |
| 2 | CRUD en el panel web y catálogo en la app | **Listo** ([detalle](docs/sprint-2.md)) |
| 3 | QR, mapa y estadísticas | **Listo** ([detalle](docs/sprint-3.md)) |
| 4 | Módulo de realidad aumentada, pulido y presentación | **Ficha viva, Ver 3D / Ver en AR, recorrido 3D, rediseño de la app y 18 modelos 3D listos** ([detalle](docs/sprint-4.md)); falta subir los modelos a cada lugar desde el panel, validar en Android real y generar el APK |

**Fecha límite:** 10 de diciembre de 2026.

## Qué incluye el Sprint 1

- **Modelo de datos** con 8 tablas: perfiles, categorías, lugares, fotos, eventos, favoritos, visitas y dispositivos. Ver [docs/modelo-datos.md](docs/modelo-datos.md).
- **Tres roles** (visitante, guía y administrador) con reglas de seguridad en la base de datos. Ver [docs/permisos.md](docs/permisos.md).
- **57 pruebas automáticas de permisos** que se corren desde el editor SQL de Supabase.
- **Storage** con tres buckets: fotos, modelos 3D (.glb) y avatares.
- **Tiempo real**: lo que se publica en el panel aparece en la app sin recargar.
- **Estadísticas**: registro de visitas y funciones para los lugares más vistos, visitas por día y resumen general.
- **Notificaciones push** de eventos con una Edge Function y Expo.
- **API compartida** (`compartido/`): más de 40 funciones con mensajes de error en español para la app y el panel. Ver [docs/api.md](docs/api.md).
- **Login funcionando** en la app (iniciar sesión, registro y recuperar contraseña) y en el panel (acceso solo para guías y administradores).
- **Datos de prueba**: 5 categorías, 10 lugares y 3 eventos, y un script que crea una cuenta de demostración por rol.

## Qué incluye el Sprint 4

- **Ficha viva en Escanear**: al apuntar la cámara a un código QR del recorrido, aparece sobre él una ficha con el lugar; se puede fijar y abrir su detalle o su modelo.
- **Ver 3D y Ver en AR** (`app/src/app/(app)/ar/[id].tsx`): visor del modelo del lugar con `<model-viewer>`; en Android, "Ver en AR" abre Scene Viewer y coloca el modelo a tamaño real. El detalle del lugar muestra una vista previa del modelo.
- **Recorrido 3D del campus** (`app/src/app/(app)/recorrido-3d.tsx`): maqueta por niveles (planta baja, piso 1 y piso 2) con vista aérea, entrada a cada piso, búsqueda de ruta, recorrido guiado, etiquetas y gestos táctiles.
- **Rediseño de la interfaz de la app**: nueva paleta, tipografía, espaciado y sombras, kit de componentes reutilizables en `app/src/ui/`, barra de pestañas flotante y ajustes para pantallas compactas.
- **18 modelos 3D** en `modelos-3d/` para los lugares del campus: laboratorios, patio de maniobras, entrada y lobby, jardín, estacionamiento, aulas, domo, servicios escolares, auditorio, ágora, oficinas, dirección, recursos materiales y baños. Tabla completa, tamaños y códigos QR en [modelos-3d/README.md](modelos-3d/README.md).
- **Lugares reales del campus**: `supabase/lugares_campus.sql` organiza el catálogo en 24 lugares por piso, con códigos QR fijos.

## Estructura

```
guia-campus/
├── app/                 App móvil (Expo). Rutas en app/src/app/
├── web/                 Panel web (Vite + React)
├── compartido/          Tipos y API de Supabase que usan app y web
├── supabase/
│   ├── migrations/      Esquema, seguridad, storage (en orden)
│   ├── pruebas/         Pruebas de permisos (se pegan en el SQL Editor)
│   ├── functions/       Edge Function de notificaciones
│   ├── seed.sql         Datos de prueba
│   └── lugares_campus.sql  Lugares reales del campus (Sprint 4)
├── modelos-3d/          Modelos .glb de la realidad aumentada
├── scripts/             Cuentas de demostración y generador de modelos 3D
├── docs/                Documentación del proyecto
├── CLAUDE.md            Instrucciones para asistentes de IA del equipo
└── .claude/agents/      Agentes revisores (esquema y seguridad)
```

## Puesta en marcha

### 1. Requisitos

- Node.js 20 o más reciente
- Una cuenta en [supabase.com](https://supabase.com) (plan gratuito)
- Para la app: Expo Go en el celular o un emulador de Android

### 2. Backend

Sigue [docs/instalacion.md](docs/instalacion.md). Solo lo hace **una persona** (el responsable del Sprint 1); los demás reciben la URL y la clave pública.

### 3. Instalar dependencias

En la raíz del repositorio:

```bash
npm install
```

Esto instala la app, el panel y el paquete compartido de una sola vez.

### 4. Variables de entorno

Copia los archivos de ejemplo y llena la URL y la **clave publicable** de Supabase:

```bash
cp app/.env.example app/.env
cp web/.env.example web/.env
```

En Windows (PowerShell) usa `Copy-Item app\.env.example app\.env` y lo mismo para `web`.

### 5. Correr

```bash
npm run web     # panel en http://localhost:5173
npm run app     # app: escanea el QR con Expo Go
```

Para regenerar los modelos 3D de la realidad aumentada (opcional, ver [modelos-3d/README.md](modelos-3d/README.md)):

```bash
npm run modelos-3d
```

### Cuentas de demostración

Si el responsable del backend ya corrió `npm run usuarios-demo`:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@guia-campus.demo | GuiaCampus2026! |
| Guía | guia@guia-campus.demo | GuiaCampus2026! |
| Visitante | visitante@guia-campus.demo | GuiaCampus2026! |

## Documentación

| Documento | Para qué |
|---|---|
| [docs/instalacion.md](docs/instalacion.md) | Crear y configurar el proyecto de Supabase paso a paso |
| [docs/modelo-datos.md](docs/modelo-datos.md) | Tablas, columnas, relaciones y diagrama |
| [docs/permisos.md](docs/permisos.md) | Qué puede hacer cada rol y cómo se garantiza |
| [docs/api.md](docs/api.md) | Todas las funciones de `api` con ejemplos |
| [docs/guia-equipos.md](docs/guia-equipos.md) | Qué recibe cada sprint, reglas de trabajo y Git |
| [docs/sprint-2.md](docs/sprint-2.md) | CRUD del panel y catálogo de la app |
| [docs/sprint-3.md](docs/sprint-3.md) | Escáner QR, mapa, impresión de códigos y estadísticas |
| [docs/sprint-4.md](docs/sprint-4.md) | Realidad aumentada: ficha viva sobre el QR, visor Ver en AR, modelos 3D, plan B, pruebas y pendientes (APK) |

## Reglas del equipo (resumen)

1. **Nunca edites una migración que ya está en `main`.** Si necesitas cambiar la base de datos, crea una migración nueva y avisa al responsable del Sprint 1.
2. **La clave secreta de Supabase nunca va en la app, en la web ni en GitHub.** En el código solo se usa la clave publicable.
3. **Usa `api` de `compartido/`** en vez de escribir consultas a Supabase en cada pantalla.
4. **Trabaja en tu rama** (`sprint-2-catalogo`, `sprint-3-qr`…) y abre un Pull Request hacia `main`.

Detalles en [docs/guia-equipos.md](docs/guia-equipos.md).
