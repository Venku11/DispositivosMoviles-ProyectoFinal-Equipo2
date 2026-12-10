# Sprint 4: realidad aumentada (ficha viva y Ver en AR)

Este sprint agrega la realidad aumentada (AR) de la guía: al apuntar la cámara al código QR de un lugar, **aparece sola una ficha encima del código** con los datos del lugar. No hay botón "Modo AR" ni pantalla aparte: la AR vive dentro de la pestaña **Escanear**, para no frenar al visitante. Además, los lugares que tienen modelo 3D muestran un botón **Ver en AR** (en la ficha viva y en el detalle) que abre un visor 3D con la opción de colocar el modelo en el espacio real (**Ver en tu espacio**, solo Android).

No se cambió la base de datos, `compartido/` ni el panel web. La ficha viva no instaló paquetes nuevos (usa `expo-camera`, del Sprint 3); el visor usa `react-native-webview` y `expo-intent-launcher`.

## Qué se hizo

### App móvil

| Pieza | Archivo | Qué hace |
|---|---|---|
| Lógica de la ficha viva | `app/src/componentes/useFichaViva.ts` | Hook que recibe las lecturas de la cámara, consulta el lugar, calcula dónde poner la ficha y maneja eventos, favoritos, visita y tiempo real |
| Ficha y capa de AR | `app/src/componentes/FichaAR.tsx` | `FichaAR` es la tarjeta; `CapaAR` es la capa que se dibuja sobre la cámara (aviso temporal, marco sobre el QR y ficha). Solo dibuja: no tiene lógica |
| Escanear | `app/src/app/(app)/(tabs)/escanear.tsx` | La cámara usa `useFichaViva` y `CapaAR`. Ya no abre el detalle sola al leer un QR. El código escrito a mano sigue funcionando como en el Sprint 3 |
| Visor "Ver en AR" | `app/src/app/(app)/ar/[id].tsx` | Visor `<model-viewer>` en un WebView, con respaldo 3D en Three.js y Scene Viewer de Google (solo Android). Se abre desde el catálogo, el mapa, el detalle del lugar, el recorrido 3D y la ficha viva (ver "Visor Ver en AR") |

La ficha muestra:

- **Nombre** del lugar, con el color y el ícono de su categoría.
- **Categoría** y, si el lugar es un borrador (solo lo ven guías y admins), la etiqueta "Borrador".
- **Edificio · piso**, si existen.
- **Descripción corta** (hasta 3 líneas).
- **Evento**: "Ahora: <título>" si hay uno en curso en ese lugar o, si no, "Próximo: <título> · <fecha y hora>". Si no hay ninguno, la línea no aparece.
- **Favorito** (corazón), **Ver detalle** y, solo si el lugar tiene modelo 3D, **Ver en AR**.

Las líneas sin datos se omiten: nunca se muestra "null" ni un renglón vacío.

### Cómo se usa

1. Entrar a la pestaña **Escanear** y apuntar la cámara a un QR de la guía.
2. La ficha aparece sola encima del código, con un marco sobre el QR, y lo sigue si se mueve el celular.
3. **Tocar la ficha** la fija en la parte inferior, para leerla y usar los botones sin apuntar al QR. La **✕** de la ficha fijada la suelta.
4. Si se deja de apuntar al código, la ficha se desvanece.
5. Un QR que no es de la guía (o de un lugar sin publicar, para un visitante) muestra el aviso temporal **"Este código no pertenece a la guía"** y la cámara sigue activa.
6. **Ver detalle** abre `lugar/[id]` con `origen: 'ar'`.
7. **Ver en AR** (solo si el lugar tiene modelo 3D) abre el visor `ar/[id]` (ver "Visor Ver en AR").
8. El campo para escribir el código a mano sigue debajo de la cámara y abre el detalle con origen `qr`, como en el Sprint 3.

## Cómo funciona por dentro

Todo está en `useFichaViva.ts`. La cámara avisa muchas veces por segundo, así que lo que cambia en cada lectura (posición, temporizadores, caché) vive en `useRef` o en valores `Animated`; el estado de React solo cambia cuando cambia lo que se dibuja (el lugar, si está fijada, el aviso…).

