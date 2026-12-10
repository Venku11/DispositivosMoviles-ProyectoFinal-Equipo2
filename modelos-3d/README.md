# Modelos 3D de la guía del campus

Siete modelos `.glb` (glTF 2.0 binario) para mostrar en la app con `<model-viewer>` y en realidad aumentada con Scene Viewer (ARCore).

Son **propios**: los genera el script `scripts/generar-modelos-3d.mjs` con primitivas sencillas, sin descargar nada, así que no hay licencias de terceros. Están en **metros y a tamaño real** (Y hacia arriba, el frente mira a +Z, el origen está al centro de la base y apoyado en el piso), por eso en AR se colocan a su tamaño verdadero.

| Archivo | Qué es | Tamaño (x × alto × z) | Lugar(es) donde se sube (código QR) |
|---|---|---|---|
| `osciloscopio.glb` | Osciloscopio de mesa con onda verde en la pantalla | 0,40 × 0,20 × 0,30 m | Laboratorio de electrónica (`UPIIT-EJ-LABELECTRONICA`) |
| `cuna-newton.glb` | Péndulo de Newton con 5 esferas | 0,25 × 0,20 × 0,15 m | Laboratorio de física (`UPIIT-LABFISICA`) |
| `microscopio.glb` | Microscopio óptico con revólver de 3 objetivos | 0,16 × 0,36 × 0,24 m | Laboratorio de biotecnología 1 (`UPIIT-LABBIOTEC1`) |
| `adn.glb` | Doble hélice de ADN sobre un pedestal | 0,40 × 1,21 × 0,40 m | Laboratorio de biotecnología 2 (`UPIIT-LABBIOTEC2`) |
| `camion.glb` | Camión de carga con cabina y caja | 2,5 × 3,0 × 6,0 m | Patio de maniobras (`UPIIT-PATIOMANIOBRAS`) y Entrada patio de maniobras (`UPIIT-ENTRADAPATIO`) |
| `maqueta-edificio.glb` | Maqueta a escala del edificio escolar (2 pisos, entrada y árboles) | 1,0 × 0,35 × 0,6 m | Entrada principal (`UPIIT-EJ-ENTRADA`) y Lobby (`UPIIT-EJ-LOBBY`) |
| `computadora.glb` | Estación de cómputo: escritorio, monitor, teclado, ratón y torre | 1,2 × 1,19 × 0,6 m | Laboratorios de cómputo 1, 2 y 3 (`UPIIT-EJ-LABCOMPUTO`, `UPIIT-LABCOMPUTO2`, `UPIIT-LABCOMPUTO3`) |

## Cómo subirlos

1. En el panel web: **Lugares** → editar el lugar → **Fotos y modelo 3D** → **Subir el modelo (.glb)**.
2. Un modelo que se reutiliza en varios lugares se sube **una vez por cada lugar** (por ejemplo, `computadora.glb` tres veces y `camion.glb` dos).
3. Deja **Escala del modelo** en `1`: los modelos ya están en metros.
4. Los lugares nuevos solo existen después de correr `supabase/lugares_campus.sql`. Si se usa su opción 3b, se quitan los modelos de prueba del astronauta, así que hay que subir estos modelos.

## Cómo regenerarlos

Desde la raíz del repositorio (no necesita instalar nada):

```bash
npm run modelos-3d
```

El resultado es siempre el mismo. Para cambiar un modelo, edita su función en `scripts/generar-modelos-3d.mjs` y vuelve a correr el comando.
