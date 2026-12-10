// =====================================================================
// Genera los modelos 3D (.glb, glTF 2.0 binario) de la guía del campus.
//
// Uso, desde la carpeta raíz del repositorio:
//   npm run modelos-3d
//   (o)  node scripts/generar-modelos-3d.mjs
//
// No necesita dependencias ni red: todo se calcula aquí, con primitivas
// sencillas (caja, cilindro/cono, esfera) y se escribe en `modelos-3d/`.
// Es determinista: correrlo dos veces produce archivos idénticos.
//
// Convenciones de todos los modelos (las espera Scene Viewer / ARCore):
//   - Unidades: metros, a tamaño real.
//   - Y hacia arriba; el frente del objeto mira a +Z.
//   - El origen está al centro de la base y nada queda debajo de y = 0.
//   - Sombreado plano: cada triángulo tiene sus propios vértices y su
//     normal, con los triángulos en sentido antihorario visto desde afuera.
// =====================================================================
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const carpetaSalida = join(import.meta.dirname, '..', 'modelos-3d');
const RAD = Math.PI / 180;

// ---------------------------------------------------------------------
// Geometría. Una "geometría" es una lista de triángulos y cada triángulo
// es un arreglo de 9 números [ax, ay, az, bx, by, bz, cx, cy, cz].
// ---------------------------------------------------------------------

const unir = (...geometrias) => geometrias.flat(1);

/** Dos triángulos para el cuadrilátero a-b-c-d (antihorario visto desde afuera). */
function cuadrilatero(a, b, c, d) {
  return [
    [...a, ...b, ...c],
    [...a, ...c, ...d],
  ];
}

/** Caja de tamaño (sx, sy, sz) con su centro en (cx, cy, cz). */
function caja(sx, sy, sz, cx = 0, cy = 0, cz = 0) {
  const x = sx / 2, y = sy / 2, z = sz / 2;
  const g = unir(
    cuadrilatero([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]),     // frente (+Z)
    cuadrilatero([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]), // atrás (-Z)
    cuadrilatero([x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]),     // derecha (+X)
    cuadrilatero([-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]), // izquierda (-X)
    cuadrilatero([-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]),     // arriba (+Y)
    cuadrilatero([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]), // abajo (-Y)
  );
  return trasladar(g, cx, cy, cz);
}

/**
 * Cono truncado con eje en Y, centrado en el origen: radio `rInf` abajo
 * y `rSup` arriba (0 = punta). Con `tapas = false` no cierra los extremos.
 */
function cono(rInf, rSup, alto, lados = 12, tapas = true) {
  const punto = (r, y, i) => {
    const t = (2 * Math.PI * i) / lados;
    return [r * Math.cos(t), y, -r * Math.sin(t)];
  };
  const yb = -alto / 2, ya = alto / 2;
  const g = [];
  for (let i = 0; i < lados; i++) {
    g.push(...cuadrilatero(punto(rInf, yb, i), punto(rInf, yb, i + 1), punto(rSup, ya, i + 1), punto(rSup, ya, i)));
    if (tapas && rSup > 0) g.push([0, ya, 0, ...punto(rSup, ya, i), ...punto(rSup, ya, i + 1)]);
    if (tapas && rInf > 0) g.push([0, yb, 0, ...punto(rInf, yb, i + 1), ...punto(rInf, yb, i)]);
  }
  return g;
}

const cilindro = (radio, alto, lados = 12, tapas = true) => cono(radio, radio, alto, lados, tapas);

/** Esfera UV de baja resolución centrada en el origen. */
function esfera(radio, segmentos = 8, anillos = 5) {
  const punto = (j, i) => {
    const polar = (Math.PI * j) / anillos;
    const azimut = (2 * Math.PI * i) / segmentos;
    return [
      radio * Math.sin(polar) * Math.cos(azimut),
      radio * Math.cos(polar),
      -radio * Math.sin(polar) * Math.sin(azimut),
    ];
  };
  const g = [];
  for (let j = 0; j < anillos; j++) {
    for (let i = 0; i < segmentos; i++) {
      g.push(...cuadrilatero(punto(j + 1, i), punto(j + 1, i + 1), punto(j, i + 1), punto(j, i)));
    }
  }
  return g;
}

// ---------------------------------------------------------------------
// Transformaciones
// ---------------------------------------------------------------------

function transformar(g, f, invertir = false) {
  return g.map(([ax, ay, az, bx, by, bz, cx, cy, cz]) => {
    const a = f([ax, ay, az]), b = f([bx, by, bz]), c = f([cx, cy, cz]);
    return invertir ? [...a, ...c, ...b] : [...a, ...b, ...c];
  });
}

const trasladar = (g, dx, dy, dz) => transformar(g, ([x, y, z]) => [x + dx, y + dy, z + dz]);

function escalar(g, sx, sy = sx, sz = sx) {
  const invierte = sx * sy * sz < 0; // un espejo cambia el sentido de los triángulos
  return transformar(g, ([x, y, z]) => [x * sx, y * sy, z * sz], invierte);
}

function rotarX(g, grados) {
  const c = Math.cos(grados * RAD), s = Math.sin(grados * RAD);
  return transformar(g, ([x, y, z]) => [x, y * c - z * s, y * s + z * c]);
}

function rotarY(g, grados) {
  const c = Math.cos(grados * RAD), s = Math.sin(grados * RAD);
  return transformar(g, ([x, y, z]) => [x * c + z * s, y, -x * s + z * c]);
}

function rotarZ(g, grados) {
  const c = Math.cos(grados * RAD), s = Math.sin(grados * RAD);
  return transformar(g, ([x, y, z]) => [x * c - y * s, x * s + y * c, z]);
}

/** Gira `g` alrededor de un eje paralelo a Z que pasa por (px, py). */
const girarAlrededorDeZ = (g, grados, px, py) =>
  trasladar(rotarZ(trasladar(g, -px, -py, 0), grados), px, py, 0);

/** Gira `g` para que su eje +Y apunte en la dirección `d` (fórmula de Rodrigues). */
function rotarHacia(g, d) {
  const largo = Math.hypot(...d);
  const u = d.map((v) => v / largo);
  const cosA = u[1];
  if (cosA > 1 - 1e-9) return g;
  if (cosA < -1 + 1e-9) return rotarX(g, 180);
  const senA = Math.hypot(u[0], u[2]);
  const k = [u[2] / senA, 0, -u[0] / senA]; // eje = Y x u, normalizado
  return transformar(g, ([x, y, z]) => {
    const kv = k[0] * x + k[1] * y + k[2] * z;
    const cruz = [k[1] * z - k[2] * y, k[2] * x - k[0] * z, k[0] * y - k[1] * x];
    return [
      x * cosA + cruz[0] * senA + k[0] * kv * (1 - cosA),
      y * cosA + cruz[1] * senA + k[1] * kv * (1 - cosA),
      z * cosA + cruz[2] * senA + k[2] * kv * (1 - cosA),
    ];
  });
}

/** Cono truncado de `a` (radio rA) a `b` (radio rB). */
function troncoEntre(a, b, rA, rB, lados = 8, tapas = true) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const g = rotarHacia(cono(rA, rB, Math.hypot(...d), lados, tapas), d);
  return trasladar(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** Varilla (cilindro) de `a` a `b`; sirve para hilos, barras y peldaños. */
const varilla = (a, b, radio, lados = 6, tapas = true) => troncoEntre(a, b, radio, radio, lados, tapas);

// Ayudantes para colocar piezas indicando su base (yBase) en vez de su centro.
const cajaBase = (sx, sy, sz, x, yBase, z) => caja(sx, sy, sz, x, yBase + sy / 2, z);
const cilindroBase = (radio, alto, x, yBase, z, lados = 12) => trasladar(cilindro(radio, alto, lados), x, yBase + alto / 2, z);
const conoBase = (rInf, rSup, alto, x, yBase, z, lados = 12) => trasladar(cono(rInf, rSup, alto, lados), x, yBase + alto / 2, z);
/** Gira `g` alrededor de Y y lo coloca en (x, y, z). */
const colocar = (g, giro, x, y, z) => trasladar(rotarY(g, giro), x, y, z);

/** Cambia el sentido de todos los triángulos (para superficies vistas desde adentro). */
const invertir = (g) => transformar(g, (p) => p, true);

/** Voltea los triángulos cuya normal apunta hacia `centro` (sirve para sólidos convexos). */
function haciaAfuera(g, centro) {
  return g.map((t) => {
    const n = normalDe(t);
    if (!n) return t;
    const mx = (t[0] + t[3] + t[6]) / 3 - centro[0];
    const my = (t[1] + t[4] + t[7]) / 3 - centro[1];
    const mz = (t[2] + t[5] + t[8]) / 3 - centro[2];
    return n[0] * mx + n[1] * my + n[2] * mz < 0 ? [t[0], t[1], t[2], t[6], t[7], t[8], t[3], t[4], t[5]] : t;
  });
}

/**
 * Sólido convexo de 6 caras con 8 vértices: `p` = [b0, b1, b2, b3, t0, t1, t2, t3],
 * con la base b y la tapa t en el mismo orden. Permite cuñas, trapecios, etc.
 */
function hexaedro(p) {
  const [b0, b1, b2, b3, t0, t1, t2, t3] = p;
  const g = unir(
    cuadrilatero(b0, b1, b2, b3), cuadrilatero(t0, t1, t2, t3),
    cuadrilatero(b0, b1, t1, t0), cuadrilatero(b1, b2, t2, t1),
    cuadrilatero(b2, b3, t3, t2), cuadrilatero(b3, b0, t0, t3),
  );
  const centro = [0, 1, 2].map((k) => p.reduce((suma, q) => suma + q[k], 0) / 8);
  return haciaAfuera(g, centro);
}

/** Disco plano horizontal (normal +Y) en y = 0. */
function disco(radio, lados = 12) {
  const punto = (i) => [radio * Math.cos((2 * Math.PI * i) / lados), 0, -radio * Math.sin((2 * Math.PI * i) / lados)];
  const g = [];
  for (let i = 0; i < lados; i++) g.push([0, 0, 0, ...punto(i), ...punto(i + 1)]);
  return g;
}

/** Anillo plano horizontal (normal +Y) en y = 0. */
function anillo(rInt, rExt, lados = 12) {
  const punto = (r, i) => [r * Math.cos((2 * Math.PI * i) / lados), 0, -r * Math.sin((2 * Math.PI * i) / lados)];
  const g = [];
  for (let i = 0; i < lados; i++) g.push(...cuadrilatero(punto(rInt, i), punto(rExt, i), punto(rExt, i + 1), punto(rInt, i + 1)));
  return g;
}

/** Vértices y caras (índices) de un icosaedro unitario con un vértice hacia arriba y otro hacia abajo. */
function icosaedroBase() {
  const a = Math.atan(2);
  const vertices = [[0, 1, 0]];
  for (let i = 0; i < 5; i++) {
    const t = i * 72 * RAD;
    vertices.push([Math.sin(a) * Math.cos(t), Math.cos(a), -Math.sin(a) * Math.sin(t)]);
  }
  for (let i = 0; i < 5; i++) {
    const t = (i * 72 + 36) * RAD;
    vertices.push([Math.sin(a) * Math.cos(t), -Math.cos(a), -Math.sin(a) * Math.sin(t)]);
  }
  vertices.push([0, -1, 0]);
  const caras = [];
  for (let i = 0; i < 5; i++) {
    const u = 1 + i, u2 = 1 + ((i + 1) % 5), l = 6 + i, l2 = 6 + ((i + 1) % 5);
    caras.push([0, u, u2], [u, u2, l], [u2, l, l2], [11, l, l2]);
  }
  return { vertices, caras };
}

/** Icosaedro de 20 caras centrado en el origen (copas de árbol, arbustos). */
function icosaedro(radio) {
  const { vertices, caras } = icosaedroBase();
  const g = caras.map(([i, j, k]) => [...vertices[i], ...vertices[j], ...vertices[k]].map((v) => v * radio));
  return haciaAfuera(g, [0, 0, 0]);
}

/**
 * Tramo de escalón en forma de sector de anillo (de `desde` a `hasta` grados,
 * medidos desde +X hacia -Z), hecho de segmentos convexos.
 */
function escalonSemicircular(rInt, rExt, yBase, alto, desde, hasta, segmentos) {
  const punto = (r, y, grados) => [r * Math.cos(grados * RAD), y, -r * Math.sin(grados * RAD)];
  const g = [];
  for (let i = 0; i < segmentos; i++) {
    const a0 = desde + ((hasta - desde) * i) / segmentos;
    const a1 = desde + ((hasta - desde) * (i + 1)) / segmentos;
    const yb = yBase, yt = yBase + alto;
    g.push(...hexaedro([
      punto(rInt, yb, a0), punto(rExt, yb, a0), punto(rExt, yb, a1), punto(rInt, yb, a1),
      punto(rInt, yt, a0), punto(rExt, yt, a0), punto(rExt, yt, a1), punto(rInt, yt, a1),
    ]));
  }
  return g;
}

// ---------------------------------------------------------------------
// Modelo: materiales + triángulos agrupados por material
// ---------------------------------------------------------------------

/** Color "#rrggbb" (sRGB) a componentes lineales, como pide glTF. */
function colorLineal(hex) {
  const lineal = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => lineal(v / 255));
}