- **Caché por código.** Un `Map` guarda el resultado de `api.lugares.porCodigoQR` por código normalizado (sin espacios y en mayúsculas), y un `Set` de pendientes evita lanzar dos consultas del mismo código a la vez. La API solo se consulta la primera vez que aparece cada código. Si la consulta falla, el error no se guarda: se reintenta pasados unos 4 segundos y se muestra el mensaje en español.
- **Posición suavizada.** La ficha se coloca justo encima del QR (o debajo, si arriba no cabe) y se limita a los bordes de la pantalla. Se calcula con el centro de `cornerPoints` o, si vienen vacíos, con `bounds`. El movimiento se interpola con `Animated` y las actualizaciones de posición se limitan a unas **12 por segundo**.
- **Desaparición.** Si pasan unos **1,2 segundos** sin leer el código visible, la ficha se desvanece. Una ficha fijada no desaparece.
- **Coordenadas dudosas.** Si la cámara no entrega geometría utilizable, o el centro del QR cae fuera de la pantalla, esa lectura usa el modo fijo (ficha abajo, sin marco).
- **Visita.** La primera vez que se muestra la ficha de un lugar mientras la pestaña está montada se llama a `api.visitas.registrar(id, 'ar')`, una sola vez por lugar y sin bloquear la ficha si falla.
- **Eventos y favoritos.** Al enfocar la pestaña se carga `api.eventos.proximos({ limite: 100 })` y `api.favoritos.ids()`. El corazón cambia al instante y, si la API falla, regresa al estado anterior y avisa. La línea de evento se filtra en el cliente por `evento.lugar?.id`.
- **Tiempo real, solo con la pestaña enfocada.** Mientras Escanear está en pantalla, el hook se suscribe a `api.lugares.suscribirse` y `api.eventos.suscribirse` y las deja al salir. Un cambio en lugares vacía la caché (la siguiente lectura trae datos nuevos) y refresca la ficha fijada; un cambio en eventos recarga la lista tras una pausa corta.
- **Una sola cámara.** Como en el Sprint 3, `CameraView` solo está montada con la pestaña enfocada.

## Funciones de `api` que se usan

| Función | Dónde |
|---|---|
| `api.lugares.porCodigoQR` | Ficha viva y código escrito a mano |
| `api.lugares.suscribirse` | Tiempo real de la ficha |
| `api.eventos.proximos`, `suscribirse` | Línea "Ahora" / "Próximo" |
| `api.favoritos.ids`, `alternar` | Corazón de la ficha |
| `api.lugares.obtener` | Visor "Ver en AR" (datos y modelo del lugar) |
| `api.visitas.registrar(id, 'ar' \| 'qr')` | `'ar'` desde la cámara y al cargar el modelo en el visor; `'qr'` desde el código escrito a mano |

Ninguna pantalla llama a `supabase.from` directamente.

## Decisiones

- **La AR principal es la ficha viva, integrada en Escanear.** Sin botón "Modo AR" ni pantalla aparte: al apuntar al QR, la ficha aparece. Así el visitante no da pasos extra.
- **Modo anclado y modo fijo.** La constante `MODO_ANCLADO` de `useFichaViva.ts` elige entre ficha **anclada** al QR (con marco) o ficha **fija** abajo (plan B, no depende de las coordenadas de la cámara). En la web siempre se usa el modo fijo.
- **Visitas.** Lo que detecta la cámara registra `'ar'`, una vez por lugar. El código escrito a mano sigue abriendo el detalle con `'qr'`. "Ver detalle" desde la ficha abre el detalle con `origen: 'ar'`: esa segunda visita la descarta la regla de 30 minutos del servidor (mismo usuario y lugar), y es lo correcto.
- **Eventos.** Se usa `api.eventos.proximos({ limite: 100 })` sin cambiar `compartido/`. Limitación aceptada: un evento sin hora de fin deja de mostrarse en cuanto empieza y nunca aparece como "Ahora" (ver "Limitaciones conocidas").
- **Datos curiosos.** Se usa la `descripcion` del lugar. No hay columna nueva ni migración.
- **El botón "Ver en AR" se usa.** Abre el visor con "Ver en tu espacio" (se cierra la decisión 7.3). Aparece solo si el lugar tiene `modelo_url`, en el detalle y en la ficha viva. Ver abajo.
- **Sin hotspots (etiquetas flotantes).** Requieren posiciones 3D por modelo que la base de datos no guarda y no se ven en Scene Viewer. La ficha flotante muestra nombre y descripción; la descripción se puede editar en el panel para explicar el modelo.
- **Modelos propios y sencillos**, para no depender de sitios externos ni de licencias de terceros. Se priorizan los lugares clave de la demo; los demás lugares quedan sin modelo y su botón no aparece. Ver "Modelos 3D".
- **iOS fuera de alcance.** Quick Look requiere archivos `.usdz`; la demo es en Android.
- **Sin cambios en la base de datos, `compartido/` ni el panel web.**