class Modelo {
  constructor(nombre) {
    this.nombre = nombre;
    this.materiales = new Map(); // nombre -> { color, metal, rugosidad, emision }
    this.triangulos = new Map(); // nombre del material -> triángulos
  }

  /** `alfa` < 1 vuelve el material translúcido (vidrio); por omisión es opaco. */
  material(nombre, hex, metal, rugosidad, emisionHex = null, alfa = 1) {
    this.materiales.set(nombre, {
      color: [...colorLineal(hex), alfa],
      metal,
      rugosidad,
      emision: emisionHex ? colorLineal(emisionHex) : null,
      alfa,
    });
    this.triangulos.set(nombre, []);
  }

  /** Centra el modelo en X y Z (su caja envolvente queda centrada en el origen). */
  centrarXZ() {
    const min = [Infinity, 0, Infinity], max = [-Infinity, 0, -Infinity];
    for (const tris of this.triangulos.values()) {
      for (const t of tris) {
        for (let v = 0; v < 3; v++) {
          for (const k of [0, 2]) {
            min[k] = Math.min(min[k], t[v * 3 + k]);
            max[k] = Math.max(max[k], t[v * 3 + k]);
          }
        }
      }
    }
    const dx = -(min[0] + max[0]) / 2, dz = -(min[2] + max[2]) / 2;
    for (const [nombre, tris] of this.triangulos) {
      this.triangulos.set(nombre, tris.map((t) => t.map((v, i) => (i % 3 === 0 ? v + dx : i % 3 === 2 ? v + dz : v))));
    }
    return this;
  }

  agregar(material, ...geometrias) {
    if (!this.materiales.has(material)) throw new Error(`Material desconocido: ${material}`);
    this.triangulos.get(material).push(...unir(...geometrias));
  }
}

// ---------------------------------------------------------------------
// Escritor de GLB
// ---------------------------------------------------------------------

function normalDe(t) {
  const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2];
  const vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const largo = Math.hypot(...n);
  return largo < 1e-10 ? null : n.map((v) => v / largo); // null = triángulo degenerado
}

/**
 * Apoya el modelo en el piso (y mínimo = 0), redondea a micras para evitar
 * ruido numérico y descarta los triángulos degenerados.
 */
function prepararGeometria(modelo) {
  let yMin = Infinity;
  for (const tris of modelo.triangulos.values()) {
    for (const t of tris) yMin = Math.min(yMin, t[1], t[4], t[7]);
  }
  const redondear = (v) => Math.round(v * 1e6) / 1e6 + 0; // "+ 0" evita -0
  const primitivas = [];
  for (const [nombre, tris] of modelo.triangulos) {
    const limpios = [];
    for (const t of tris) {
      const r = t.map((v, i) => redondear(i % 3 === 1 ? v - yMin : v));
      if (normalDe(r)) limpios.push(r);
    }
    if (limpios.length > 0) primitivas.push({ material: nombre, triangulos: limpios });
  }
  return primitivas;
}

function escribirGLB(modelo) {
  const primitivas = prepararGeometria(modelo);
  const nombresMateriales = primitivas.map((p) => p.material);

  const bloques = []; // contenido del chunk BIN
  let desplazamiento = 0;
  const vistas = [];
  const accesores = [];

  const agregarVista = (buffer, objetivo) => {
    const relleno = (4 - (buffer.length % 4)) % 4;
    vistas.push({ buffer: 0, byteOffset: desplazamiento, byteLength: buffer.length, target: objetivo });
    bloques.push(buffer, Buffer.alloc(relleno));
    desplazamiento += buffer.length + relleno;
    return vistas.length - 1;
  };

  const primitivasGltf = primitivas.map((p, indiceMaterial) => {
    const nTris = p.triangulos.length;
    const nVertices = nTris * 3;
    const posiciones = new Float32Array(nVertices * 3);
    const normales = new Float32Array(nVertices * 3);
    p.triangulos.forEach((t, i) => {
      const n = normalDe(t);
      for (let v = 0; v < 3; v++) {
        for (let k = 0; k < 3; k++) {
          posiciones[(i * 3 + v) * 3 + k] = t[v * 3 + k];
          normales[(i * 3 + v) * 3 + k] = n[k];
        }
      }
    });
    const usaUint32 = nVertices > 65535;
    const indices = usaUint32 ? new Uint32Array(nVertices) : new Uint16Array(nVertices);
    for (let i = 0; i < nVertices; i++) indices[i] = i;

    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posiciones.length; i++) {
      min[i % 3] = Math.min(min[i % 3], posiciones[i]);
      max[i % 3] = Math.max(max[i % 3], posiciones[i]);
    }

    const bytes = (tipado) => Buffer.from(tipado.buffer, tipado.byteOffset, tipado.byteLength);
    const vistaPos = agregarVista(bytes(posiciones), 34962);
    const vistaNor = agregarVista(bytes(normales), 34962);
    const vistaIdx = agregarVista(bytes(indices), 34963);

    accesores.push({ bufferView: vistaPos, componentType: 5126, count: nVertices, type: 'VEC3', min, max });
    const aPos = accesores.length - 1;
    accesores.push({ bufferView: vistaNor, componentType: 5126, count: nVertices, type: 'VEC3' });
    const aNor = accesores.length - 1;
    accesores.push({ bufferView: vistaIdx, componentType: usaUint32 ? 5125 : 5123, count: nVertices, type: 'SCALAR' });
    const aIdx = accesores.length - 1;

    return { attributes: { POSITION: aPos, NORMAL: aNor }, indices: aIdx, material: indiceMaterial, mode: 4 };
  });

  const materiales = nombresMateriales.map((nombre) => {
    const m = modelo.materiales.get(nombre);
    const material = {
      name: nombre,
      pbrMetallicRoughness: { baseColorFactor: m.color, metallicFactor: m.metal, roughnessFactor: m.rugosidad },
    };
    if (m.emision) material.emissiveFactor = m.emision;
    if (m.alfa < 1) material.alphaMode = 'BLEND';
    return material;
  });

  const json = {
    asset: { version: '2.0', generator: 'scripts/generar-modelos-3d.mjs (Guía interactiva del campus UPIIT)' },
    scene: 0,
    scenes: [{ name: `escena_${modelo.nombre}`, nodes: [0] }],
    nodes: [{ name: modelo.nombre, mesh: 0 }],
    meshes: [{ name: `malla_${modelo.nombre}`, primitives: primitivasGltf }],
    materials: materiales,
    accessors: accesores,
    bufferViews: vistas,
    buffers: [{ byteLength: desplazamiento }],
  };

  const bytesJson = Buffer.from(JSON.stringify(json), 'utf8');
  const chunkJson = Buffer.concat([bytesJson, Buffer.alloc((4 - (bytesJson.length % 4)) % 4, 0x20)]); // relleno con espacios
  const chunkBin = Buffer.concat(bloques);

  const cabecera = Buffer.alloc(12);
  cabecera.writeUInt32LE(0x46546c67, 0); // "glTF"
  cabecera.writeUInt32LE(2, 4);
  cabecera.writeUInt32LE(12 + 8 + chunkJson.length + 8 + chunkBin.length, 8);
  const encabezadoJson = Buffer.alloc(8);
  encabezadoJson.writeUInt32LE(chunkJson.length, 0);
  encabezadoJson.writeUInt32LE(0x4e4f534a, 4); // "JSON"
  const encabezadoBin = Buffer.alloc(8);
  encabezadoBin.writeUInt32LE(chunkBin.length, 0);
  encabezadoBin.writeUInt32LE(0x004e4942, 4); // "BIN\0"

  const glb = Buffer.concat([cabecera, encabezadoJson, chunkJson, encabezadoBin, chunkBin]);
  const triangulos = primitivas.reduce((suma, p) => suma + p.triangulos.length, 0);
  const caja3d = accesores.filter((a) => a.min).reduce(
    (acc, a) => ({
      min: acc.min.map((v, i) => Math.min(v, a.min[i])),
      max: acc.max.map((v, i) => Math.max(v, a.max[i])),
    }),
    { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] },
  );
  return { glb, triangulos, ...caja3d };
}

// =====================================================================
// MODELOS
// =====================================================================

// ---------------------------------------------------------------------
// Osciloscopio de mesa (0,40 x 0,20 x 0,30 m)
// ---------------------------------------------------------------------
function construirOsciloscopio() {
  const m = new Modelo('osciloscopio');
  m.material('carcasa_gris', '#8d939b', 0.35, 0.55);
  m.material('panel_frontal', '#33363c', 0.2, 0.6);
  m.material('marco_pantalla', '#0e0f11', 0.1, 0.5);
  m.material('pantalla_oscura', '#0a1a12', 0.0, 0.4);
  m.material('cuadricula', '#1f5a38', 0.0, 0.5);
  m.material('onda_verde', '#3dff7a', 0.0, 0.4, '#3dff7a');
  m.material('perilla_clara', '#d5d8dd', 0.5, 0.45);
  m.material('marca_blanca', '#f2f2f2', 0.0, 0.5);
  m.material('boton_gris', '#5b6068', 0.2, 0.6);
  m.material('boton_verde', '#2fbf5a', 0.0, 0.5);
  m.material('boton_rojo', '#d33b33', 0.0, 0.5);
  m.material('conector_plata', '#b9bec6', 0.6, 0.4);
  m.material('pata_goma', '#1d1e20', 0.0, 0.9);

  const zFrente = 0.125; // cara frontal de la carcasa
  m.agregar('carcasa_gris', caja(0.4, 0.185, 0.28, 0, 0.1075, -0.015));
  for (const x of [-0.17, 0.17]) {
    for (const z of [-0.11, 0.085]) m.agregar('pata_goma', caja(0.04, 0.015, 0.04, x, 0.0075, z));
  }
  m.agregar('panel_frontal', caja(0.392, 0.175, 0.006, 0, 0.1075, zFrente + 0.003));

  // Pantalla con cuadrícula y onda senoidal
  m.agregar('marco_pantalla', caja(0.24, 0.125, 0.003, -0.07, 0.125, 0.1325));
  m.agregar('pantalla_oscura', caja(0.22, 0.11, 0.002, -0.07, 0.125, 0.135));
  for (let k = -2; k <= 2; k++) m.agregar('cuadricula', caja(0.22, 0.0006, 0.001, -0.07, 0.125 + k * 0.022, 0.1365));
  for (let k = -3; k <= 3; k++) m.agregar('cuadricula', caja(0.0006, 0.11, 0.001, -0.07 + k * 0.0275, 0.125, 0.1365));
  const pasos = 48;
  const puntosOnda = [];
  for (let i = 0; i <= pasos; i++) {
    puntosOnda.push([-0.17 + (0.2 * i) / pasos, 0.125 + 0.032 * Math.sin(2 * Math.PI * 2.5 * (i / pasos)), 0.1385]);
  }
  for (let i = 0; i < pasos; i++) m.agregar('onda_verde', varilla(puntosOnda[i], puntosOnda[i + 1], 0.0018, 4, false));

  // Perillas con su marca, y conectores BNC
  const perillas = [[0.115, 0.165], [0.16, 0.165], [0.115, 0.125], [0.16, 0.125], [0.115, 0.085], [0.16, 0.085]];
  perillas.forEach(([x, y], i) => {
    m.agregar('perilla_clara', trasladar(rotarX(cilindro(0.014, 0.014, 16), 90), x, y, 0.138));
    const marca = rotarZ(caja(0.003, 0.011, 0.002, 0, 0.0045, 0), -50 + i * 35);
    m.agregar('marca_blanca', trasladar(marca, x, y, 0.1455));
  });
  for (const x of [0.11, 0.165]) m.agregar('conector_plata', trasladar(rotarX(cilindro(0.009, 0.014, 12), 90), x, 0.04, 0.138));

  // Botones
  const colores = ['boton_gris', 'boton_gris', 'boton_gris', 'boton_gris', 'boton_verde', 'boton_rojo'];
  colores.forEach((c, i) => m.agregar(c, caja(0.02, 0.012, 0.006, -0.17 + i * 0.03, 0.04, 0.134)));
  return m;
}

// ---------------------------------------------------------------------
// Cuna de Newton (0,25 x 0,20 x 0,15 m)
// ---------------------------------------------------------------------
function construirCunaNewton() {
  const m = new Modelo('cuna_newton');
  m.material('madera_base', '#6b4a2f', 0.0, 0.75);
  m.material('marco_negro', '#2f3238', 0.4, 0.5);
  m.material('esfera_metalica', '#e4e8ee', 0.6, 0.4);
  m.material('hilo_oscuro', '#2a2a2a', 0.0, 0.8);

  const yBarra = 0.195, yBase = 0.012, yEsfera = 0.07, zMarco = 0.055;
  m.agregar('madera_base', caja(0.25, yBase, 0.15, 0, yBase / 2, 0));
  for (const z of [-zMarco, zMarco]) {
    for (const x of [-0.115, 0.115]) m.agregar('marco_negro', trasladar(cilindro(0.005, yBarra - yBase, 8), x, (yBarra + yBase) / 2, z));
    m.agregar('marco_negro', trasladar(rotarZ(cilindro(0.005, 0.24, 8), 90), 0, yBarra, z));
  }

  // Cinco esferas, cada una con dos hilos en "V"; la primera se levanta 22°.
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.03;
    const bola = trasladar(esfera(0.0148, 14, 8), x, yEsfera, 0);
    const hilos = unir(
      varilla([x, yBarra, -zMarco], [x, yEsfera, 0], 0.0015, 4, false),
      varilla([x, yBarra, zMarco], [x, yEsfera, 0], 0.0015, 4, false),
    );
    const levantada = i === 0;
    m.agregar('esfera_metalica', levantada ? girarAlrededorDeZ(bola, -22, x, yBarra) : bola);
    m.agregar('hilo_oscuro', levantada ? girarAlrededorDeZ(hilos, -22, x, yBarra) : hilos);
  }
  return m;
}

// ---------------------------------------------------------------------
// Microscopio óptico (~0,35 m de alto)
// ---------------------------------------------------------------------
function construirMicroscopio() {
  const m = new Modelo('microscopio');
  m.material('cuerpo_blanco', '#e6e4dc', 0.1, 0.5);
  m.material('base_negra', '#25282e', 0.2, 0.5);
  m.material('metal_plata', '#b8bdc5', 0.6, 0.4);
  m.material('plastico_negro', '#17181b', 0.1, 0.6);
  m.material('portaobjetos', '#d6e8f0', 0.0, 0.4);
  m.material('muestra_rosa', '#c2185b', 0.0, 0.5);
  m.material('lampara', '#ffe9a0', 0.0, 0.5, '#ffe9a0');

  m.agregar('base_negra', caja(0.16, 0.03, 0.24, 0, 0.015, 0));
  m.agregar('lampara', trasladar(cilindro(0.025, 0.006, 16), 0, 0.033, 0.03));

  // Brazo curvo en "C" hecho con tramos de caja a lo largo de un arco (plano YZ)
  const radio = 0.12, zCentro = 0.03, yCentro = 0.15, tramos = 10;
  const arco = (grados) => [zCentro - radio * Math.cos(grados * RAD), yCentro + radio * Math.sin(grados * RAD)];
  for (let i = 0; i < tramos; i++) {
    const [z0, y0] = arco(-80 + (160 * i) / tramos);
    const [z1, y1] = arco(-80 + (160 * (i + 1)) / tramos);
    const largo = Math.hypot(y1 - y0, z1 - z0) * 1.12;
    const angulo = Math.atan2(z1 - z0, y1 - y0) / RAD;
    m.agregar('cuerpo_blanco', trasladar(rotarX(caja(0.045, largo, 0.035), angulo), 0, (y0 + y1) / 2, (z0 + z1) / 2));
  }

  // Cabezal, tubo inclinado hacia el usuario y ocular
  m.agregar('cuerpo_blanco', caja(0.05, 0.05, 0.09, 0, 0.263, 0.03));
  const incl = [0, Math.cos(30 * RAD), Math.sin(30 * RAD)];
  const sobre = (origen, largo) => [origen[0] + incl[0] * largo, origen[1] + incl[1] * largo, origen[2] + incl[2] * largo];
  const inicioTubo = [0, 0.275, 0.04];
  const finTubo = sobre(inicioTubo, 0.05);
  const finOcular = sobre(finTubo, 0.025);
  m.agregar('plastico_negro', troncoEntre(inicioTubo, finTubo, 0.022, 0.02, 16));
  m.agregar('metal_plata', troncoEntre(finTubo, finOcular, 0.014, 0.012, 14));
  m.agregar('plastico_negro', troncoEntre(finOcular, sobre(finOcular, 0.01), 0.016, 0.016, 14));

  // Revólver con 3 objetivos
  m.agregar('metal_plata', trasladar(cilindro(0.03, 0.014, 20), 0, 0.231, 0.03));
  [[90, 0.042], [210, 0.032], [330, 0.052]].forEach(([azimut, largo]) => {
    const dx = Math.cos(azimut * RAD), dz = Math.sin(azimut * RAD);
    const a = [0.018 * dx, 0.224, 0.03 + 0.018 * dz];
    const inclinacion = 18 * RAD;
    const b = [a[0] + largo * Math.sin(inclinacion) * dx, a[1] - largo * Math.cos(inclinacion), a[2] + largo * Math.sin(inclinacion) * dz];
    const medio = a.map((v, i) => v + (b[i] - v) * 0.65);
    m.agregar('plastico_negro', troncoEntre(a, medio, 0.011, 0.0095, 12));
    m.agregar('metal_plata', troncoEntre(medio, b, 0.0095, 0.006, 12));
  });

  // Perillas de enfoque a ambos lados del brazo
  const [zPerilla, yPerilla] = arco(-25);
  for (const lado of [-1, 1]) {
    m.agregar('metal_plata', trasladar(rotarZ(cilindro(0.02, 0.022, 16), 90), lado * 0.0335, yPerilla, zPerilla));
    m.agregar('plastico_negro', trasladar(rotarZ(cilindro(0.012, 0.012, 12), 90), lado * 0.0505, yPerilla, zPerilla));
  }

  // Platina con portaobjetos y muestra
  m.agregar('plastico_negro', caja(0.05, 0.03, 0.045, 0, 0.12, -0.051));
  m.agregar('base_negra', caja(0.12, 0.012, 0.12, 0, 0.13, 0.02));
  m.agregar('portaobjetos', caja(0.076, 0.0016, 0.026, 0, 0.1368, 0.03));
  m.agregar('muestra_rosa', caja(0.012, 0.0008, 0.012, 0, 0.1384, 0.03));
  return m;
}

// ---------------------------------------------------------------------
// Doble hélice de ADN (~1,2 m de alto)
// ---------------------------------------------------------------------
function construirADN() {
  const m = new Modelo('adn');
  m.material('cadena_roja', '#d62839', 0.1, 0.5);
  m.material('cadena_azul', '#1f6fd1', 0.1, 0.5);
  m.material('adenina_verde', '#43a047', 0.0, 0.6);
  m.material('timina_naranja', '#fb8c00', 0.0, 0.6);
  m.material('guanina_amarilla', '#fdd835', 0.0, 0.6);
  m.material('citosina_cian', '#26c6da', 0.0, 0.6);
  m.material('pedestal_gris', '#3b3d44', 0.3, 0.6);
  m.material('varilla_gris', '#9aa0a8', 0.5, 0.5);

  const base = { A: 'adenina_verde', T: 'timina_naranja', G: 'guanina_amarilla', C: 'citosina_cian' };
  const pares = ['AT', 'GC', 'TA', 'CG', 'GC', 'AT', 'AT', 'CG', 'TA', 'GC', 'CG', 'AT'];
  const radioHelice = 0.12, radioEsfera = 0.028, puntosPorVuelta = 12, puntos = 25;

  m.agregar('pedestal_gris', trasladar(cono(0.2, 0.18, 0.06, 24), 0, 0.03, 0));
  m.agregar('varilla_gris', trasladar(cilindro(0.008, 1.1, 8), 0, 0.61, 0));

  const posicion = (j, desfase) => {
    const t = (j * 2 * Math.PI) / puntosPorVuelta + desfase;
    return [radioHelice * Math.cos(t), 0.14 + j * 0.0435, -radioHelice * Math.sin(t)];
  };
  const cadenas = [['cadena_roja', 0], ['cadena_azul', Math.PI]];
  for (const [material, desfase] of cadenas) {
    for (let j = 0; j < puntos; j++) {
      const p = posicion(j, desfase);
      m.agregar(material, trasladar(esfera(radioEsfera, 6, 4), ...p));
      if (j > 0) m.agregar(material, varilla(posicion(j - 1, desfase), p, 0.012, 4, false));
    }
  }
  // Peldaños: cada mitad toma el color de su base nitrogenada
  for (let j = 0; j < puntos; j++) {
    const a = posicion(j, 0), b = posicion(j, Math.PI), centro = [0, a[1], 0];
    const par = pares[j % pares.length];
    m.agregar(base[par[0]], varilla(a, centro, 0.009, 4, false));
    m.agregar(base[par[1]], varilla(centro, b, 0.009, 4, false));
  }
  return m;
}