### Visor "Ver en AR"

El primer enfoque del sprint era un visor 3D `<model-viewer>` como AR principal; se cambió por la ficha viva y el visor quedó como complemento. Vive en `app/src/app/(app)/ar/[id].tsx`, la versión de la rama `sprint-4-ar` (al fusionarla se quitó el visor equivalente `maqueta/[id].tsx` de `refactor/sprint4`).

**Cómo se abre.** Con el botón **Ver en AR** del detalle del lugar (`lugar/[id].tsx`, función `abrirAR()`) o de la ficha viva de Escanear (`verAR` de `useFichaViva.ts`, botón de `FichaAR.tsx`). En ambos sitios el botón aparece solo si el lugar tiene `modelo_url`.

**Qué muestra.** Título "Ver en AR" (o el nombre del lugar al cargar), el modelo `.glb` en un `<model-viewer>` dentro de un WebView, y una ficha flotante con nombre, categoría, ubicación y descripción (se puede ocultar). El visor 3D dentro de la app (girar con un dedo y acercar con dos) funciona siempre. Si el modelo no carga, muestra un aviso en español y "Reintentar".

**"Ver en tu espacio" (solo Android).** Botón nativo que abre **Scene Viewer de Google** con `expo-intent-launcher` (`mode=ar_preferred`, `resizable=true`, paquete `com.google.android.googlequicksearchbox`). Detecta el piso, coloca el modelo a tamaño real y permite moverlo, girarlo y escalarlo con dos dedos. Si el celular no tiene ARCore, Scene Viewer muestra el modelo en 3D; si falla del todo, la app muestra un aviso en español.

**Por qué no se usa el botón AR de `<model-viewer>`.** El HTML del visor no lleva el atributo `ar`: el botón interno de `<model-viewer>` intenta abrir un enlace `intent://` y el WebView no lo abre. Por eso la AR se lanza con el botón nativo.

**Visita.** Registra `api.visitas.registrar(id, 'ar')` una sola vez, al cargar bien el modelo. Si ya se registró en el detalle o en la ficha, la regla de 30 minutos del servidor descarta la segunda.

`react-native-webview` y `expo-intent-launcher` (versiones en `app/package.json`) son de este visor. Además, `react-native-webview` serviría para la alternativa gratuita del mapa (ver "Pendientes").

## Modelos 3D

Los modelos del visor son **siete `.glb` propios**, generados con `scripts/generar-modelos-3d.mjs` con figuras sencillas (sin licencias de terceros). Están en metros y a tamaño real, validados con el validador oficial de Khronos (0 errores y 0 advertencias) y pesan de 85 a 215 KB cada uno. La lista completa con tamaños y códigos QR, y el detalle de cómo se generan, están en [`modelos-3d/README.md`](../modelos-3d/README.md).

| Modelo | Lugares |
|---|---|
| `osciloscopio.glb` | Laboratorio de electrónica |
| `cuna-newton.glb` | Laboratorio de física |
| `microscopio.glb` | Laboratorio de biotecnología 1 |
| `adn.glb` | Laboratorio de biotecnología 2 |
| `computadora.glb` | Laboratorios de cómputo 1, 2 y 3 |
| `camion.glb` | Patio de maniobras y Entrada patio de maniobras |
| `maqueta-edificio.glb` | Entrada principal y Lobby |

**Cómo subirlos.** En el panel: **Lugares** → editar el lugar → **Fotos y modelo 3D** → **Subir el modelo (.glb)**. Se sube **una vez por lugar** (por ejemplo, `computadora.glb` tres veces). Deja **Escala del modelo** en `1`, porque los modelos ya están en metros.

**Antes de subirlos.** Algunos lugares nuevos solo existen después de correr `supabase/lugares_campus.sql`. Su opción 3b quita los modelos de prueba del astronauta y Neil Armstrong, así que los modelos de este sprint hay que subirlos **después** de correrla.

**Cómo regenerarlos.** `npm run modelos-3d` en la raíz (no instala nada y el resultado es siempre el mismo).

## Cómo cambiar a modo fijo (plan B)

Si el anclaje no funciona bien en el celular de la demo:

1. Abre `app/src/componentes/useFichaViva.ts`.
2. Cambia `export const MODO_ANCLADO = true;` a `false`.
3. Recarga la app. La ficha aparece abajo mientras el QR esté a la vista, sin marco, y todo lo demás (tocar para fijar, ✕, favorito, Ver detalle, aviso de QR ajeno, visita `'ar'`, tiempo real) funciona igual.