// ---------------------------------------------------------------------
// Camión de carga sencillo (~6 x 2,5 x 3 m; largo x ancho x alto)
// ---------------------------------------------------------------------
function construirCamion() {
  const m = new Modelo('camion');
  m.material('cabina_roja', '#c62828', 0.2, 0.5);
  m.material('caja_blanca', '#eceff1', 0.1, 0.6);
  m.material('franja_azul', '#1565c0', 0.1, 0.6);
  m.material('chasis_gris', '#3b3f45', 0.4, 0.7);
  m.material('cristal_oscuro', '#25465c', 0.2, 0.4);
  m.material('llanta_negra', '#1b1b1d', 0.0, 0.9);
  m.material('rin_gris', '#9ea3aa', 0.6, 0.4);
  m.material('faro_amarillo', '#fff3b0', 0.0, 0.4, '#fff3b0');
  m.material('luz_trasera_roja', '#e53935', 0.0, 0.5, '#e53935');
  m.material('parachoques_gris', '#7d838b', 0.4, 0.6);
  m.material('parrilla_negra', '#2b2e33', 0.3, 0.6);
  m.material('linea_puerta', '#4a4d52', 0.1, 0.7);

  m.agregar('chasis_gris', caja(1.7, 0.4, 5.7, 0, 0.75, -0.05));
  const ejes = [1.9, -1.3, -2.3];
  for (const z of ejes) {
    m.agregar('chasis_gris', trasladar(rotarZ(cilindro(0.08, 2.2, 10), 90), 0, 0.5, z));
    for (const x of [-1.09, 1.09]) {
      m.agregar('llanta_negra', trasladar(rotarZ(cilindro(0.5, 0.28, 20), 90), x, 0.5, z));
      m.agregar('rin_gris', trasladar(rotarZ(cilindro(0.3, 0.3, 16), 90), x, 0.5, z));
      m.agregar('chasis_gris', trasladar(rotarZ(cilindro(0.12, 0.32, 10), 90), x, 0.5, z));
    }
  }

  // Caja de carga con franja azul y puertas traseras
  m.agregar('caja_blanca', caja(2.36, 1.95, 3.89, 0, 2.025, -1.045));
  for (const lado of [-1, 1]) m.agregar('franja_azul', caja(0.02, 0.25, 3.89, lado * 1.19, 1.5, -1.045));
  m.agregar('linea_puerta', caja(0.02, 1.9, 0.01, 0, 2.025, -2.995));
  m.agregar('parachoques_gris', caja(2.0, 0.25, 0.15, 0, 0.675, -2.925));
  for (const lado of [-1, 1]) m.agregar('luz_trasera_roja', caja(0.25, 0.15, 0.01, lado * 0.95, 1.2, -2.995));

  // Cabina con parabrisas, ventanas laterales, parrilla y faros
  m.agregar('cabina_roja', caja(2.3, 1.45, 1.95, 0, 1.775, 1.975));
  m.agregar('cristal_oscuro', caja(1.9, 0.75, 0.05, 0, 1.95, 2.975));
  for (const lado of [-1, 1]) {
    m.agregar('cristal_oscuro', caja(0.04, 0.7, 1.0, lado * 1.16, 1.95, 2.2));
    m.agregar('linea_puerta', caja(0.02, 1.3, 0.02, lado * 1.155, 1.7, 1.65));
    m.agregar('faro_amarillo', caja(0.3, 0.2, 0.04, lado * 0.95, 1.3, 2.97));
  }
  m.agregar('parrilla_negra', caja(1.5, 0.5, 0.04, 0, 1.3, 2.97));
  m.agregar('parachoques_gris', caja(2.3, 0.25, 0.2, 0, 0.82, 2.9));
  return m;
}

// ---------------------------------------------------------------------
// Maqueta del edificio escolar (~1,0 x 0,6 m de base, ~0,35 m de alto)
// ---------------------------------------------------------------------
function construirMaquetaEdificio() {
  const m = new Modelo('maqueta_edificio');
  m.material('pasto_verde', '#4f9a3b', 0.0, 0.9);
  m.material('banqueta_gris', '#c8c5bd', 0.0, 0.8);
  m.material('muro_crema', '#eadfc8', 0.0, 0.8);
  m.material('acento_guinda', '#742143', 0.1, 0.6);
  m.material('ventana_azul', '#3f6a8a', 0.3, 0.4);
  m.material('puerta_oscura', '#2a3441', 0.2, 0.5);
  m.material('columna_blanca', '#f2f2f2', 0.0, 0.6);
  m.material('azotea_gris', '#8a8d93', 0.1, 0.7);
  m.material('tronco_cafe', '#6d4c2f', 0.0, 0.9);
  m.material('copa_verde_oscuro', '#2e7d32', 0.0, 0.85);
  m.material('copa_verde_claro', '#4caf50', 0.0, 0.85);

  m.agregar('pasto_verde', caja(1.0, 0.03, 0.6, 0, 0.015, 0));
  m.agregar('banqueta_gris', caja(0.92, 0.008, 0.06, 0, 0.034, 0.23), caja(0.12, 0.008, 0.1, 0, 0.034, 0.15));

  // Edificio de 2 pisos, cornisa y losa de techo en el color del proyecto
  m.agregar('muro_crema', caja(0.8, 0.28, 0.3, 0, 0.17, -0.05));
  m.agregar('acento_guinda', caja(0.81, 0.012, 0.31, 0, 0.17, -0.05), caja(0.82, 0.02, 0.32, 0, 0.32, -0.05));
  m.agregar('azotea_gris', caja(0.1, 0.02, 0.08, 0.2, 0.34, -0.1), caja(0.07, 0.02, 0.06, -0.22, 0.34, -0.12));

  // Franjas de ventanas (al frente, el piso bajo deja libre la entrada)
  for (const [piso, y] of [[1, 0.1], [2, 0.24]]) {
    for (let k = 0; k < 8; k++) {
      const x = -0.315 + k * 0.09;
      if (piso === 1 && Math.abs(x) < 0.1) continue;
      m.agregar('ventana_azul', caja(0.07, 0.055, 0.004, x, y, 0.102));
    }
    for (const lado of [-1, 1]) {
      for (const z of [-0.15, -0.05, 0.05]) m.agregar('ventana_azul', caja(0.004, 0.055, 0.07, lado * 0.402, y, z));
    }
  }

  // Entrada con marquesina y dos columnas
  m.agregar('columna_blanca', caja(0.09, 0.11, 0.004, 0, 0.085, 0.102));
  m.agregar('puerta_oscura', caja(0.07, 0.1, 0.006, 0, 0.08, 0.103));
  m.agregar('acento_guinda', caja(0.26, 0.012, 0.1, 0, 0.146, 0.15));
  for (const lado of [-1, 1]) m.agregar('columna_blanca', trasladar(cilindro(0.006, 0.11, 10), lado * 0.11, 0.085, 0.19));

  // Árboles: tronco + copa esférica o cónica
  const arboles = [
    [-0.455, 0.14, 'esfera'], [0.455, 0.14, 'cono'], [-0.455, -0.1, 'cono'], [0.455, -0.1, 'esfera'],
    [-0.3, -0.25, 'esfera'], [0.3, -0.25, 'cono'], [0, -0.25, 'esfera'],
  ];
  for (const [x, z, tipo] of arboles) {
    m.agregar('tronco_cafe', trasladar(cono(0.009, 0.006, 0.05, 8), x, 0.055, z));
    if (tipo === 'esfera') m.agregar('copa_verde_claro', trasladar(esfera(0.04, 8, 5), x, 0.11, z));
    else m.agregar('copa_verde_oscuro', trasladar(cono(0.045, 0, 0.11, 10), x, 0.115, z));
  }
  return m;
}

// ---------------------------------------------------------------------
// Estación de cómputo (escritorio 1,2 x 0,6 x 0,75 m, con monitor ~1,2 m)
// ---------------------------------------------------------------------
function construirComputadora() {
  const m = new Modelo('computadora');
  m.material('escritorio_madera', '#b88b5a', 0.0, 0.7);
  m.material('estructura_gris', '#4d5259', 0.5, 0.5);
  m.material('monitor_negro', '#16181c', 0.1, 0.5);
  m.material('pantalla_azul', '#1e63d6', 0.0, 0.4, '#1e63d6');
  m.material('barra_tareas', '#0d3b8c', 0.0, 0.4, '#0d3b8c');
  m.material('ventana_clara', '#dbe9ff', 0.0, 0.4, '#8aa8d6');
  m.material('teclado_base', '#2b2e34', 0.1, 0.6);
  m.material('tecla_gris', '#c9ccd2', 0.0, 0.6);
  m.material('raton_claro', '#e2e4e8', 0.0, 0.5);
  m.material('alfombrilla', '#2a2f45', 0.0, 0.9);
  m.material('torre_gris', '#2f3237', 0.2, 0.6);
  m.material('detalle_cian', '#26c6da', 0.0, 0.5, '#26c6da');
  m.material('ranura_negra', '#0b0c0e', 0.0, 0.7);

  // Escritorio
  m.agregar('escritorio_madera', caja(1.2, 0.03, 0.6, 0, 0.735, 0));
  for (const x of [-0.56, 0.56]) {
    for (const z of [-0.26, 0.26]) m.agregar('estructura_gris', caja(0.04, 0.72, 0.04, x, 0.36, z));
  }

  // Monitor sobre su base, con pantalla azul
  m.agregar('monitor_negro', caja(0.22, 0.012, 0.16, 0, 0.756, -0.14));
  m.agregar('monitor_negro', caja(0.05, 0.12, 0.04, 0, 0.81, -0.14));
  m.agregar('monitor_negro', caja(0.56, 0.34, 0.03, 0, 1.02, -0.125));
  m.agregar('pantalla_azul', caja(0.52, 0.3, 0.003, 0, 1.02, -0.1085));
  m.agregar('barra_tareas', caja(0.52, 0.025, 0.002, 0, 0.8825, -0.107));
  m.agregar('ventana_clara', caja(0.26, 0.15, 0.002, -0.05, 1.04, -0.107));

  // Teclado con teclas, ratón y alfombrilla
  m.agregar('teclado_base', caja(0.44, 0.02, 0.15, -0.02, 0.76, 0.15));
  for (let fila = 0; fila < 4; fila++) {
    for (let k = 0; k < 13; k++) {
      m.agregar('tecla_gris', caja(0.027, 0.006, 0.022, -0.02 + (k - 6) * 0.0325, 0.773, 0.15 + (fila - 2) * 0.027));
    }
  }
  m.agregar('tecla_gris', caja(0.2, 0.006, 0.022, -0.02, 0.773, 0.15 + 2 * 0.027));
  m.agregar('alfombrilla', caja(0.22, 0.003, 0.19, 0.36, 0.7515, 0.15));
  m.agregar('raton_claro', trasladar(escalar(esfera(1, 10, 6), 0.03, 0.0165, 0.05), 0.36, 0.753 + 0.0165, 0.15));

  // Torre de la computadora en el piso, bajo el escritorio
  m.agregar('torre_gris', caja(0.2, 0.42, 0.42, 0.38, 0.21, 0));
  m.agregar('ranura_negra', caja(0.15, 0.016, 0.004, 0.38, 0.35, 0.212), caja(0.15, 0.016, 0.004, 0.38, 0.32, 0.212));
  for (let k = 0; k < 4; k++) m.agregar('ranura_negra', caja(0.14, 0.008, 0.004, 0.38, 0.05 + k * 0.022, 0.212));
  m.agregar('detalle_cian', trasladar(rotarX(cilindro(0.012, 0.006, 12), 90), 0.38, 0.2, 0.213));
  return m;
}

// =====================================================================
// MODELOS NUEVOS (lugares sin modelo)
// =====================================================================

/** Pequeño árbol para las maquetas (tronco + copa de icosaedro). Requiere los materiales de árbol. */
function arbolMaqueta(m, x, z, yBase = 0, giro = 0) {
  m.agregar('tronco_cafe', conoBase(0.009, 0.006, 0.05, x, yBase, z, 8));
  m.agregar('copa_verde_claro', colocar(icosaedro(0.04), giro, x, yBase + 0.09, z));
}

/** Silla giratoria de oficina; sin girar mira a +Z. `respaldo` = alto del respaldo en metros. */
function agregarSillaGiratoria(m, { x, z, giro, respaldo, tapiz, estructura, brazos = true }) {
  const poner = (material, g) => m.agregar(material, colocar(g, giro, x, 0, z));
  // Base de cinco patas con ruedas y columna central
  for (let i = 0; i < 5; i++) {
    const t = i * 72 * RAD, r = 0.27;
    const punta = [r * Math.cos(t), 0.05, r * Math.sin(t)];
    poner(estructura, varilla([0, 0.1, 0], punta, 0.016, 5));
    poner('rueda_negra', trasladar(esfera(0.03, 6, 4), punta[0], 0.03, punta[2]));
  }
  poner(estructura, cilindroBase(0.025, 0.36, 0, 0.1, 0, 8));
  // Asiento, respaldo inclinado hacia atrás y apoyabrazos
  poner(tapiz, cajaBase(0.5, 0.08, 0.5, 0, 0.45, 0));
  poner(tapiz, trasladar(rotarX(caja(0.46, respaldo, 0.07), -8), 0, 0.53 + respaldo / 2, -0.26));
  if (brazos) {
    for (const lado of [-1, 1]) {
      poner(estructura, cajaBase(0.05, 0.04, 0.3, lado * 0.29, 0.66, -0.02));
      poner(estructura, cajaBase(0.035, 0.13, 0.035, lado * 0.29, 0.53, 0.06));
    }
  }
}