## Cómo probarlo

1. En la raíz: `npm install` y `npm run app` (Expo Go). No hay paquetes nuevos para la ficha viva.
2. **Códigos impresos.** En el panel (`npm run web`), abre **Códigos QR** e imprime dos o tres lugares con el tamaño más grande (9 cm). Para probar a 1 o 2 metros conviene que midan **10 a 15 cm**: si hace falta, usa **Descargar PNG** e imprímelo a ese tamaño. Pégalos en una pared o mesa.
3. **Prueba física** (Android real, con luz natural). En la pestaña **Escanear**, apunta a un QR desde 1 o 2 metros. Debe aparecer la ficha encima del código, con marco, seguirlo al mover el celular y desvanecerse unos instantes después de dejar de apuntar.
4. **Fijar.** Toca la ficha: debe quedar abajo aunque dejes de apuntar. Prueba el corazón, **Ver detalle** y la **✕**.
5. **Tiempo real.** Con la ficha a la vista, cambia en el panel la descripción del lugar o publica un evento en él. La ficha debe actualizarse sin reiniciar la app (como máximo, al volver a apuntar).
6. **QR ajeno.** Apunta a un QR de cualquier página web: debe salir "Este código no pertenece a la guía" sin trabar la cámara.
7. **Código a mano.** Escribe un código en el campo de abajo: debe abrir el detalle (origen `qr`).
8. **Estadísticas.** Entra al panel como admin, abre **Estadísticas** y pulsa **Actualizar**: la visita debe aparecer en **Realidad aumentada**.
9. **Roles.** Con la cuenta de **visitante**, un lugar en borrador no muestra ficha (se comporta como código no reconocido). Con **guía** o **admin** sí la muestra, con la etiqueta "Borrador".
10. **Modo fijo.** Cambia `MODO_ANCLADO` a `false` (ver arriba) y repite los pasos 3 a 6.
11. **Visor desde el detalle.** Con los modelos ya subidos, abre el detalle de un lugar con modelo (por ejemplo, el laboratorio de electrónica) y toca **Ver en AR**: debe abrir el visor con el modelo, que gira con un dedo y hace zoom con dos.
12. **Visor desde la ficha viva.** En Escanear, apunta al QR de ese mismo lugar y toca **Ver en AR** en la ficha: abre el mismo visor.
13. **Ver en tu espacio.** En un Android con ARCore, toca **Ver en tu espacio**: Scene Viewer debe detectar el piso, colocar el modelo a tamaño real y dejar moverlo, girarlo y escalarlo con dos dedos.
14. **Sin ARCore.** En un celular sin ARCore debe verse el modelo en 3D, o el aviso "Tu celular no es compatible con AR o falta la app de Google".
15. **Lugar sin modelo.** En un lugar sin modelo, ni el detalle ni la ficha viva muestran el botón **Ver en AR**.

El **anclaje y Scene Viewer solo se pueden validar en un Android real**: las coordenadas que entrega la cámara pueden variar entre dispositivos, y los modelos todavía no se han probado en Scene Viewer en un celular real (ver siguiente sección).

## Limitaciones conocidas

- **Eventos sin hora de fin.** `api.eventos.proximos()` (sin `incluirPasados`) deja fuera un evento sin `fin` en cuanto empieza, así que ese evento nunca aparece como "Ahora"; solo se ve como "Próximo" antes de empezar. Los eventos con `fin` sí se muestran como "Ahora" mientras duran.
- **Coordenadas sin validar en un dispositivo real.** Las coordenadas de `bounds` y `cornerPoints` de `expo-camera` están sin validar en un celular real. Según los tipos de `expo-camera`, `cornerPoints` puede venir vacío y `bounds` puede no cubrir todo el código. Si no sirven, esa lectura usa el modo fijo.
- **Varios QR a la vez.** Si la cámara ve varios códigos, se muestra la ficha del último leído, no la del más cercano.
- **Línea de evento de una ficha fijada.** "Ahora" / "Próximo" no se recalcula sola al pasar la hora: se actualiza cuando cambian los eventos (tiempo real) o al soltar y volver a apuntar.
- **La cámara no funciona en emuladores sin cámara.** Usen la opción de escribir el código.
- **Versión web.** En la web la ficha siempre se coloca en modo fijo (abajo).
- **iOS sin AR.** "Ver en tu espacio" es solo para Android: en iOS, Quick Look requiere archivos `.usdz`. En iOS el visor muestra el modelo en 3D y un aviso de que la AR es solo para Android. La demo es en Android.
- **Modelos sin probar en Scene Viewer.** Los siete modelos pasan el validador de Khronos, pero aún no se han probado en Scene Viewer en un celular real.
- **Sin hotspots.** El visor y Scene Viewer no muestran etiquetas flotantes sobre el modelo; la explicación va en la descripción del lugar.
- **Solo siete modelos.** Los lugares sin modelo no muestran el botón **Ver en AR**.
- **Faltan capturas de pantalla** de este sprint en `docs/img/`.