// ---------------------------------------------------------------------
// Árbol del jardín: jardinera con árbol y una banca (~3,3 x 4,2 x 1,5 m)
// ---------------------------------------------------------------------
function construirArbolJardin() {
  const m = new Modelo('arbol_jardin');
  m.material('concreto_jardinera', '#b9b3a6', 0.0, 0.85);
  m.material('tierra_oscura', '#5a4631', 0.0, 0.95);
  m.material('tronco_cafe', '#6d4c2f', 0.0, 0.9);
  m.material('copa_verde_oscuro', '#2e7d32', 0.0, 0.85);
  m.material('copa_verde_claro', '#4caf50', 0.0, 0.85);
  m.material('madera_banca', '#a1703f', 0.0, 0.7);
  m.material('metal_banca', '#3a3d42', 0.5, 0.5);

  // Jardinera cuadrada de 1,5 m con tierra
  const lado = 1.5, grosor = 0.12, alto = 0.4, mitad = (lado - grosor) / 2;
  m.agregar(
    'concreto_jardinera',
    cajaBase(lado, alto, grosor, 0, 0, mitad), cajaBase(lado, alto, grosor, 0, 0, -mitad),
    cajaBase(grosor, alto, lado - 2 * grosor, mitad, 0, 0), cajaBase(grosor, alto, lado - 2 * grosor, -mitad, 0, 0),
  );
  m.agregar('tierra_oscura', cajaBase(lado - 2 * grosor - 0.004, 0.36, lado - 2 * grosor - 0.004, 0, 0, 0));

  // Tronco, dos ramas y copa de cinco icosaedros
  m.agregar('tronco_cafe', conoBase(0.16, 0.09, 2.1, 0, 0.36, 0, 8));
  m.agregar('tronco_cafe', varilla([0, 1.9, 0], [0.45, 2.6, 0.1], 0.05, 6), varilla([0, 2.1, 0], [-0.4, 2.7, -0.1], 0.045, 6));
  const copas = [
    [0, 3.05, 0, 1.0, 0.85, 'copa_verde_oscuro'], [0.7, 2.75, 0.25, 0.7, 1, 'copa_verde_claro'],
    [-0.65, 2.85, -0.15, 0.75, 1, 'copa_verde_claro'], [0.1, 3.75, -0.05, 0.65, 1, 'copa_verde_oscuro'],
    [-0.1, 2.9, 0.7, 0.6, 1, 'copa_verde_oscuro'],
  ];
  copas.forEach(([x, y, z, r, achatado, material], i) => {
    m.agregar(material, colocar(escalar(icosaedro(r), 1, achatado, 1), i * 23, x, y, z));
  });

  // Banca de madera con respaldo, a la derecha de la jardinera
  const bx = 1.7;
  for (const z of [0.14, 0, -0.14]) m.agregar('madera_banca', cajaBase(1.5, 0.04, 0.12, bx, 0.43, z));
  for (const y of [0.64, 0.78]) m.agregar('madera_banca', trasladar(rotarX(caja(1.5, 0.1, 0.025), -12), bx, y, -0.24));
  const alturaPoste = 0.96;
  for (const lado of [-0.68, 0.68]) {
    m.agregar('metal_banca', cajaBase(0.05, 0.62, 0.05, bx + lado, 0, 0.17));
    m.agregar('metal_banca', trasladar(rotarX(caja(0.05, alturaPoste, 0.05), -8), bx + lado, (alturaPoste / 2) * Math.cos(8 * RAD), -0.21));
    m.agregar('metal_banca', cajaBase(0.05, 0.04, 0.42, bx + lado, 0.62, -0.02));
  }
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Auto compacto sobre su cajón de estacionamiento (2,7 x 1,5 x 5,4 m)
// ---------------------------------------------------------------------
function construirAuto() {
  const m = new Modelo('auto');
  m.material('asfalto', '#4a4d52', 0.0, 0.95);
  m.material('pintura_blanca', '#f2f2f2', 0.0, 0.8);
  m.material('tope_amarillo', '#d9a72b', 0.0, 0.7);
  m.material('carroceria_azul', '#2f5f8f', 0.3, 0.4);
  m.material('cristal_oscuro', '#25465c', 0.2, 0.3);
  m.material('llanta_negra', '#1b1b1d', 0.0, 0.9);
  m.material('rin_gris', '#9ea3aa', 0.6, 0.4);
  m.material('parachoques_gris', '#7d838b', 0.4, 0.6);
  m.material('detalle_negro', '#2b2e33', 0.3, 0.6);
  m.material('faro_amarillo', '#fff3b0', 0.0, 0.4, '#fff3b0');
  m.material('luz_trasera_roja', '#e53935', 0.0, 0.5, '#e53935');

  // Cajón de estacionamiento: piso, líneas pintadas y tope de concreto al frente (+Z)
  m.agregar('asfalto', caja(2.7, 0.03, 5.4, 0, -0.015, 0));
  for (const x of [-1.25, 1.25]) m.agregar('pintura_blanca', cajaBase(0.1, 0.006, 5.0, x, 0, 0));
  m.agregar('pintura_blanca', cajaBase(2.6, 0.006, 0.1, 0, 0, -2.55));
  m.agregar('tope_amarillo', cajaBase(1.6, 0.12, 0.18, 0, 0, 2.4));

  // Ruedas con rin y un arco oscuro detrás de cada una
  for (const x of [-0.8, 0.8]) {
    for (const z of [-1.25, 1.25]) {
      m.agregar('llanta_negra', trasladar(rotarZ(cilindro(0.32, 0.24, 18), 90), x, 0.32, z));
      m.agregar('rin_gris', trasladar(rotarZ(cilindro(0.2, 0.26, 12), 90), x, 0.32, z));
      m.agregar('detalle_negro', trasladar(rotarZ(cilindro(0.37, 0.02, 18), 90), Math.sign(x) * 0.895, 0.32, z));
    }
  }

  // Carrocería, cofre y cajuela
  m.agregar('carroceria_azul', cajaBase(1.8, 0.5, 4.0, 0, 0.35, 0), cajaBase(1.74, 0.08, 1.1, 0, 0.85, 1.4), cajaBase(1.74, 0.08, 0.7, 0, 0.85, -1.6));
  m.agregar('parachoques_gris', cajaBase(1.84, 0.14, 0.1, 0, 0.38, 2.05), cajaBase(1.84, 0.14, 0.1, 0, 0.38, -2.05));
  m.agregar('detalle_negro', cajaBase(0.7, 0.1, 0.03, 0, 0.55, 2.0));
  m.agregar('faro_amarillo', ...[-1, 1].map((l) => cajaBase(0.32, 0.12, 0.04, l * 0.62, 0.62, 2.0)));
  m.agregar('luz_trasera_roja', ...[-1, 1].map((l) => cajaBase(0.32, 0.1, 0.04, l * 0.65, 0.65, -2.04)));
  m.agregar('pintura_blanca', cajaBase(0.5, 0.12, 0.012, 0, 0.56, -2.012)); // placa en blanco

  // Cabina de vidrio con techo y poste central
  const cabina = hexaedro([
    [-0.86, 0.85, -1.15], [0.86, 0.85, -1.15], [0.86, 0.85, 0.85], [-0.86, 0.85, 0.85],
    [-0.72, 1.4, -0.7], [0.72, 1.4, -0.7], [0.72, 1.4, 0.25], [-0.72, 1.4, 0.25],
  ]);
  m.agregar('cristal_oscuro', cabina);
  m.agregar('carroceria_azul', cajaBase(1.5, 0.04, 1.0, 0, 1.4, -0.225));
  for (const l of [-1, 1]) {
    m.agregar('carroceria_azul', hexaedro([
      [l * 0.858, 0.85, -0.12], [l * 0.872, 0.85, -0.12], [l * 0.872, 0.85, -0.18], [l * 0.858, 0.85, -0.18],
      [l * 0.718, 1.4, -0.12], [l * 0.732, 1.4, -0.12], [l * 0.732, 1.4, -0.18], [l * 0.718, 1.4, -0.18],
    ]));
    // líneas de puertas, manijas y espejo
    for (const z of [0.5, -0.7]) m.agregar('detalle_negro', cajaBase(0.012, 0.46, 0.015, l * 0.903, 0.38, z));
    for (const z of [0.15, -0.95]) m.agregar('detalle_negro', cajaBase(0.015, 0.025, 0.14, l * 0.91, 0.72, z));
    m.agregar('carroceria_azul', cajaBase(0.08, 0.08, 0.12, l * 0.94, 0.95, 0.6));
  }
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Pupitre con paleta y pizarrón (2,0 x 1,6 x 2,0 m; pupitre ~0,8 m)
// ---------------------------------------------------------------------
function construirPupitre() {
  const m = new Modelo('pupitre');
  m.material('piso_vinilo', '#cfd3d6', 0.0, 0.8);
  m.material('madera_pupitre', '#c9a772', 0.0, 0.7);
  m.material('tubo_gris', '#4d5259', 0.5, 0.5);
  m.material('marco_madera', '#6b4a2f', 0.0, 0.75);
  m.material('pizarron_verde', '#2f5a4a', 0.0, 0.85);
  m.material('gis_blanco', '#f2f2f2', 0.0, 0.8);
  m.material('borrador_oscuro', '#2a2a2a', 0.0, 0.9);

  m.agregar('piso_vinilo', caja(2.0, 0.02, 1.8, 0, -0.01, -0.15));

  // Pupitre (se construye mirando a +Z y se gira para que mire al pizarrón)
  const pieza = (material, g) => m.agregar(material, colocar(g, 180, 0, 0, 0.35));
  for (const x of [-0.18, 0.18]) {
    pieza('tubo_gris', varilla([x, 0, 0.17], [x, 0.43, 0.17], 0.012, 8));
    pieza('tubo_gris', varilla([x, 0, -0.17], [x, 0.44, -0.17], 0.012, 8), varilla([x, 0.44, -0.17], [x, 0.76, -0.2], 0.012, 8));
    pieza('tubo_gris', varilla([x, 0.2, -0.17], [x, 0.2, 0.17], 0.01, 6));
  }
  pieza('tubo_gris', varilla([-0.18, 0.2, 0.17], [0.18, 0.2, 0.17], 0.01, 6), varilla([-0.18, 0.2, -0.17], [0.18, 0.2, -0.17], 0.01, 6));
  pieza('madera_pupitre', cajaBase(0.4, 0.025, 0.4, 0, 0.42, 0));
  pieza('madera_pupitre', trasladar(rotarX(caja(0.38, 0.2, 0.02), -8), 0, 0.64, -0.19));
  // Paleta a la derecha de quien se sienta, sobre un tubo
  pieza('tubo_gris', varilla([-0.18, 0.43, 0.05], [-0.18, 0.7, 0.05], 0.012, 8));
  pieza('madera_pupitre', cajaBase(0.44, 0.025, 0.4, -0.4, 0.7, 0.1));

  // Pizarrón de pie con bastidor, charola, gis y borrador
  for (const x of [-0.82, 0.82]) {
    m.agregar('marco_madera', cajaBase(0.06, 1.6, 0.06, x, 0, -0.75), cajaBase(0.06, 0.05, 0.5, x, 0, -0.75));
  }
  m.agregar('marco_madera', cajaBase(1.58, 0.95, 0.05, 0, 0.575, -0.75), cajaBase(1.5, 0.03, 0.08, 0, 0.53, -0.71));
  m.agregar('pizarron_verde', cajaBase(1.46, 0.83, 0.01, 0, 0.635, -0.722));
  m.agregar('gis_blanco', cajaBase(0.08, 0.012, 0.012, -0.3, 0.56, -0.70));
  m.agregar('borrador_oscuro', cajaBase(0.12, 0.04, 0.05, 0.3, 0.56, -0.71));
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Maqueta del domo geodésico (0,9 x 0,38 x 0,9 m; domo de 0,68 m)
// ---------------------------------------------------------------------
function construirDomo() {
  const m = new Modelo('domo');
  m.material('pasto_verde', '#4f9a3b', 0.0, 0.9);
  m.material('plaza_gris', '#c8c5bd', 0.0, 0.8);
  m.material('base_guinda', '#742143', 0.1, 0.6);
  m.material('panel_claro', '#b7d3e2', 0.2, 0.35);
  m.material('panel_azul', '#7fa8c4', 0.2, 0.35);
  m.material('arista_gris', '#3f434a', 0.5, 0.5);
  m.material('tronco_cafe', '#6d4c2f', 0.0, 0.9);
  m.material('copa_verde_claro', '#4caf50', 0.0, 0.85);

  m.agregar('pasto_verde', cajaBase(0.9, 0.03, 0.9, 0, 0, 0));
  m.agregar('plaza_gris', cilindroBase(0.42, 0.012, 0, 0.03, 0, 28));
  m.agregar('base_guinda', cilindroBase(0.355, 0.02, 0, 0.042, 0, 28));

  // Media esfera de un icosaedro de frecuencia 2 (40 triángulos), con sus aristas
  const radio = 0.34, yBase = 0.062;
  const { vertices, caras } = icosaedroBase();
  const medio = (a, b) => {
    const p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const largo = Math.hypot(...p);
    return p.map((v) => v / largo);
  };
  const triangulos = [];
  for (const [i, j, k] of caras) {
    const a = vertices[i], b = vertices[j], c = vertices[k];
    const ab = medio(a, b), bc = medio(b, c), ca = medio(c, a);
    for (const t of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) {
      if (t.every((p) => p[1] > -1e-9)) triangulos.push(t.map((p) => p.map((v) => v * radio)));
    }
  }
  const aristas = new Map();
  const clave = (p) => p.map((v) => Math.round(v * 1e5)).join(',');
  triangulos.forEach((t, indice) => {
    const alto = (t[0][1] + t[1][1] + t[2][1]) / 3 > radio * 0.55;
    const [a, b, c] = t;
    m.agregar(alto ? 'panel_claro' : 'panel_azul', haciaAfuera([[...a, ...b, ...c]], [0, 0, 0]).map((v) => v));
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const k = [clave(p), clave(q)].sort().join('|');
      if (!aristas.has(k)) aristas.set(k, [p, q]);
    }
  });
  const sube = (p) => [p[0], p[1] + yBase, p[2]];
  for (const [p, q] of aristas.values()) m.agregar('arista_gris', varilla(sube(p), sube(q), 0.005, 4, false));
  // El domo se levanta sobre la base: los paneles también
  m.triangulos.set('panel_claro', trasladar(m.triangulos.get('panel_claro'), 0, yBase, 0));
  m.triangulos.set('panel_azul', trasladar(m.triangulos.get('panel_azul'), 0, yBase, 0));

  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [0.38, 0.38], [-0.38, 0.38]]) arbolMaqueta(m, x, z, 0.03);
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Ventanilla de trámites (2,4 x 2,5 x 1,8 m)
// ---------------------------------------------------------------------
function construirVentanilla() {
  const m = new Modelo('ventanilla');
  m.material('piso_gris', '#cfd3d6', 0.0, 0.8);
  m.material('muro_crema', '#e7e0cf', 0.0, 0.8);
  m.material('mostrador_guinda', '#742143', 0.1, 0.6);
  m.material('panel_guinda_claro', '#8a3558', 0.1, 0.6);
  m.material('cubierta_madera', '#b88b5a', 0.0, 0.65);
  m.material('marco_aluminio', '#9ea3aa', 0.6, 0.4);
  m.material('vidrio', '#a8d0e0', 0.0, 0.1, null, 0.3);
  m.material('letrero_blanco', '#f4f4f1', 0.0, 0.6);
  m.material('folder_manila', '#d9b36c', 0.0, 0.7);
  m.material('papel_blanco', '#f2f2f2', 0.0, 0.6);
  m.material('zocalo_oscuro', '#2f3238', 0.2, 0.6);

  m.agregar('piso_gris', caja(2.4, 0.02, 1.8, 0, -0.01, 0.2));
  // Muro con la abertura de la ventanilla (1,0 x 0,9 m, de 1,10 a 2,00 m)
  const zm = -0.15;
  m.agregar('muro_crema', cajaBase(0.5, 2.5, 0.12, -0.75, 0, zm), cajaBase(0.5, 2.5, 0.12, 0.75, 0, zm),
    cajaBase(1.0, 1.1, 0.12, 0, 0, zm), cajaBase(1.0, 0.5, 0.12, 0, 2.0, zm));
  m.agregar('marco_aluminio', cajaBase(1.0, 0.03, 0.15, 0, 1.1, zm), cajaBase(1.0, 0.03, 0.15, 0, 1.97, zm),
    cajaBase(0.03, 0.9, 0.15, -0.485, 1.1, zm), cajaBase(0.03, 0.9, 0.15, 0.485, 1.1, zm), cajaBase(0.94, 0.02, 0.02, 0, 1.38, zm));
  m.agregar('vidrio', cajaBase(0.94, 0.55, 0.012, 0, 1.4, zm)); // deja libre el paso de documentos
  // Letrero en blanco sobre la abertura
  m.agregar('mostrador_guinda', cajaBase(0.9, 0.2, 0.03, 0, 2.15, -0.075));
  m.agregar('letrero_blanco', cajaBase(0.84, 0.14, 0.006, 0, 2.18, -0.057));

  // Mostrador con cubierta de madera y tableros al frente
  m.agregar('mostrador_guinda', cajaBase(2.0, 0.98, 0.45, 0, 0, 0.135));
  m.agregar('zocalo_oscuro', cajaBase(1.9, 0.08, 0.02, 0, 0, 0.37));
  m.agregar('panel_guinda_claro', cajaBase(0.8, 0.7, 0.01, -0.5, 0.2, 0.365), cajaBase(0.8, 0.7, 0.01, 0.5, 0.2, 0.365));
  m.agregar('cubierta_madera', cajaBase(2.1, 0.04, 0.55, 0, 0.98, 0.185));

  // Folder con hojas sobre el mostrador
  const folder = unir(cajaBase(0.24, 0.012, 0.32, 0, 0, 0), cajaBase(0.07, 0.012, 0.03, 0.06, 0, 0.175));
  m.agregar('folder_manila', colocar(folder, 12, -0.35, 1.02, 0.22));
  m.agregar('papel_blanco', colocar(cajaBase(0.2, 0.01, 0.28, 0, 0.012, 0), 12, -0.35, 1.02, 0.22));
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Atril de conferencias con micrófono (0,64 x 1,3 x 0,52 m)
// ---------------------------------------------------------------------
function construirAtril() {
  const m = new Modelo('atril');
  m.material('madera_oscura', '#5a3a22', 0.0, 0.7);
  m.material('madera_media', '#7a5233', 0.0, 0.65);
  m.material('zocalo_negro', '#25282e', 0.3, 0.5);
  m.material('placa_guinda', '#742143', 0.1, 0.6);
  m.material('cuello_metal', '#3a3d42', 0.6, 0.4);
  m.material('microfono_negro', '#17181b', 0.2, 0.5);
  m.material('rejilla_plata', '#b8bdc5', 0.7, 0.35);

  m.agregar('zocalo_negro', cajaBase(0.7, 0.08, 0.55, 0, 0, 0));
  // Cuerpo con la cubierta inclinada hacia quien habla (más alta al frente, +Z)
  m.agregar('madera_oscura', hexaedro([
    [-0.32, 0.08, -0.26], [0.32, 0.08, -0.26], [0.32, 0.08, 0.26], [-0.32, 0.08, 0.26],
    [-0.32, 1.02, -0.26], [0.32, 1.02, -0.26], [0.32, 1.12, 0.26], [-0.32, 1.12, 0.26],
  ]));
  m.agregar('madera_media', hexaedro([
    [-0.34, 1.02, -0.27], [0.34, 1.02, -0.27], [0.34, 1.12, 0.27], [-0.34, 1.12, 0.27],
    [-0.34, 1.034, -0.27], [0.34, 1.034, -0.27], [0.34, 1.134, 0.27], [-0.34, 1.134, 0.27],
  ]));
  m.agregar('madera_media', cajaBase(0.64, 0.05, 0.03, 0, 1.12, 0.255)); // tope al frente para los papeles
  m.agregar('placa_guinda', cajaBase(0.34, 0.5, 0.012, 0, 0.3, 0.266)); // frente liso, sin logotipo

  // Micrófono de cuello de ganso: base, tramo recto, arco hacia quien habla y cápsula
  const z0 = 0.12, ySup = 1.02 + ((z0 + 0.27) / 0.54) * 0.1 + 0.014;
  m.agregar('zocalo_negro', cilindroBase(0.028, 0.02, 0.18, ySup, z0, 12));
  const yRecto = ySup + 0.02 + 0.12, rArco = 0.09;
  let previo = [0.18, ySup + 0.02, z0];
  const tramo = (p, material = 'cuello_metal') => {
    m.agregar(material, varilla(previo, p, 0.006, 6));
    previo = p;
  };
  tramo([0.18, yRecto, z0]);
  for (let g = 15; g <= 110; g += 15) {
    tramo([0.18, yRecto + rArco * Math.sin(g * RAD), z0 - rArco * (1 - Math.cos(g * RAD))]);
  }
  const dir = [0, Math.cos(110 * RAD), -Math.sin(110 * RAD)];
  const punta = previo.map((v, i) => v + dir[i] * 0.055);
  m.agregar('microfono_negro', troncoEntre(previo, punta, 0.011, 0.011, 10));
  m.agregar('rejilla_plata', trasladar(esfera(0.016, 8, 5), ...punta));
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Maqueta del ágora: graderío en media luna con explanada (1,2 x 0,13 x 0,95 m)
// ---------------------------------------------------------------------
function construirAgora() {
  const m = new Modelo('agora');
  m.material('pasto_verde', '#4f9a3b', 0.0, 0.9);
  m.material('explanada_terracota', '#b5654a', 0.0, 0.8);
  m.material('borde_guinda', '#742143', 0.1, 0.6);
  m.material('escalon_claro', '#d6d2c8', 0.0, 0.8);
  m.material('escalon_gris', '#b9b5ab', 0.0, 0.8);
  m.material('tronco_cafe', '#6d4c2f', 0.0, 0.9);
  m.material('copa_verde_claro', '#4caf50', 0.0, 0.85);

  m.agregar('pasto_verde', cajaBase(1.2, 0.03, 0.95, 0, 0, -0.12));
  // Explanada central con aro guinda
  m.agregar('borde_guinda', cilindroBase(0.215, 0.012, 0, 0.03, 0, 32));
  m.agregar('explanada_terracota', cilindroBase(0.2, 0.016, 0, 0.03, 0, 32));
  // Cuatro escalones concéntricos en semicírculo, cada uno más alto hacia atrás
  for (let i = 0; i < 4; i++) {
    const rInt = 0.23 + i * 0.075, rExt = rInt + 0.075;
    m.agregar(i % 2 === 0 ? 'escalon_claro' : 'escalon_gris', escalonSemicircular(rInt, rExt, 0.03, 0.025 * (i + 1), 0, 180, 15));
  }
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.2], [0.5, 0.2]]) arbolMaqueta(m, x, z, 0.03);
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Escritorio de oficina con silla, monitor y archivero (2,0 x 1,35 x 1,2 m)
// ---------------------------------------------------------------------
function construirEscritorioOficina() {
  const m = new Modelo('escritorio_oficina');
  m.material('piso_gris', '#cfd3d6', 0.0, 0.8);
  m.material('escritorio_madera', '#b88b5a', 0.0, 0.7);
  m.material('cajon_madera', '#c9a06e', 0.0, 0.7);
  m.material('estructura_gris', '#4d5259', 0.5, 0.5);
  m.material('monitor_negro', '#16181c', 0.1, 0.5);
  m.material('pantalla_azul', '#1e63d6', 0.0, 0.4, '#1e63d6');
  m.material('teclado_base', '#2b2e34', 0.1, 0.6);
  m.material('tecla_gris', '#c9ccd2', 0.0, 0.6);
  m.material('papel_blanco', '#f2f2f2', 0.0, 0.6);
  m.material('tapiz_azul', '#2f4a66', 0.0, 0.85);
  m.material('rueda_negra', '#1b1b1d', 0.0, 0.9);
  m.material('archivero_gris', '#8d939b', 0.4, 0.55);
  m.material('tirador_plata', '#c0c4cb', 0.7, 0.35);
  m.material('maceta_terracota', '#a65a3c', 0.0, 0.85);
  m.material('copa_verde_oscuro', '#2e7d32', 0.0, 0.85);

  m.agregar('piso_gris', caja(2.4, 0.02, 1.6, 0.15, -0.01, 0.35));
  // Escritorio: cubierta, costado izquierdo, buró con tres cajones y faldón trasero
  m.agregar('escritorio_madera', cajaBase(1.4, 0.04, 0.7, 0, 0.71, 0), cajaBase(0.03, 0.71, 0.66, -0.665, 0, 0), cajaBase(0.42, 0.71, 0.62, 0.48, 0, 0));
  m.agregar('estructura_gris', cajaBase(0.92, 0.46, 0.02, -0.19, 0.25, -0.3));
  for (let i = 0; i < 3; i++) {
    m.agregar('cajon_madera', cajaBase(0.38, 0.19, 0.012, 0.48, 0.05 + i * 0.22, 0.316));
    m.agregar('tirador_plata', cajaBase(0.12, 0.02, 0.02, 0.48, 0.13 + i * 0.22, 0.335));
  }
  // Monitor sencillo, teclado y papeles
  m.agregar('monitor_negro', cajaBase(0.2, 0.012, 0.15, -0.2, 0.75, -0.18), cajaBase(0.04, 0.14, 0.03, -0.2, 0.762, -0.2), cajaBase(0.52, 0.32, 0.03, -0.2, 0.9, -0.2));
  m.agregar('pantalla_azul', cajaBase(0.48, 0.28, 0.004, -0.2, 0.92, -0.183));
  m.agregar('teclado_base', cajaBase(0.42, 0.018, 0.14, -0.2, 0.75, 0.1));
  m.agregar('tecla_gris', cajaBase(0.4, 0.004, 0.12, -0.2, 0.768, 0.1));
  m.agregar('papel_blanco', colocar(cajaBase(0.21, 0.02, 0.3, 0, 0, 0), -8, 0.1 + 0.25, 0.75, -0.02));

  agregarSillaGiratoria(m, { x: -0.2, z: 0.62, giro: 180, respaldo: 0.5, tapiz: 'tapiz_azul', estructura: 'estructura_gris' });

  // Archivero de tres cajones junto al escritorio, con una maceta encima
  const ax = 1.05;
  m.agregar('archivero_gris', cajaBase(0.46, 1.05, 0.62, ax, 0, 0));
  for (let i = 0; i < 3; i++) {
    m.agregar('estructura_gris', cajaBase(0.42, 0.3, 0.012, ax, 0.04 + i * 0.335, 0.316));
    m.agregar('tirador_plata', cajaBase(0.16, 0.02, 0.02, ax, 0.2 + i * 0.335, 0.335));
    m.agregar('papel_blanco', cajaBase(0.09, 0.04, 0.004, ax, 0.14 + i * 0.335, 0.325));
  }
  m.agregar('maceta_terracota', conoBase(0.05, 0.07, 0.11, ax, 1.05, 0, 12));
  m.agregar('copa_verde_oscuro', trasladar(icosaedro(0.1), ax, 1.27, 0));
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Dirección: escritorio ejecutivo, silla de respaldo alto y bandera guinda (2,3 x 2,55 x 1,9 m)
// ---------------------------------------------------------------------
function construirDireccion() {
  const m = new Modelo('direccion');
  m.material('piso_alfombra', '#8a8f98', 0.0, 0.95);
  m.material('madera_nogal', '#5a3a22', 0.0, 0.6);
  m.material('madera_detalle', '#7a5233', 0.0, 0.6);
  m.material('cuero_oscuro', '#2b2523', 0.0, 0.7);
  m.material('latón', '#c9a24a', 0.8, 0.35);
  m.material('papel_blanco', '#f2f2f2', 0.0, 0.6);
  m.material('folder_manila', '#d9b36c', 0.0, 0.7);
  m.material('pantalla_lampara', '#e8e0c8', 0.0, 0.7);
  m.material('tapiz_cuero', '#25272c', 0.0, 0.65);
  m.material('estructura_cromo', '#9ea3aa', 0.7, 0.35);
  m.material('rueda_negra', '#1b1b1d', 0.0, 0.9);
  m.material('bandera_guinda', '#742143', 0.0, 0.8);
  m.material('base_asta', '#2f3238', 0.4, 0.5);

  m.agregar('piso_alfombra', caja(3.0, 0.02, 2.4, 0.3, -0.01, -0.1));
  // Escritorio ejecutivo: cubierta, dos burós, faldón con tablero y detalles
  m.agregar('madera_nogal', cajaBase(1.8, 0.05, 0.9, 0, 0.74, 0), cajaBase(0.52, 0.74, 0.8, -0.62, 0, 0), cajaBase(0.52, 0.74, 0.8, 0.62, 0, 0), cajaBase(0.72, 0.55, 0.025, 0, 0.19, 0.36));
  m.agregar('madera_detalle', cajaBase(0.4, 0.5, 0.01, -0.62, 0.12, 0.405), cajaBase(0.4, 0.5, 0.01, 0.62, 0.12, 0.405), cajaBase(0.5, 0.3, 0.01, 0, 0.32, 0.375));
  m.agregar('cuero_oscuro', cajaBase(0.7, 0.006, 0.4, 0, 0.79, -0.1));
  // Placa en blanco, folder y lámpara
  m.agregar('latón', cajaBase(0.3, 0.012, 0.09, 0.15, 0.79, 0.25), trasladar(rotarX(caja(0.28, 0.06, 0.008), -12), 0.15, 0.838, 0.235));
  m.agregar('folder_manila', colocar(cajaBase(0.24, 0.012, 0.32, 0, 0, 0), 15, -0.28, 0.796, -0.05));
  m.agregar('papel_blanco', colocar(cajaBase(0.2, 0.008, 0.28, 0, 0.012, 0), 15, -0.28, 0.796, -0.05));
  m.agregar('latón', cilindroBase(0.07, 0.02, -0.65, 0.79, -0.25, 14), varilla([-0.65, 0.8, -0.25], [-0.6, 1.0, -0.25], 0.008, 6), varilla([-0.6, 1.0, -0.25], [-0.52, 1.05, -0.25], 0.008, 6));
  m.agregar('pantalla_lampara', trasladar(rotarZ(cono(0.07, 0.035, 0.1, 14), 60), -0.5, 1.03, -0.25));

  agregarSillaGiratoria(m, { x: 0, z: -0.78, giro: 0, respaldo: 0.8, tapiz: 'tapiz_cuero', estructura: 'estructura_cromo' });

  // Asta con travesaño y bandera guinda lisa ondulada (sin escudo ni texto)
  const px = 1.55, pz = -0.7;
  m.agregar('base_asta', cilindroBase(0.2, 0.05, px, 0, pz, 20));
  m.agregar('latón', cilindroBase(0.02, 2.4, px, 0.05, pz, 10), trasladar(esfera(0.035, 8, 5), px, 2.5, pz));
  m.agregar('latón', varilla([px, 2.38, pz], [px - 0.95, 2.38, pz], 0.012, 6));
  const largoBandera = 0.85, segmentos = 6, alturaBandera = 0.58;
  const ondaZ = (s) => 0.06 * (s / largoBandera) * Math.sin((2 * Math.PI * s) / 0.55);
  for (let i = 0; i < segmentos; i++) {
    const s0 = (largoBandera * i) / segmentos, s1 = (largoBandera * (i + 1)) / segmentos;
    const pendiente = (ondaZ(s1) - ondaZ(s0)) / (s1 - s0); // dz/ds, con x = px - s
    const largo = Math.hypot(s1 - s0, ondaZ(s1) - ondaZ(s0)) * 1.06;
    const giro = Math.atan(pendiente) / RAD;
    m.agregar('bandera_guinda', colocar(caja(largo, alturaBandera, 0.012), giro, px - 0.04 - (s0 + s1) / 2, 2.38 - alturaBandera / 2 - 0.01, pz + (ondaZ(s0) + ondaZ(s1)) / 2));
  }
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Tarima de madera con cajas de cartón (1,2 x 1,3 x 1,0 m)
// ---------------------------------------------------------------------
function construirTarimaCajas() {
  const m = new Modelo('tarima_cajas');
  m.material('madera_tarima', '#b08a58', 0.0, 0.85);
  m.material('carton_oscuro', '#b98a5a', 0.0, 0.9);
  m.material('carton_claro', '#c9a06e', 0.0, 0.9);
  m.material('cinta_clara', '#d8c9a8', 0.0, 0.6);
  m.material('etiqueta_blanca', '#f2f2f2', 0.0, 0.7);

  // Tarima de 1,2 x 1,0 x 0,122 m: tablas inferiores, nueve tacos y siete tablas superiores
  for (const z of [-0.45, 0, 0.45]) {
    m.agregar('madera_tarima', cajaBase(1.2, 0.02, 0.1, 0, 0, z));
    for (const x of [-0.55, 0, 0.55]) m.agregar('madera_tarima', cajaBase(0.1, 0.07, 0.1, x, 0.02, z));
  }
  for (let i = 0; i < 7; i++) m.agregar('madera_tarima', cajaBase(1.2, 0.022, 0.11, 0, 0.09, -0.45 + i * 0.15));

  // Cajas: [ancho, alto, fondo, x, z, giro, material, base]; la base es la cima de lo que hay debajo
  const base = 0.112;
  const cajas = [
    [0.58, 0.42, 0.46, -0.29, -0.25, 0, 'carton_oscuro', base],
    [0.58, 0.42, 0.46, 0.29, -0.25, 0, 'carton_claro', base],
    [0.58, 0.55, 0.46, -0.29, 0.25, 0, 'carton_claro', base],
    [0.58, 0.35, 0.46, 0.29, 0.25, 0, 'carton_oscuro', base],
    [0.5, 0.38, 0.4, -0.29, -0.25, 4, 'carton_claro', base + 0.42],
    [0.58, 0.3, 0.46, 0.29, -0.25, 0, 'carton_oscuro', base + 0.42],
    [0.5, 0.3, 0.4, -0.29, 0.25, -6, 'carton_oscuro', base + 0.55],
    [0.4, 0.3, 0.35, -0.29, -0.25, 8, 'carton_oscuro', base + 0.8],
  ];
  for (const [sx, sy, sz, x, z, giro, material, y0] of cajas) {
    m.agregar(material, colocar(cajaBase(sx, sy, sz, 0, 0, 0), giro, x, y0, z));
    m.agregar('cinta_clara', colocar(cajaBase(0.06, 0.004, sz, 0, sy, 0), giro, x, y0, z));
    m.agregar('etiqueta_blanca', colocar(cajaBase(0.16, 0.1, 0.004, 0.14, sy * 0.45, sz / 2), giro, x, y0, z));
  }
  return m.centrarXZ();
}

// ---------------------------------------------------------------------
// Lavabo con mueble, llave y espejo en pared corta (1,4 x 2,3 x 1,0 m)
// ---------------------------------------------------------------------
function construirLavabo() {
  const m = new Modelo('lavabo');
  m.material('piso_gris', '#8d939b', 0.0, 0.8);
  m.material('azulejo_claro', '#b9d3d6', 0.1, 0.35);
  m.material('muro_blanco', '#eceff1', 0.0, 0.8);
  m.material('cenefa_gris', '#4d5259', 0.3, 0.5);
  m.material('mueble_madera', '#8a6a4a', 0.0, 0.65);
  m.material('puerta_madera', '#a38462', 0.0, 0.65);
  m.material('zocalo_oscuro', '#2f3238', 0.2, 0.6);
  m.material('cubierta_blanca', '#e8e6e1', 0.0, 0.4);
  m.material('ceramica_blanca', '#f4f4f1', 0.0, 0.2);
  m.material('cromo', '#cfd4da', 0.9, 0.2);
  m.material('espejo', '#dfeaf0', 1.0, 0.05);
  m.material('jabon_azul', '#7fb7c9', 0.0, 0.4);

  m.agregar('piso_gris', caja(1.4, 0.02, 1.0, 0, -0.01, 0.15));
  // Pared corta: azulejo abajo, muro blanco arriba y una cenefa
  m.agregar('azulejo_claro', cajaBase(1.4, 1.2, 0.1, 0, 0, -0.3));
  m.agregar('muro_blanco', cajaBase(1.4, 1.1, 0.1, 0, 1.2, -0.3));
  m.agregar('cenefa_gris', cajaBase(1.4, 0.02, 0.11, 0, 1.19, -0.3));
  // Mueble con dos puertas, zócalo y cubierta
  m.agregar('zocalo_oscuro', cajaBase(0.74, 0.08, 0.44, 0, 0, 0));
  m.agregar('mueble_madera', cajaBase(0.8, 0.7, 0.5, 0, 0.08, 0));
  m.agregar('puerta_madera', cajaBase(0.34, 0.6, 0.01, -0.19, 0.13, 0.254), cajaBase(0.34, 0.6, 0.01, 0.19, 0.13, 0.254));
  m.agregar('cromo', cajaBase(0.02, 0.14, 0.02, -0.04, 0.35, 0.27), cajaBase(0.02, 0.14, 0.02, 0.04, 0.35, 0.27));
  m.agregar('cubierta_blanca', cajaBase(0.86, 0.03, 0.54, 0, 0.78, 0.02));
  // Lavabo de sobreponer: carcasa, interior invertido, fondo y borde
  const yb = 0.81, cx = 0, cz = 0.06;
  m.agregar('ceramica_blanca',
    trasladar(cono(0.11, 0.19, 0.14, 20, false), cx, yb + 0.07, cz),
    trasladar(invertir(cono(0.09, 0.17, 0.12, 20, false)), cx, yb + 0.02 + 0.06, cz),
    trasladar(disco(0.09, 20), cx, yb + 0.02, cz),
    trasladar(anillo(0.17, 0.19, 20), cx, yb + 0.14, cz));
  // Llave: base, caño curvo y palanca
  m.agregar('cromo',
    cilindroBase(0.025, 0.03, 0, 0.81, -0.2, 12), varilla([0, 0.81, -0.2], [0, 1.0, -0.2], 0.012, 8),
    varilla([0, 1.0, -0.2], [0, 1.0, -0.08], 0.011, 8), varilla([0, 1.0, -0.08], [0, 0.94, -0.08], 0.011, 8),
    trasladar(rotarZ(caja(0.07, 0.015, 0.015), 12), 0.045, 0.985, -0.2));
  // Dosificador de jabón
  m.agregar('jabon_azul', cilindroBase(0.03, 0.12, 0.32, 0.81, 0.0, 10));
  m.agregar('cromo', varilla([0.32, 0.93, 0], [0.32, 0.98, 0], 0.005, 6), varilla([0.32, 0.98, 0], [0.28, 0.98, 0.0], 0.005, 6));
  // Espejo con marco, pegado a la pared
  m.agregar('cenefa_gris', cajaBase(0.74, 0.94, 0.02, 0, 1.05, -0.24));
  m.agregar('espejo', cajaBase(0.7, 0.9, 0.006, 0, 1.07, -0.23));
  return m.centrarXZ();
}

// =====================================================================
// Programa principal
// =====================================================================

const modelos = [
  ['osciloscopio.glb', construirOsciloscopio],
  ['cuna-newton.glb', construirCunaNewton],
  ['microscopio.glb', construirMicroscopio],
  ['adn.glb', construirADN],
  ['camion.glb', construirCamion],
  ['maqueta-edificio.glb', construirMaquetaEdificio],
  ['computadora.glb', construirComputadora],
  ['arbol-jardin.glb', construirArbolJardin],
  ['auto.glb', construirAuto],
  ['pupitre.glb', construirPupitre],
  ['domo.glb', construirDomo],
  ['ventanilla.glb', construirVentanilla],
  ['atril.glb', construirAtril],
  ['agora.glb', construirAgora],
  ['escritorio-oficina.glb', construirEscritorioOficina],
  ['direccion.glb', construirDireccion],
  ['tarima-cajas.glb', construirTarimaCajas],
  ['lavabo.glb', construirLavabo],
];

mkdirSync(carpetaSalida, { recursive: true });
for (const [archivo, construir] of modelos) {
  const { glb, triangulos, min, max } = escribirGLB(construir());
  writeFileSync(join(carpetaSalida, archivo), glb);
  const medidas = max.map((v, i) => (v - min[i]).toFixed(3)).join(' x ');
  console.log(`${archivo.padEnd(22)} ${(glb.length / 1024).toFixed(1).padStart(7)} KB  ${String(triangulos).padStart(6)} triángulos  ${medidas} m (x y z)`);
}
console.log(`\nModelos escritos en ${carpetaSalida}`);