## Pendientes

- **Validar el anclaje en un Android real** (prueba física con QR impresos) y, si falla, entregar en modo fijo.
- **Subir los modelos generados a los lugares de la demo** desde el panel (ver "Modelos 3D"), después de correr `supabase/lugares_campus.sql`.
- **Probar "Ver en tu espacio" en un Android real con ARCore** con los modelos ya subidos.
- **Compilar el APK**, con una de estas dos opciones gratuitas:
  - **EAS Build, plan gratuito de Expo.** No pide tarjeta, pero tiene un cupo de compilaciones y fila de espera. Antes hay que correr `npx eas-cli@latest init` (agrega el `projectId` a `app.json`; lo hace una sola persona para todo el equipo) y luego `npx eas-cli@latest build --profile preview --platform android`.
  - **Compilación local, sin cuenta:** `npx expo prebuild` y después `npx expo run:android --variant release`. Requiere Android Studio y el JDK, ambos gratuitos.
- **Mapa en el APK.** `react-native-maps` en Android necesita una clave de Google Maps (`app/app.json` conserva `PEGA_AQUI_LA_CLAVE_DE_GOOGLE_MAPS`, ver `docs/sprint-3.md`) y la cuenta de Google Cloud pide registrar facturación. La alternativa gratuita es **Leaflet con OpenStreetMap** dentro de `react-native-webview`. Es una decisión del equipo del Sprint 3: no se cambió en este sprint.
- **Avisar al equipo del Sprint 3** que `escanear.tsx` cambió (ver "Archivos tocados").
- **Supabase gratuito se pausa tras 7 días sin uso**: quien administra el proyecto debe entrar a Supabase el día anterior a la demo.

## Archivos tocados

| Archivo | Cambio |
|---|---|
| `app/src/componentes/useFichaViva.ts` | Nuevo. Lógica de la ficha viva y la constante `MODO_ANCLADO` |
| `app/src/componentes/FichaAR.tsx` | Nuevo. Tarjeta `FichaAR` y capa `CapaAR` |
| `app/src/app/(app)/(tabs)/escanear.tsx` | Cambiado (archivo del Sprint 3). La cámara usa la ficha viva en lugar de abrir el detalle sola; se quitó el código que ignoraba el último QR abierto; la guía "Apunta al código QR del lugar" se oculta mientras hay ficha. El código escrito a mano no cambió |
| `app/src/app/(app)/ar/[id].tsx` | Visor "Ver en AR" de la rama `sprint-4-ar` (`<model-viewer>`, respaldo 3D y Scene Viewer). Sustituye al visor `maqueta/[id].tsx`, que se eliminó al fusionar |
| `app/src/app/(app)/lugar/[id].tsx` | Cambiado respecto al Sprint 3: `abrirAR()` ahora abre `/(app)/ar/[id]` en lugar de mostrar "disponible pronto", y `abrir3D()` abre el recorrido 3D. Los dos botones aparecen en todos los lugares |
| `app/src/componentes/FichaAR.tsx`, `useFichaViva.ts` | Botón "Ver en AR" en la ficha viva (`verAR`), solo si el lugar tiene modelo |
| `scripts/generar-modelos-3d.mjs` | Nuevo. Genera los siete modelos `.glb` |
| `modelos-3d/` | Nuevo. Los siete `.glb` y su `README.md` |
| `package.json` (raíz) | Script `modelos-3d` |
| `docs/sprint-4.md`, `README.md` | Documentación |

Además, en la misma rama hay cambios que no son de la ficha viva: la barra de pestañas flotante (`app/src/app/(app)/(tabs)/_layout.tsx`, con ajustes de espacio inferior en `escanear.tsx` y `mapa.tsx`) y un botón de vista satelital en `app/src/componentes/MapaCampus.tsx`. También está `supabase/lugares_campus.sql`, un script de datos del equipo (lugares del campus); no lo hizo este sprint.
