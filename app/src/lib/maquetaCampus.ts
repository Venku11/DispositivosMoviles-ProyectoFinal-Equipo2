// Definición arquitectónica esquemática de los 3 niveles del campus UPIIT
// basada en los planos planta_baja.jpeg, piso1.jpeg y piso2.jpeg (Sprint 4).
// Las proporciones y detalles sin cota exacta son representaciones esquemáticas proporcionales.
import type { Lugar, LugarDetalle } from '@guia/compartido';

export type NivelCampus = 'pb' | 'p1' | 'p2';
export type VistaNivel = 'completo' | NivelCampus;
export type CategoriaZona =
  | 'academico'
  | 'laboratorio'
  | 'servicio'
  | 'cultura'
  | 'comun'
  | 'acceso';

export type FormaZona = 'caja' | 'agora' | 'domo' | 'auditorio' | 'rampa' | 'verde';

export type AcabadoZona =
  | 'jardin' | 'estacionamiento' | 'patio' | 'acceso' | 'domo' | 'aula' | 'computo'
  | 'electronica' | 'fisica' | 'biotecnologia' | 'lobby' | 'servicios'
  | 'auditorio' | 'agora' | 'bano' | 'oficina' | 'direccion' | 'archivo'
  | 'enfermeria' | 'psicologia' | 'vigilancia' | 'sala-docente';

export type BloqueAulas = {
  x: number;
  z: number;
  w: number;
  d: number;
  ladoAcceso: 'norte' | 'sur';
};

export const BLOQUES_AULAS: BloqueAulas[] = [
  { x: -21.4, z: -14.35, w: 4.6, d: 3.2, ladoAcceso: 'sur' },
  { x: -15.4, z: -14.35, w: 4.6, d: 3.2, ladoAcceso: 'sur' },
  { x: -21.4, z: -9.65, w: 4.6, d: 3.2, ladoAcceso: 'norte' },
  { x: -15.4, z: -9.65, w: 4.6, d: 3.2, ladoAcceso: 'norte' },
];

export type LadoAcceso = 'norte' | 'sur' | 'oeste' | 'este';

const EJE_LOBBY_VOXELES = 5.47;
const LINEA_DESCANSO_CARACOL = 13.71;
const Z_ENTRADA_ANTERIOR = 19.65;
const DISTANCIA_ANTERIOR_AL_LOBBY = Z_ENTRADA_ANTERIOR - 11.28;
const Z_ENTRADA_SUR = LINEA_DESCANSO_CARACOL + 2 * DISTANCIA_ANTERIOR_AL_LOBBY;
const DESPLAZAMIENTO_ACCESO_SUR = Z_ENTRADA_SUR - Z_ENTRADA_ANTERIOR;

const HUELLA_CASETAS = { x: 9.9, z: 17.7 + DESPLAZAMIENTO_ACCESO_SUR, w: 4.4, d: 4.0 };

const AGORA_BORDE_NORTE = 10.29;
const AGORA_BORDE_SUR = HUELLA_CASETAS.z - 1.65;
const AGORA_RADIO = (AGORA_BORDE_SUR - AGORA_BORDE_NORTE) / 2;
const HUELLA_AGORA_VOXELES = {
  x: 13.56 + AGORA_RADIO,
  z: (AGORA_BORDE_NORTE + AGORA_BORDE_SUR) / 2,
  w: AGORA_RADIO * 2,
  d: AGORA_RADIO * 2,
};

export const ACCESO_SUR_VOXELES = {
  entrada: [6.03, -.27, Z_ENTRADA_SUR] as PuntoRuta,
  desplazamiento: DESPLAZAMIENTO_ACCESO_SUR,
  casetaZ: HUELLA_CASETAS.z,
  explanadaZ: HUELLA_CASETAS.z - 2.9,
};

export const PUERTAS_EDIFICIO_VOXELES = {
  lobby: { x: EJE_LOBBY_VOXELES, z: LINEA_DESCANSO_CARACOL, ancho: 1.94, piso: 0.05 },
  aulas: { x: -11.45, z: -8.84, ancho: 1.76, piso: -0.46 },
  banos: { x: 5.48, z: -8.84, ancho: 1.68, piso: -0.18 },
};

// Anexos dibujados en el plano sin registro independiente en el catálogo de la maqueta.
export const ANEXOS_VOXELES: {
  id: string;
  nombre: string;
  nivel: NivelCampus;
  acabado: 'oficina' | 'aula';
  ladoAcceso: LadoAcceso;
  geometria: ZonaMaqueta['geometria'];
}[] = [
  { id: 'p1-anexo-oficinas-oeste', nombre: 'Oficinas', nivel: 'p1', acabado: 'oficina', ladoAcceso: 'norte', geometria: { x: -5.24, y: 1.35, z: -4.02, w: 8.88, h: 2.6, d: 3.04, color: '#397284' } },
  { id: 'p1-anexo-oficinas-norte', nombre: 'Oficinas', nivel: 'p1', acabado: 'oficina', ladoAcceso: 'sur', geometria: { x: 1.8, y: 1.35, z: -7.72, w: 5.2, h: 2.6, d: 2.2, color: '#397284' } },
  { id: 'p1-anexo-aula', nombre: 'Aula', nivel: 'p1', acabado: 'aula', ladoAcceso: 'sur', geometria: { x: -5.24, y: 1.35, z: -7.72, w: 8.88, h: 2.6, d: 2.2, color: '#2E6F9E' } },
  { id: 'p1-anexo-oficina-auditorio', nombre: 'Oficina', nivel: 'p1', acabado: 'oficina', ladoAcceso: 'oeste', geometria: { x: 9.2, y: 1.35, z: 6.68, w: 5.6, h: 2.6, d: 2.16, color: '#397284' } },
  { id: 'p2-anexo-oficina-norte', nombre: 'Oficina', nivel: 'p2', acabado: 'oficina', ladoAcceso: 'oeste', geometria: { x: 9.65, y: 5.15, z: -4.025, w: 5.08, h: 2.6, d: 1.35, color: '#397284' } },
  { id: 'p2-anexo-aula-norte', nombre: 'Aula', nivel: 'p2', acabado: 'aula', ladoAcceso: 'oeste', geometria: { x: 9.65, y: 5.15, z: -6.4, w: 5.08, h: 2.6, d: 3.4, color: '#2E6F9E' } },
];

export type ZonaMaqueta = {
  id: string;
  nombre: string;
  etiquetaCorta: string;
  nivel: NivelCampus;
  nivelTexto: 'Planta Baja' | 'Piso 1' | 'Piso 2';
  categoria: CategoriaZona;
  acabado: AcabadoZona;
  /** true para las 24 zonas principales solicitadas; false para espacios adicionales del plano. */
  esPrincipal: boolean;
  descripcionReferencia: string;
  /** Nombres alternativos normalizados para empatar con los lugares en Supabase. */
  aliases: string[];
  geometria: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: string;
    forma?: FormaZona;
  };
  geometriaVoxeles?: Partial<ZonaMaqueta['geometria']>;
  accesoVoxeles?: LadoAcceso;
  camara: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  camaraInterior: {
    pos: [number, number, number];
    target: [number, number, number];
  };
};

export type ParadaRecorrido = {
  zonaId: string;
  titulo: string;
  resumen: string;
};

export const ETIQUETA_NIVEL: Record<VistaNivel, string> = {
  completo: 'Vista completa',
  pb: 'Planta Baja',
  p1: 'Piso 1',
  p2: 'Piso 2',
};

export const NOMBRE_CATEGORIA_ZONA: Record<CategoriaZona, string> = {
  academico: 'Académico y Oficinas',
  laboratorio: 'Laboratorios',
  servicio: 'Servicios y Sanitarios',
  cultura: 'Cultura y Convivencia',
  comun: 'Áreas Comunes y Exteriores',
  acceso: 'Accesos y Vigilancia',
};

export const COLOR_CATEGORIA_ZONA: Record<CategoriaZona, string> = {
  academico: '#2E6F9E',
  laboratorio: '#742143',
  servicio: '#C66B2B',
  cultura: '#2D7D5E',
  comun: '#4C8B5C',
  acceso: '#5B4B6B',
};

export const ICONO_CATEGORIA_ZONA: Record<CategoriaZona, string> = {
  academico: 'school-outline',
  laboratorio: 'flask-outline',
  servicio: 'room-service-outline',
  cultura: 'theater',
  comun: 'tree-outline',
  acceso: 'shield-check-outline',
};

export type DatosTarjetaZona = {
  zona: ZonaMaqueta;
  lugar: Lugar | null;
  titulo: string;
  ubicacion: string;
  categoriaNombre: string;
  descripcion: string;
  fotoPortadaUrl: string | null;
  colorCategoria: string;
  iconoRespaldo: string;
};

/**
 * Zonas del campus alineadas verticalmente sobre el bloque central (~25 m × ~22 m):
 * - Planta Baja (-3.0 m): debajo del bloque central, sin invadir el Patio de Maniobras.
 * - Piso 1 (0.0 m): planta principal + explanada sur + Patio de Maniobras/Aulas al norte (-0.7 m).
 * - Piso 2 (+3.8 m): exactamente sobre el bloque central, con vacío sobre el Domo.
 */
export const ZONAS_MAQUETA: ZonaMaqueta[] = [
  // =========================================================================
  // PLANTA BAJA (y = -3.0 m, debajo del bloque central)
  // =========================================================================
  {
    id: 'pb-areas-verdes',
    acabado: 'jardin',
    nombre: 'Áreas verdes',
    etiquetaCorta: 'Áreas verdes',
    nivel: 'pb',
    nivelTexto: 'Planta Baja',
    categoria: 'comun',
    esPrincipal: true,
    descripcionReferencia:
      'Zona ajardinada ubicada en la esquina noroeste de Planta Baja, junto al patio subterráneo.',
    aliases: ['areas verdes', 'area verde', 'jardines', 'jardin'],
    geometria: { x: -7.4, y: -2.85, z: -4.6, w: 9.6, h: 0.35, d: 6.8, color: '#4A8E59', forma: 'verde' },
    camara: { pos: [-16, 6, -12], target: [-7.4, -2.6, -4.6] },
    camaraInterior: { pos: [-2.5, -1.2, -0.5], target: [-7.4, -2.5, -4.6] },
  },
  {
    id: 'pb-estacionamiento',
    acabado: 'estacionamiento',
    nombre: 'Estacionamiento',
    etiquetaCorta: 'Estacionamiento',
    nivel: 'pb',
    nivelTexto: 'Planta Baja',
    categoria: 'comun',
    esPrincipal: true,
    descripcionReferencia:
      'Patio subterráneo de estacionamiento en Planta Baja (-3.0 m), con rampa vehicular desde la calle y acceso por escaleras a Piso 1.',
    aliases: ['estacionamiento', 'patio subterraneo', 'estacionamiento subterraneo'],
    geometria: { x: -2.0, y: -2.9, z: 4.5, w: 18.8, h: 0.25, d: 15.2, color: '#606A78' },
    camara: { pos: [-15, 7, 16], target: [-2.0, -2.6, 4.5] },
    camaraInterior: { pos: [5.0, -1.2, 6.0], target: [-4.0, -2.4, 3.0] },
  },
  {
    id: 'pb-caseta-vigilancia',
    acabado: 'vigilancia',
    nombre: 'Caseta de vigilancia (Planta Baja)',
    etiquetaCorta: 'Caseta PB',
    nivel: 'pb',
    nivelTexto: 'Planta Baja',
    categoria: 'acceso',
    esPrincipal: false,
    descripcionReferencia:
      'Módulo inferior de vigilancia junto a las escaleras de acceso hacia Piso 1 y la rampa vehicular.',
    aliases: ['caseta de vigilancia pb', 'caseta planta baja'],
    geometria: { x: 9.9, y: -1.7, z: 10.6, w: 4.2, h: 2.5, d: 4.4, color: '#5D5668' },
    geometriaVoxeles: HUELLA_CASETAS,
    camara: { pos: [17, 4, 18], target: [9.9, -1.8, 10.6] },
    camaraInterior: { pos: [5.5, -1.2, 10.6], target: [9.9, -1.8, 10.6] },
  },

  // =========================================================================
  // PISO 1 (y = 0.0 m, planta principal + explanada + ala norte)
  // =========================================================================
  {
    id: 'p1-entrada-principal',
    acabado: 'acceso',
    nombre: 'Entrada principal',
    etiquetaCorta: 'Entrada principal',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'acceso',
    esPrincipal: true,
    descripcionReferencia:
      'Acceso peatonal principal en la explanada sur con rampa en zigzag hacia el Lobby del edificio.',
    aliases: ['entrada principal', 'entrada', 'acceso principal'],
    geometria: { x: -2.8, y: 0.25, z: 16.5, w: 13.0, h: 0.45, d: 6.2, color: '#8C3156', forma: 'rampa' },
    geometriaVoxeles: {
      x: ACCESO_SUR_VOXELES.entrada[0], y: -.43, z: Z_ENTRADA_SUR - 3.3 * .38, w: 4.55, h: .32, d: 3.3,
    },
    camara: { pos: [-8, 10, 29], target: [-2.8, 0.5, 15.0] },
    camaraInterior: { pos: [-2.8, 1.8, 21.5], target: [-2.8, 1.0, 11.5] },
  },
  {
    id: 'p1-lobby',
    acabado: 'lobby',
    nombre: 'Lobby',
    etiquetaCorta: 'Lobby',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'comun',
    esPrincipal: true,
    descripcionReferencia:
      'Vestíbulo principal de recepción y circulaciones, conectado directamente con la Entrada principal, el Auditorio y el Domo.',
    aliases: ['lobby', 'vestibulo', 'vestibulo principal'],
    geometria: { x: -5.2, y: 1.35, z: 9.1, w: 13.6, h: 2.6, d: 4.4, color: '#9D4468' },
    geometriaVoxeles: { x: -3.0, z: (7.7 + LINEA_DESCANSO_CARACOL) / 2, w: 19, d: LINEA_DESCANSO_CARACOL - 7.7 },
    camara: { pos: [-12, 11, 20], target: [-5.2, 1.2, 9.1] },
    camaraInterior: { pos: [-5.2, 1.7, 13.0], target: [-5.2, 1.3, 6.0] },
  },
  {
    id: 'p1-auditorio',
    acabado: 'auditorio',
    nombre: 'Auditorio',
    etiquetaCorta: 'Auditorio',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'cultura',
    esPrincipal: true,
    descripcionReferencia:
      'Espacio para conferencias y eventos académicos, integrado en subnivel semi-hundido debajo y junto al lado este del Lobby.',
    aliases: ['auditorio'],
    geometria: { x: 6.0, y: 0.4, z: 8.6, w: 7.8, h: 2.4, d: 5.4, color: '#6E2549', forma: 'auditorio' },
    geometriaVoxeles: { x: 9.2, z: 9.08, w: 5.6, d: 2.64 },
    accesoVoxeles: 'sur',
    camara: { pos: [14, 10, 18], target: [6.0, 0.2, 8.6] },
    camaraInterior: { pos: [1.5, 1.6, 8.8], target: [6.8, -0.4, 8.6] },
  },
  {
    id: 'p1-domo',
    acabado: 'domo',
    nombre: 'Domo',
    etiquetaCorta: 'Domo',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'cultura',
    esPrincipal: true,
    descripcionReferencia:
      'Área de estudio a doble altura, con barandal en el Piso 1, acceso desde el Lobby y cubierta de vidrio al nivel del Piso 2.',
    aliases: ['domo', 'domo / mesas de estudio', 'mesas de estudio'],
    geometria: { x: -5.8, y: 1.5, z: 2.0, w: 8.4, h: 2.9, d: 7.4, color: '#39806B', forma: 'domo' },
    geometriaVoxeles: { y: 1.02 },
    camara: { pos: [-14, 12, 11], target: [-5.8, 1.2, 2.0] },
    camaraInterior: { pos: [-5.8, 1.7, 7.6], target: [-5.8, 1.2, 0.5] },
  },
  {
    id: 'p1-lab-fisica',
    acabado: 'fisica',
    nombre: 'Laboratorio de física',
    etiquetaCorta: 'Lab. Física',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Laboratorio del bloque central de Piso 1 equipado para prácticas de mecánica, óptica y electromagnetismo.',
    aliases: ['laboratorio de fisica', 'lab. fisica', 'lab fisica'],
    geometria: { x: 1.8, y: 1.35, z: -0.4, w: 5.2, h: 2.6, d: 4.2, color: '#742143' },
    geometriaVoxeles: { y: 0.87 },
    accesoVoxeles: 'este',
    camara: { pos: [9, 11, 8], target: [1.8, 1.2, -0.4] },
    camaraInterior: { pos: [-2.0, 1.7, 1.2], target: [2.2, 1.2, -0.4] },
  },
  {
    id: 'p1-lab-electronica',
    acabado: 'electronica',
    nombre: 'Laboratorio de electrónica',
    etiquetaCorta: 'Lab. Electrónica',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Espacio para prácticas de circuitos eléctricos, sistemas embebidos y robótica en el bloque central de Piso 1.',
    aliases: ['laboratorio de electronica', 'lab. electronica', 'lab electronica'],
    geometria: { x: 1.8, y: 1.35, z: 4.1, w: 5.2, h: 2.6, d: 4.2, color: '#872950' },
    geometriaVoxeles: { y: 0.87 },
    accesoVoxeles: 'este',
    camara: { pos: [9, 11, 12], target: [1.8, 1.2, 4.1] },
    camaraInterior: { pos: [-2.0, 1.7, 5.2], target: [2.2, 1.2, 4.1] },
  },
  {
    id: 'p1-lab-biotec-1',
    acabado: 'biotecnologia',
    nombre: 'Laboratorio de biotecnología 1',
    etiquetaCorta: 'Lab. Biotec 1',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Primer laboratorio de biotecnología en el ala este de Piso 1 para análisis y cultivo biológico.',
    aliases: ['laboratorio de biotecnologia 1', 'lab. biotec 1', 'lab biotec 1'],
    geometria: { x: 9.2, y: 1.35, z: 0.7, w: 5.6, h: 2.6, d: 3.6, color: '#641C3B' },
    geometriaVoxeles: { y: 0.87, z: -0.1 },
    accesoVoxeles: 'oeste',
    camara: { pos: [19, 10, 6], target: [9.2, 1.2, 0.7] },
    camaraInterior: { pos: [5.5, 1.7, 0.7], target: [9.8, 1.2, 0.7] },
  },
  {
    id: 'p1-lab-biotec-2',
    acabado: 'biotecnologia',
    nombre: 'Laboratorio de biotecnología 2',
    etiquetaCorta: 'Lab. Biotec 2',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Segundo laboratorio de biotecnología en el ala este de Piso 1, contiguo al acceso al Auditorio.',
    aliases: ['laboratorio de biotecnologia 2', 'lab. bio 2', 'lab. biotec 2', 'lab bio 2'],
    geometria: { x: 9.2, y: 1.35, z: 4.6, w: 5.6, h: 2.6, d: 3.6, color: '#7A2448' },
    geometriaVoxeles: { y: 0.87, z: 3.65, d: 3.9 },
    accesoVoxeles: 'oeste',
    camara: { pos: [19, 10, 10], target: [9.2, 1.2, 4.6] },
    camaraInterior: { pos: [5.5, 1.7, 4.6], target: [9.8, 1.2, 4.6] },
  },
  {
    id: 'p1-banos-abajo',
    acabado: 'bano',
    nombre: 'Baños abajo',
    etiquetaCorta: 'Baños abajo',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'servicio',
    esPrincipal: true,
    descripcionReferencia:
      'Módulo de sanitarios interiores de Piso 1 (Hombres y Mujeres), ubicado en el ala este entre Enfermería y Lab. Biotec 1.',
    aliases: ['banos abajo', 'sanitarios piso 1', 'banos piso 1'],
    geometria: { x: 9.2, y: 1.35, z: -3.2, w: 5.6, h: 2.6, d: 3.4, color: '#C66B2B' },
    geometriaVoxeles: { z: -3.6 },
    accesoVoxeles: 'oeste',
    camara: { pos: [19, 10, -4], target: [9.2, 1.2, -3.2] },
    camaraInterior: { pos: [5.5, 1.7, -3.2], target: [9.6, 1.2, -3.2] },
  },
  {
    id: 'p1-agora',
    acabado: 'agora',
    nombre: 'Ágora',
    etiquetaCorta: 'Ágora',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'cultura',
    esPrincipal: true,
    descripcionReferencia:
      'Foro al aire libre con gradas semicirculares que se extiende desde el costado del caracol hasta la zona de vigilancia.',
    aliases: ['agora', 'foro agora'],
    geometria: { x: 17.5, y: 0.65, z: 14.5, w: 8.8, h: 1.4, d: 8.8, color: '#2D7D5E', forma: 'agora' },
    geometriaVoxeles: HUELLA_AGORA_VOXELES,
    camara: { pos: [27, 11, 24], target: [17.5, 0.5, 14.5] },
    camaraInterior: { pos: [13.2, 2.2, 17.5], target: [18.5, 0.4, 13.8] },
  },
  {
    id: 'p1-patio-maniobras',
    acabado: 'patio',
    nombre: 'Patio de maniobras',
    etiquetaCorta: 'Patio maniobras',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'comun',
    esPrincipal: true,
    descripcionReferencia:
      'Explanada operativa al norte del edificio principal, conectada mediante rampa suave desde Piso 1 y escaleras hacia Piso 2.',
    aliases: ['patio de maniobras', 'patio maniobras'],
    geometria: { x: -1.6, y: -0.55, z: -14.2, w: 15.8, h: 0.35, d: 9.6, color: '#6E7A88' },
    camara: { pos: [-6, 12, -28], target: [-1.6, -0.4, -14.2] },
    camaraInterior: { pos: [-8.0, 1.4, -14.2], target: [2.0, -0.4, -14.2] },
  },
  {
    id: 'p1-entrada-patio-maniobras',
    acabado: 'acceso',
    nombre: 'Entrada patio de maniobras',
    etiquetaCorta: 'Entrada patio',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'acceso',
    esPrincipal: true,
    descripcionReferencia:
      'Acceso norte/poniente para vehículos de servicio y entrada al ala de aulas y patio de maniobras.',
    aliases: ['entrada patio de maniobras', 'acceso patio maniobras', 'acceso patio de maniobras'],
    geometria: { x: -20.5, y: -0.4, z: -16.8, w: 4.5, h: 1.1, d: 4.6, color: '#5B4B6B', forma: 'rampa' },
    geometriaVoxeles: { x: PUERTAS_EDIFICIO_VOXELES.aulas.x, y: -.55, z: -9.95, w: 1.56, h: .12, d: .95 },
    camara: { pos: [-28, 9, -23], target: [-20.5, -0.3, -16.8] },
    camaraInterior: { pos: [-23.5, 1.5, -16.8], target: [-15.0, -0.3, -15.0] },
  },
  {
    id: 'p1-aulas',
    acabado: 'aula',
    nombre: 'Aulas',
    etiquetaCorta: 'Aulas',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'academico',
    esPrincipal: true,
    descripcionReferencia:
      'Cuatro aulas del Piso 1 en dos filas, con un pasillo central, un patio abierto y un paso hacia el Domo.',
    aliases: ['aulas', 'salones', 'salon patio', 'aulas / salon patio'],
    geometria: { x: -14.6, y: 0.75, z: -14.0, w: 8.8, h: 2.5, d: 9.2, color: '#2E6F9E' },
    geometriaVoxeles: { x: -18.4, z: -12.0 },
    camara: { pos: [-24, 11, -22], target: [-14.6, 0.8, -14.0] },
    camaraInterior: { pos: [-10.0, 1.6, -14.0], target: [-15.5, 0.7, -14.0] },
  },
  {
    id: 'p1-banos-afuera',
    acabado: 'bano',
    nombre: 'Baños afuera',
    etiquetaCorta: 'Baños afuera',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'servicio',
    esPrincipal: true,
    descripcionReferencia:
      'Sanitarios exteriores (Mujeres y Hombres) ubicados al noreste del Patio de maniobras, junto a las escaleras hacia Piso 2.',
    aliases: ['banos afuera', 'sanitarios exteriores'],
    geometria: { x: 9.6, y: 0.65, z: -16.6, w: 5.8, h: 2.4, d: 4.6, color: '#D47A38' },
    camara: { pos: [19, 10, -24], target: [9.6, 0.7, -16.6] },
    camaraInterior: { pos: [4.5, 1.2, -16.6], target: [9.6, 0.7, -16.6] },
  },
  {
    id: 'p1-caseta-vigilancia',
    acabado: 'vigilancia',
    nombre: 'Caseta de vigilancia',
    etiquetaCorta: 'Caseta vigilancia',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'acceso',
    esPrincipal: false,
    descripcionReferencia:
      'Caseta de vigilancia de Piso 1 ubicada sobre la caseta de Planta Baja, junto a las escaleras de descenso al estacionamiento.',
    aliases: ['caseta de vigilancia', 'vigilancia', 'caseta'],
    geometria: { x: 9.9, y: 1.25, z: 14.3, w: 4.4, h: 2.4, d: 4.0, color: '#5D5668' },
    geometriaVoxeles: HUELLA_CASETAS,
    camara: { pos: [16, 9, 23], target: [9.9, 1.2, 14.3] },
    camaraInterior: { pos: [5.5, 1.8, 16.5], target: [9.9, 1.2, 14.3] },
  },
  {
    id: 'p1-enfermeria',
    acabado: 'enfermeria',
    nombre: 'Enfermería',
    etiquetaCorta: 'Enfermería',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'servicio',
    esPrincipal: false,
    descripcionReferencia:
      'Área de atención médica y primeros auxilios en el extremo norte del ala este de Piso 1.',
    aliases: ['enfermeria'],
    geometria: { x: 9.2, y: 1.35, z: -6.7, w: 5.6, h: 2.6, d: 3.0, color: '#BA4A4A' },
    geometriaVoxeles: { z: -6.8 },
    accesoVoxeles: 'oeste',
    camara: { pos: [18, 10, -10], target: [9.2, 1.2, -6.7] },
    camaraInterior: { pos: [5.5, 1.7, -6.7], target: [9.6, 1.2, -6.7] },
  },
  {
    id: 'p1-oficinas-biotec',
    acabado: 'oficina',
    nombre: 'Oficinas Biotecnología',
    etiquetaCorta: 'Oficinas Biotec',
    nivel: 'p1',
    nivelTexto: 'Piso 1',
    categoria: 'academico',
    esPrincipal: false,
    descripcionReferencia:
      'Cubículos y oficinas académicas del área de Biotecnología en la parte norte del bloque central de Piso 1.',
    aliases: ['oficinas biotecnologia', 'oficinas biotec'],
    geometria: { x: -2.6, y: 1.35, z: -5.4, w: 8.6, h: 2.6, d: 4.4, color: '#3B7AA8' },
    geometriaVoxeles: { x: 1.8, z: -4.02, w: 5.2, d: 3.04 },
    accesoVoxeles: 'norte',
    camara: { pos: [-10, 11, -13], target: [-2.6, 1.2, -5.4] },
    camaraInterior: { pos: [-2.6, 1.7, -1.5], target: [-2.6, 1.2, -5.4] },
  },

  // =========================================================================
  // PISO 2 (y = +3.8 m, exactamente sobre el bloque central ~25 m × ~22 m)
  // =========================================================================
  {
    id: 'p2-lab-computo-3',
    acabado: 'computo',
    nombre: 'Laboratorio de cómputo 3',
    etiquetaCorta: 'Lab. Cómputo 3',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Laboratorio de cómputo en la zona norte de Piso 2 para clases de programación, bases de datos y simulación.',
    aliases: ['laboratorio de computo 3', 'lab. computo 3', 'lab computo 3'],
    geometria: { x: -4.4, y: 5.15, z: -6.0, w: 5.8, h: 2.6, d: 4.2, color: '#742143' },
    accesoVoxeles: 'oeste',
    camara: { pos: [-12, 15, -14], target: [-4.4, 5.0, -6.0] },
    camaraInterior: { pos: [-4.4, 5.5, -2.2], target: [-4.4, 5.0, -6.0] },
  },
  {
    id: 'p2-lab-computo-2',
    acabado: 'computo',
    nombre: 'Laboratorio de cómputo 2',
    etiquetaCorta: 'Lab. Cómputo 2',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Segundo laboratorio de cómputo en Piso 2, ubicado junto a las escaleras norte de acceso desde Piso 1.',
    aliases: ['laboratorio de computo 2', 'lab. computo 2', 'lab computo 2'],
    geometria: { x: 1.8, y: 5.15, z: -6.0, w: 5.8, h: 2.6, d: 4.2, color: '#872950' },
    accesoVoxeles: 'este',
    camara: { pos: [9, 15, -14], target: [1.8, 5.0, -6.0] },
    camaraInterior: { pos: [5.5, 5.5, -6.0], target: [1.5, 5.0, -6.0] },
  },
  {
    id: 'p2-lab-computo-1',
    acabado: 'computo',
    nombre: 'Laboratorio de cómputo 1',
    etiquetaCorta: 'Lab. Cómputo 1',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'laboratorio',
    esPrincipal: true,
    descripcionReferencia:
      'Primer laboratorio de cómputo de Piso 2, equipado para prácticas de ingeniería de software, redes y ciencia de datos.',
    aliases: [
      'laboratorio de computo 1',
      'lab. computo 1',
      'lab computo 1',
      'laboratorio de computo',
    ],
    geometria: { x: 1.8, y: 5.15, z: -1.4, w: 5.8, h: 2.6, d: 4.2, color: '#641C3B' },
    accesoVoxeles: 'este',
    camara: { pos: [10, 15, -6], target: [1.8, 5.0, -1.4] },
    camaraInterior: { pos: [5.8, 5.5, -1.4], target: [1.5, 5.0, -1.4] },
  },
  {
    id: 'p2-servicios-escolares',
    acabado: 'servicios',
    nombre: 'Servicios escolares',
    etiquetaCorta: 'Serv. Escolares',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'servicio',
    esPrincipal: true,
    descripcionReferencia:
      'Área de atención estudiantil con 3 ventanillas hacia el pasillo central de Piso 2 para inscripciones, constancias y trámites.',
    aliases: ['servicios escolares', 'control escolar'],
    geometria: { x: 1.8, y: 5.15, z: 4.4, w: 5.8, h: 2.6, d: 6.6, color: '#C66B2B' },
    camara: { pos: [9, 15, 13], target: [1.8, 5.0, 4.4] },
    camaraInterior: { pos: [5.8, 5.5, 4.4], target: [1.8, 5.0, 4.4] },
  },
  {
    id: 'p2-banos-arriba',
    acabado: 'bano',
    nombre: 'Baños arriba',
    etiquetaCorta: 'Baños arriba',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'servicio',
    esPrincipal: true,
    descripcionReferencia:
      'Sanitarios del segundo nivel (Mujeres y Hombres) en el ala este del pasillo de Piso 2.',
    aliases: ['banos arriba', 'sanitarios piso 2', 'banos piso 2'],
    geometria: { x: 9.8, y: 5.15, z: -0.2, w: 4.8, h: 2.6, d: 4.0, color: '#D47A38' },
    geometriaVoxeles: { x: 9.65, z: -1.725, w: 5.08, d: 3.25 },
    accesoVoxeles: 'oeste',
    camara: { pos: [18, 15, 2], target: [9.8, 5.0, -0.2] },
    camaraInterior: { pos: [6.0, 5.5, -0.2], target: [9.8, 5.0, -0.2] },
  },
  {
    id: 'p2-oficinas',
    acabado: 'oficina',
    nombre: 'Oficinas',
    etiquetaCorta: 'Oficinas',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'academico',
    esPrincipal: true,
    descripcionReferencia:
      'Cubículos y oficinas administrativas y académicas distribuidos a lo largo del ala este en Piso 2.',
    aliases: ['oficinas', 'oficina'],
    geometria: { x: 9.8, y: 5.15, z: 5.2, w: 4.8, h: 2.6, d: 6.2, color: '#2E6F9E' },
    geometriaVoxeles: { x: 9.65, z: 4.10, w: 5.08, d: 8.4 },
    accesoVoxeles: 'oeste',
    camara: { pos: [19, 15, 10], target: [9.8, 5.0, 5.2] },
    camaraInterior: { pos: [6.0, 5.5, 5.2], target: [9.8, 5.0, 5.2] },
  },
  {
    id: 'p2-direccion',
    acabado: 'direccion',
    nombre: 'Dirección',
    etiquetaCorta: 'Dirección',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'academico',
    esPrincipal: true,
    descripcionReferencia:
      'Oficina de Dirección del campus en la franja sur de Piso 2, entre Recursos Materiales y el acceso de escaleras sureste.',
    aliases: ['direccion'],
    geometria: { x: 1.2, y: 5.15, z: 11.1, w: 8.0, h: 2.6, d: 4.0, color: '#245B84' },
    accesoVoxeles: 'norte',
    camara: { pos: [4, 15, 22], target: [1.2, 5.0, 11.1] },
    camaraInterior: { pos: [1.2, 5.5, 7.6], target: [1.2, 5.0, 11.1] },
  },
  {
    id: 'p2-recursos-materiales',
    acabado: 'archivo',
    nombre: 'Recursos materiales',
    etiquetaCorta: 'Rec. Materiales',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'servicio',
    esPrincipal: true,
    descripcionReferencia:
      'Área administrativa encargada de equipamiento, inventario y suministros en la esquina suroeste de Piso 2.',
    aliases: ['recursos materiales'],
    geometria: { x: -7.6, y: 5.15, z: 11.1, w: 8.6, h: 2.6, d: 4.0, color: '#B85F24' },
    accesoVoxeles: 'norte',
    camara: { pos: [-14, 15, 22], target: [-7.6, 5.0, 11.1] },
    camaraInterior: { pos: [-5.5, 5.5, 7.6], target: [-7.6, 5.0, 11.1] },
  },
  {
    id: 'p2-sala-maestros',
    acabado: 'sala-docente',
    nombre: 'Sala de maestros',
    etiquetaCorta: 'Sala maestros',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'academico',
    esPrincipal: false,
    descripcionReferencia:
      'Espacio de trabajo y descanso docente en Piso 2, ubicado junto al vacío y barandal del Domo.',
    aliases: ['sala de maestros'],
    geometria: { x: -4.4, y: 5.15, z: -1.4, w: 5.8, h: 2.6, d: 4.2, color: '#3B7AA8' },
    accesoVoxeles: 'oeste',
    camara: { pos: [-13, 15, -3], target: [-4.4, 5.0, -1.4] },
    camaraInterior: { pos: [-9.0, 5.5, -1.4], target: [-4.4, 5.0, -1.4] },
  },
  {
    id: 'p2-psicologia',
    acabado: 'psicologia',
    nombre: 'Psicología',
    etiquetaCorta: 'Psicología',
    nivel: 'p2',
    nivelTexto: 'Piso 2',
    categoria: 'servicio',
    esPrincipal: false,
    descripcionReferencia:
      'Módulo de atención psicopedagógica en la esquina noroeste de Piso 2.',
    aliases: ['psicologia'],
    geometria: { x: -9.8, y: 5.15, z: -6.0, w: 4.2, h: 2.6, d: 4.2, color: '#3F8A7B' },
    camara: { pos: [-18, 15, -12], target: [-9.8, 5.0, -6.0] },
    camaraInterior: { pos: [-9.8, 5.5, -1.5], target: [-9.8, 5.0, -6.0] },
  },
];

export const PARADAS_RECORRIDO_GUIADO: ParadaRecorrido[] = [
  {
    zonaId: 'p1-entrada-principal',
    titulo: 'Entrada principal',
    resumen: 'Inicio del recorrido en la explanada sur con la rampa en zigzag hacia el edificio.',
  },
  {
    zonaId: 'p1-lobby',
    titulo: 'Lobby',
    resumen: 'Vestíbulo central de Piso 1 que conecta con el Auditorio y el Domo.',
  },
  {
    zonaId: 'p1-auditorio',
    titulo: 'Auditorio',
    resumen: 'Espacio semi-hundido integrado junto al Lobby para ponencias y eventos.',
  },
  {
    zonaId: 'p1-domo',
    titulo: 'Domo',
    resumen: 'Corazón de convivencia estudiantil con doble altura abierta hacia Piso 2.',
  },
  {
    zonaId: 'p1-lab-electronica',
    titulo: 'Laboratorios (Física, Electrónica y Biotec)',
    resumen: 'Zona de laboratorios del bloque central y ala este en Piso 1.',
  },
  {
    zonaId: 'p1-agora',
    titulo: 'Ágora',
    resumen: 'Anfiteatro al aire libre ubicado en la explanada sureste.',
  },
  {
    zonaId: 'p1-patio-maniobras',
    titulo: 'Patio de maniobras y Aulas',
    resumen: 'Explanada norte y ala de salones a cielo abierto sin cobertura del Piso 2.',
  },
  {
    zonaId: 'p2-servicios-escolares',
    titulo: 'Piso 2 · Servicios escolares y Cómputo',
    resumen: 'Segundo nivel sobre el bloque central con laboratorios de cómputo, ventanillas y Dirección.',
  },
  {
    zonaId: 'pb-estacionamiento',
    titulo: 'Planta Baja · Estacionamiento y Áreas verdes',
    resumen: 'Nivel subterráneo (-3.0 m) debajo del bloque central con acceso por rampa y caseta.',
  },
];

export function normalizarTextoZona(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Busca si una zona de la maqueta 3D tiene un registro real correspondiente en Supabase.
 * Compara primero el nombre exacto normalizado y después los alias configurados.
 */
export function vincularZonaConLugar(zona: ZonaMaqueta, lugares: Lugar[]): Lugar | null {
  const nombreNorm = normalizarTextoZona(zona.nombre);
  const exacto = lugares.find((l) => normalizarTextoZona(l.nombre) === nombreNorm);
  if (exacto) return exacto;

  for (const alias of zona.aliases) {
    const aliasNorm = normalizarTextoZona(alias);
    const coincidencia = lugares.find((l) => normalizarTextoZona(l.nombre) === aliasNorm);
    if (coincidencia) return coincidencia;
  }

  return null;
}

export function resolverZonaDeLugar(
  lugar: Pick<Lugar, 'nombre' | 'piso'>,
): ZonaMaqueta | null {
  const nombre = normalizarTextoZona(lugar.nombre);
  const nivel = resolverNivelDeLugar(lugar.piso);
  const coincidencias = ZONAS_MAQUETA.filter((zona) =>
    [zona.nombre, ...zona.aliases].some((alias) => normalizarTextoZona(alias) === nombre),
  );
  return coincidencias.find((zona) => zona.nivel === nivel)
    ?? coincidencias.find((zona) => normalizarTextoZona(zona.nombre) === nombre)
    ?? coincidencias[0]
    ?? null;
}

export function resolverNivelDeLugar(piso: Lugar['piso']): VistaNivel {
  const texto = normalizarTextoZona(piso ?? '');
  if (/^(pb|planta baja|nivel -1|-1)$/.test(texto)) return 'pb';
  if (/^(p1|(piso |nivel )?1|primer piso)$/.test(texto)) return 'p1';
  if (/^(p2|(piso |nivel )?2|segundo piso)$/.test(texto)) return 'p2';
  return 'completo';
}

const REFERENCIAS_POR_ZONA: Readonly<Record<string, readonly string[]>> = {
  'pb-caseta-vigilancia': ['pb-estacionamiento'],
  'p1-caseta-vigilancia': ['p1-entrada-principal', 'p1-lobby'],
  'p1-enfermeria': ['p1-lobby'],
  'p1-oficinas-biotec': ['p1-lab-biotec-1', 'p1-lab-biotec-2', 'p1-lobby'],
  'p1-banos-afuera': ['p1-aulas', 'p1-patio-maniobras'],
  'p1-entrada-patio-maniobras': ['p1-patio-maniobras', 'p1-aulas'],
  'p2-sala-maestros': ['p2-oficinas', 'p2-direccion'],
  'p2-psicologia': ['p2-servicios-escolares', 'p2-oficinas'],
};

const REFERENCIAS_POR_NIVEL: Record<NivelCampus, readonly string[]> = {
  pb: ['pb-estacionamiento', 'pb-areas-verdes'],
  p1: ['p1-lobby', 'p1-aulas', 'p1-entrada-principal'],
  p2: ['p2-oficinas', 'p2-direccion', 'p2-servicios-escolares'],
};

export function resolverLugarDeReferencia(
  zona: ZonaMaqueta,
  lugaresPorZona: ReadonlyMap<string, Lugar | null>,
  lugaresPublicados: readonly Lugar[],
): Lugar | null {
  const referencias = [
    ...(REFERENCIAS_POR_ZONA[zona.id] ?? []),
    ...REFERENCIAS_POR_NIVEL[zona.nivel],
    ...ZONAS_MAQUETA.filter((espacio) => espacio.nivel === zona.nivel).map((espacio) => espacio.id),
  ];
  for (const id of referencias) {
    const lugar = lugaresPorZona.get(id);
    if (id !== zona.id && lugar?.publicado) return lugar;
  }
  return lugaresPublicados.find((lugar) => resolverNivelDeLugar(lugar.piso) === zona.nivel)
    ?? lugaresPorZona.get('p1-entrada-principal')
    ?? lugaresPorZona.get('p1-lobby')
    ?? lugaresPublicados[0]
    ?? null;
}

/**
 * Combina la zona del modelo 3D con los datos reales de Supabase (`api.lugares.listar()`
 * y opcionalmente `api.lugares.obtener(id)`) para poblar la tarjeta inferior.
 */
export function resolverDatosTarjetaZona(
  zona: ZonaMaqueta,
  lugares: Lugar[],
  detalleLugar?: LugarDetalle | null,
  lugarSeleccionado?: Lugar,
): DatosTarjetaZona {
  const lugar = lugarSeleccionado ?? vincularZonaConLugar(zona, lugares);
  const detalleCoincide = detalleLugar && lugar && detalleLugar.id === lugar.id ? detalleLugar : null;

  const titulo = lugar?.nombre ?? zona.nombre;
  const edificio = lugar?.edificio;
  const piso = lugar?.piso;
  const ubicacion = [edificio, piso].filter(Boolean).join(' · ') || zona.nivelTexto;

  const descripcion =
    lugar?.descripcion?.trim() ||
    zona.descripcionReferencia;

  const fotoPortadaUrl =
    lugar?.foto_portada_url ??
    detalleCoincide?.fotos[0]?.url ??
    null;

  return {
    zona,
    lugar,
    titulo,
    ubicacion,
    categoriaNombre: detalleCoincide?.categoria?.nombre ?? NOMBRE_CATEGORIA_ZONA[zona.categoria],
    descripcion,
    fotoPortadaUrl,
    colorCategoria: detalleCoincide?.categoria?.color ?? COLOR_CATEGORIA_ZONA[zona.categoria],
    iconoRespaldo: ICONO_CATEGORIA_ZONA[zona.categoria],
  };
}

export type PuntoRuta = [x: number, y: number, z: number];

export const RAMPA_LOBBY_VOXELES: PuntoRuta[] = [
  [EJE_LOBBY_VOXELES - 2.75, -.26, 18.55], [EJE_LOBBY_VOXELES - 2.75, -.26, 18.0],
  [EJE_LOBBY_VOXELES + 1.7, -.16, 18.0], [EJE_LOBBY_VOXELES + 1.7, -.16, 16.52],
  [EJE_LOBBY_VOXELES - 2.75, -.06, 16.52], [EJE_LOBBY_VOXELES - 2.75, -.06, 15.04],
  [EJE_LOBBY_VOXELES, .05, 15.04], [EJE_LOBBY_VOXELES, .05, LINEA_DESCANSO_CARACOL],
];

export const ESCALERA_LOBBY_VOXELES: { pie: PuntoRuta; cabecera: PuntoRuta } = {
  pie: [9.55, -.27, 15.44],
  cabecera: [8.15, .05, 15.44],
};

const DESVIO_PEATONAL: PuntoRuta = [
  ACCESO_SUR_VOXELES.entrada[0], -.27, ACCESO_SUR_VOXELES.explanadaZ,
];

export const SENDAS_LOBBY_VOXELES: { comun: PuntoRuta[]; rampa: PuntoRuta[]; escalera: PuntoRuta[] } = {
  comun: [ACCESO_SUR_VOXELES.entrada, DESVIO_PEATONAL],
  rampa: [DESVIO_PEATONAL, [2.72, -.27, 20.12], RAMPA_LOBBY_VOXELES[0]],
  escalera: [
    DESVIO_PEATONAL, [9.95, -.27, ACCESO_SUR_VOXELES.explanadaZ],
    [9.95, -.27, ESCALERA_LOBBY_VOXELES.pie[2]], ESCALERA_LOBBY_VOXELES.pie,
  ],
};

export const SENDA_AGORA_VOXELES: PuntoRuta[] = [
  [12.1, -.27, ACCESO_SUR_VOXELES.explanadaZ],
  [14.25, -.27, AGORA_BORDE_SUR + .43],
  [HUELLA_AGORA_VOXELES.x + 1.02, -.27, AGORA_BORDE_SUR + .43],
  [HUELLA_AGORA_VOXELES.x + 1.02, -.05, HUELLA_AGORA_VOXELES.z + AGORA_RADIO * .36],
  [HUELLA_AGORA_VOXELES.x - .33, -.05, HUELLA_AGORA_VOXELES.z + AGORA_RADIO * .36],
];

// Centros de los descansos, desde el Auditorio hasta el Piso 2.
export const CARACOL_AUDITORIO_VOXELES: [PuntoRuta, PuntoRuta, PuntoRuta, PuntoRuta, PuntoRuta] = [
  [9.06, -.8, 10.89],
  [9.06, .05, LINEA_DESCANSO_CARACOL],
  [11.88, 1.25, 13.71],
  [11.88, 2.55, 10.89],
  [9.06, 3.8, 10.89],
];

export type TramoRuta = {
  nivel: NivelCampus;
  nivelLlegada: NivelCampus;
  puntos: PuntoRuta[];
  indicacion: string;
};

type NodoRuta = { nivel: NivelCampus; punto: PuntoRuta; nombre: string };

// X crece hacia el este y Z hacia el sur, igual que en la escena vóxel.
// Los nodos interiores están en puertas o pasillos. Los puntos intermedios
// reproducen los giros de los accesos, las rampas y los descansos.
const PASOS_CAMPUS: Record<string, NodoRuta> = {
  'p1-entrada-principal': { nivel: 'p1', punto: ACCESO_SUR_VOXELES.entrada, nombre: 'Entrada principal' },
  'escalera-lobby': { nivel: 'p1', punto: ESCALERA_LOBBY_VOXELES.pie, nombre: 'la escalera al este de la rampa' },
  'p1-lobby': { nivel: 'p1', punto: [EJE_LOBBY_VOXELES, .05, LINEA_DESCANSO_CARACOL - .78], nombre: 'Lobby' },
  'lobby-oeste': { nivel: 'p1', punto: [-11.87, .05, 7.8], nombre: 'el lado oeste del Lobby' },
  'lobby-este': { nivel: 'p1', punto: [EJE_LOBBY_VOXELES, .05, 7.76], nombre: 'el lado este del Lobby' },
  'paso-laboratorios': { nivel: 'p1', punto: [5.47, -.43, 6.25], nombre: 'el pasillo de laboratorios' },
  'paso-central': { nivel: 'p1', punto: [5.47, -.43, -.4], nombre: 'la intersección de los laboratorios' },
  'paso-oficinas': { nivel: 'p1', punto: [5.47, .05, -6.08], nombre: 'el pasillo entre las oficinas' },
  'paso-domo': { nivel: 'p1', punto: [-11.45, -.43, 3.65], nombre: 'el acceso oeste del Domo' },
  'p1-domo': { nivel: 'p1', punto: [-9.55, -.43, 3.65], nombre: 'Domo' },
  'paso-aulas': { nivel: 'p1', punto: [-11.45, -.5, -7.3], nombre: 'el pasillo de las Aulas' },
  'puerta-aulas': {
    nivel: 'p1', punto: [PUERTAS_EDIFICIO_VOXELES.aulas.x, -.46, -9.45], nombre: 'la puerta norte hacia las Aulas',
  },
  'puerta-banos': {
    nivel: 'p1', punto: [PUERTAS_EDIFICIO_VOXELES.banos.x, -.375, -9.65], nombre: 'la puerta hacia los baños exteriores',
  },
  'patio-sur': { nivel: 'p1', punto: [-8.4, -.375, -10.92], nombre: 'el borde sur del Patio' },
  'p1-patio-maniobras': { nivel: 'p1', punto: [-4.9, -.375, -13.2], nombre: 'Patio de maniobras' },
  'escalera-norte': { nivel: 'p1', punto: [.75, -.375, -10.15], nombre: 'las escaleras norte' },
  'plaza-sur': { nivel: 'p1', punto: [ACCESO_SUR_VOXELES.entrada[0], -.27, ACCESO_SUR_VOXELES.explanadaZ], nombre: 'la explanada sur' },
  'plaza-este': { nivel: 'p1', punto: [12.1, -.27, ACCESO_SUR_VOXELES.explanadaZ], nombre: 'la explanada sureste' },
  'escalera-auditorio': { nivel: 'p1', punto: CARACOL_AUDITORIO_VOXELES[1], nombre: 'el descanso del Auditorio' },
  'p1-auditorio': { nivel: 'p1', punto: [9.06, -.8, 10.5], nombre: 'Auditorio' },
  'escalera-caseta': { nivel: 'p1', punto: [12.48, 0, HUELLA_CASETAS.z + .56], nombre: 'las escaleras de vigilancia' },
  'escalera-caseta-pb': { nivel: 'pb', punto: [12.48, -3, HUELLA_CASETAS.z - 1.2], nombre: 'el descanso de Planta Baja' },
  'pb-estacionamiento': { nivel: 'pb', punto: [2.7, -2.97, 7.5], nombre: 'Estacionamiento' },
  'pb-areas-verdes': { nivel: 'pb', punto: [-7.4, -2.675, -4.6], nombre: 'Áreas verdes' },
  'llegada-domo': { nivel: 'p2', punto: [-9.76, 3.8, 5.45], nombre: 'el barandal oeste' },
  'llegada-norte': { nivel: 'p2', punto: [6.43, 3.8, -8.34], nombre: 'el acceso norte del Piso 2' },
  'llegada-sur': { nivel: 'p2', punto: [CARACOL_AUDITORIO_VOXELES[4][0], 3.8, 10.29], nombre: 'el acceso sureste del Piso 2' },
  'p2-oeste': { nivel: 'p2', punto: [-10.55, 3.8, 8.62], nombre: 'el pasillo oeste' },
  'p2-sur': { nivel: 'p2', punto: [6.05, 3.8, 8.63], nombre: 'el pasillo sur' },
  'p2-este': { nivel: 'p2', punto: [6.05, 3.8, 1.12], nombre: 'el pasillo este' },
  'p2-norte': { nivel: 'p2', punto: [6.05, 3.8, -4.3], nombre: 'el pasillo norte' },
};

type EnlaceRuta = [desde: string, hasta: string, giros?: PuntoRuta[], ida?: string, vuelta?: string];

const ENLACES_CAMPUS: EnlaceRuta[] = [
  ['p1-entrada-principal', 'p1-lobby', [
    ...SENDAS_LOBBY_VOXELES.comun.slice(1), ...SENDAS_LOBBY_VOXELES.rampa.slice(1, -1),
    ...RAMPA_LOBBY_VOXELES,
  ], 'Sigue la rampa en zigzag y entra por el Lobby.', 'Sal del Lobby por la rampa en zigzag hacia la Entrada principal.'],
  ['p1-entrada-principal', 'escalera-lobby', [
    ...SENDAS_LOBBY_VOXELES.escalera.slice(0, -1),
  ],
    'Cruza la explanada hasta los escalones del lado este de la rampa.',
    'Cruza la explanada hacia la Entrada principal.'],
  ['escalera-lobby', 'p1-lobby', [
    ESCALERA_LOBBY_VOXELES.cabecera, [PUERTAS_EDIFICIO_VOXELES.lobby.x, .05, ESCALERA_LOBBY_VOXELES.cabecera[2]],
    [PUERTAS_EDIFICIO_VOXELES.lobby.x, PUERTAS_EDIFICIO_VOXELES.lobby.piso, PUERTAS_EDIFICIO_VOXELES.lobby.z],
  ], 'Sube los escalones junto a la fachada y entra al Lobby por la puerta principal.',
  'Sal del Lobby y baja por los escalones junto a la fachada.'],
  ['p1-lobby', 'lobby-oeste', [[-11.87, .05, 10.15]]],
  ['p1-lobby', 'lobby-este'],
  ['lobby-oeste', 'paso-domo', [[-11.87, -.43, 4.35], [-11.87, -.43, 3.65]],
    'Baja por la rampa oeste del Lobby hacia el Domo.', 'Sube por la rampa oeste hasta el Lobby.'],
  ['paso-domo', 'p1-domo'], ['paso-domo', 'paso-aulas'],
  ['paso-aulas', 'puerta-aulas', [[
    PUERTAS_EDIFICIO_VOXELES.aulas.x, PUERTAS_EDIFICIO_VOXELES.aulas.piso, PUERTAS_EDIFICIO_VOXELES.aulas.z,
  ]], 'Avanza por el pasillo y cruza la puerta norte hacia las Aulas.', 'Entra al edificio por la puerta de las Aulas.'],
  ['puerta-aulas', 'patio-sur', [[-11.45, -.375, -10.92]]],
  ['patio-sur', 'p1-patio-maniobras'],
  ['p1-patio-maniobras', 'escalera-norte', [[.75, -.375, -13.2]]],
  ['lobby-este', 'paso-laboratorios', undefined, 'Baja tres escalones al pasillo de laboratorios.',
    'Sube tres escalones para volver al Lobby.'],
  ['paso-laboratorios', 'paso-central'], ['paso-central', 'paso-oficinas', [[5.47, -.43, -1.9], [5.47, .05, -2.6]]],
  ['paso-oficinas', 'puerta-banos', [
    [5.48, .05, -7.95],
    [PUERTAS_EDIFICIO_VOXELES.banos.x, PUERTAS_EDIFICIO_VOXELES.banos.piso, PUERTAS_EDIFICIO_VOXELES.banos.z],
  ], 'Continúa por el pasillo y cruza la puerta norte de los baños exteriores.',
  'Regresa al pasillo interior por la puerta de los baños exteriores.'],
  ['puerta-banos', 'escalera-norte', [[5.48, -.375, -10.15]]],
  ['p1-entrada-principal', 'plaza-sur'],
  ['plaza-sur', 'plaza-este'],
  ['p1-lobby', 'escalera-auditorio', [[7.45, .05, 13.34], [7.45, .05, LINEA_DESCANSO_CARACOL]],
    'Al entrar al Lobby, gira a la derecha hacia la escalera de caracol.',
    'Vuelve por el acceso directo de la escalera de caracol al Lobby.'],
  ['plaza-este', 'escalera-caseta', [[12.48, 0, HUELLA_CASETAS.z - 2.15]]],
  ['escalera-auditorio', 'p1-auditorio', [CARACOL_AUDITORIO_VOXELES[0]], 'Baja por el primer tramo del caracol al Auditorio.',
    'Sube por el caracol hasta el descanso del Piso 1.'],
  ['escalera-caseta', 'escalera-caseta-pb', [[16.74, -1.5, HUELLA_CASETAS.z + .56], [16.74, -1.5, HUELLA_CASETAS.z - 1.2]],
    'Baja por las escaleras de vigilancia a Planta Baja.', 'Sube las escaleras de vigilancia al Piso 1.'],
  ['escalera-caseta-pb', 'pb-estacionamiento', [[12.48, -3, 13], [5.5, -2.97, 13], [5.5, -2.97, 7.5]],
    'Desde el pie de las escaleras de vigilancia, sigue el pasillo hacia el estacionamiento.',
    'Regresa a las escaleras de la caseta de vigilancia por el pasillo de Planta Baja.'],
  ['pb-estacionamiento', 'pb-areas-verdes', [[-6.9, -2.97, 7.5], [-6.9, -2.97, -1.2]]],
  ['p1-domo', 'llegada-domo', [[-9.05, -.43, 3.65], [-4.45, 1.69, 3.65], [-4.45, 1.69, 5.45]],
    'Sube por las escaleras del Domo al barandal oeste del Piso 2.', 'Baja por las escaleras del Domo al Piso 1.'],
  ['escalera-norte', 'llegada-norte', [[5.6, 3.8, -10.15], [6.43, 3.8, -10.15]],
    'Sube por las escaleras norte del Patio y gira hacia el pasillo del Piso 2.',
    'Baja por las escaleras norte hacia el Patio de maniobras.'],
  ['escalera-auditorio', 'llegada-sur', CARACOL_AUDITORIO_VOXELES.slice(2),
    'Sube por el caracol cuadrado del Auditorio al Piso 2.', 'Baja por el caracol cuadrado hasta el descanso del Piso 1.'],
  ['llegada-domo', 'p2-oeste', [[-10.55, 3.8, 5.45]]],
  ['p2-oeste', 'p2-sur'], ['p2-sur', 'p2-este'], ['p2-este', 'p2-norte'],
  ['llegada-norte', 'p2-norte', [[6.05, 3.8, -8.08]]],
  ['llegada-sur', 'p2-sur', [[9.06, 3.8, 8.63]]],
];

// Cada destino restante se conecta por el lado de su puerta. Los anexos
// comparten la red de la maqueta aunque no tengan una fila en Supabase.
const ACCESOS_CAMPUS: [id: string, desde: string, punto: PuntoRuta, giros?: PuntoRuta[]][] = [
  ['pb-caseta-vigilancia', 'escalera-caseta-pb', [9.9, -2.95, HUELLA_CASETAS.z + 2.12],
    [[13.25, -3, HUELLA_CASETAS.z - 1.2], [13.25, -3, HUELLA_CASETAS.z + 2.12]]],
  ['p1-caseta-vigilancia', 'escalera-caseta', [9.9, .05, HUELLA_CASETAS.z + 2.12], [[12.35, .05, HUELLA_CASETAS.z + 2.12]]],
  ['p1-agora', 'plaza-este', SENDA_AGORA_VOXELES[SENDA_AGORA_VOXELES.length - 1], SENDA_AGORA_VOXELES.slice(1, -1)],
  ['p1-aulas', 'puerta-aulas', [-18.4, -.5, -12], [[-11.45, -.5, -12]]],
  ['p1-entrada-patio-maniobras', 'puerta-aulas', [-11.45, -.49, -9.95]],
  ['p1-banos-afuera', 'puerta-banos', [9.6, -.55, -14.1], [[6.45, -.375, -10.15], [6.45, -.375, -14.1]]],
  ['p1-lab-electronica', 'paso-laboratorios', [4.43, -.43, 4.1], [[5.47, -.43, 4.1]]],
  ['p1-lab-fisica', 'paso-central', [4.43, -.43, -.4]],
  ['p1-lab-biotec-2', 'paso-laboratorios', [6.36, -.43, 3.65], [[5.47, -.43, 3.65]]],
  ['p1-lab-biotec-1', 'paso-central', [6.36, -.43, -.1], [[5.47, -.43, -.1]]],
  ['p1-banos-abajo', 'paso-oficinas', [6.36, .05, -3.6], [[5.47, .05, -3.6]]],
  ['p1-enfermeria', 'paso-oficinas', [6.36, .05, -6.8], [[5.47, .05, -6.8]]],
  ['p1-oficinas-biotec', 'paso-oficinas', [1.8, .05, -5.6], [[1.8, .05, -6.08]]],
  ['p1-anexo-oficinas-oeste', 'paso-oficinas', [-5.24, .05, -5.6], [[-5.24, .05, -6.08]]],
  ['p1-anexo-oficinas-norte', 'paso-oficinas', [1.8, .05, -6.54], [[1.8, .05, -6.08]]],
  ['p1-anexo-aula', 'paso-oficinas', [-5.24, .05, -6.54], [[-5.24, .05, -6.08]]],
  ['p1-anexo-oficina-auditorio', 'lobby-este', [6.36, .05, 6.68], [[5.47, .05, 6.68]]],
  ['p2-psicologia', 'p2-oeste', [-9.8, 3.85, -3.83], [[-10.55, 3.8, -3.7]]],
  ['p2-sala-maestros', 'p2-oeste', [-7.35, 3.85, -1.4], [[-10.55, 3.8, -1.4]]],
  ['p2-lab-computo-3', 'p2-oeste', [-7.35, 3.85, -6], [[-10.55, 3.8, -3.68], [-7.45, 3.8, -3.68], [-7.45, 3.8, -6]]],
  ['p2-lab-computo-2', 'p2-norte', [4.76, 3.85, -6], [[6.05, 3.8, -6]]],
  ['p2-lab-computo-1', 'p2-este', [4.76, 3.85, -1.4], [[6.05, 3.8, -1.4]]],
  ['p2-servicios-escolares', 'p2-este', [4.78, 3.85, 4.4], [[6.05, 3.8, 4.4]]],
  ['p2-banos-arriba', 'p2-este', [7.05, 3.85, -1.725], [[6.05, 3.8, -1.725]]],
  ['p2-oficinas', 'p2-este', [7.05, 3.85, 3.05], [[6.05, 3.8, 3.05]]],
  ['p2-anexo-oficina-norte', 'p2-norte', [7.05, 3.85, -4.025], [[6.05, 3.8, -4.025]]],
  ['p2-anexo-aula-norte', 'p2-norte', [7.05, 3.85, -6.4], [[6.05, 3.8, -6.4]]],
  ['p2-direccion', 'p2-sur', [1.2, 3.85, 9.03], [[1.2, 3.8, 8.63]]],
  ['p2-recursos-materiales', 'p2-oeste', [-7.6, 3.85, 9.03], [[-7.6, 3.8, 8.63]]],
];

for (const [id, padre, punto, giros] of ACCESOS_CAMPUS) {
  const zona = ZONAS_MAQUETA.find((z) => z.id === id) ?? ANEXOS_VOXELES.find((z) => z.id === id);
  if (!zona) continue;
  PASOS_CAMPUS[id] = { nivel: zona.nivel, punto, nombre: zona.nombre };
  ENLACES_CAMPUS.push([padre, id, giros, `Ve hacia ${zona.nombre}.`]);
}

const METADATOS_DESTINOS = [
  ...ZONAS_MAQUETA.map((zona) => ({
    id: zona.id, nombre: zona.nombre, nivel: zona.nivel, categoria: NOMBRE_CATEGORIA_ZONA[zona.categoria],
    aliases: zona.aliases,
  })),
  ...ANEXOS_VOXELES.map((zona) => ({
    id: zona.id, nombre: zona.nombre, nivel: zona.nivel, categoria: 'Académico y Oficinas', aliases: [],
  })),
];

export type OpcionRuta = {
  id: string;
  nombre: string;
  piso: string;
  categoria: string;
  nodoId: string | null;
  textoBusqueda: string;
};

export function opcionesRutaCampus(
  lugares: readonly Lugar[],
  categorias: ReadonlyMap<number, string>,
): OpcionRuta[] {
  const vinculados = new Map<string, Lugar>();
  const sinVinculo: Lugar[] = [];
  for (const lugar of lugares) {
    if (!lugar.publicado) continue;
    const nivel = resolverNivelDeLugar(lugar.piso);
    const nombre = normalizarTextoZona(lugar.nombre);
    const exactos = METADATOS_DESTINOS.filter((zona) => normalizarTextoZona(zona.nombre) === nombre);
    const modelado = resolverZonaDeLugar(lugar);
    const destino = exactos.find((zona) => zona.nivel === nivel) ?? modelado
      ?? (exactos.length === 1 ? exactos[0] : null);
    if (destino && !vinculados.has(destino.id)) vinculados.set(destino.id, lugar);
    else sinVinculo.push(lugar);
  }
  const opciones = METADATOS_DESTINOS.map(({ id, nombre, nivel, categoria, aliases }) => {
    const lugar = vinculados.get(id);
    const piso = ETIQUETA_NIVEL[nivel];
    const etiqueta = lugar?.nombre ?? nombre;
    const tipo = categorias.get(lugar?.categoria_id ?? -1) ?? categoria;
    return {
      id, nombre: etiqueta, piso, categoria: tipo, nodoId: PASOS_CAMPUS[id] ? id : null,
      textoBusqueda: normalizarTextoZona([nombre, etiqueta, piso, tipo, ...aliases].join(' ')),
    };
  });
  for (const lugar of sinVinculo) {
    const categoria = categorias.get(lugar.categoria_id ?? -1) ?? 'Sin categoría';
    const piso = lugar.piso?.trim() || 'Piso sin indicar';
    const coincidencia = [...vinculados].find(([, otro]) =>
      normalizarTextoZona(otro.nombre) === normalizarTextoZona(lugar.nombre)
      && resolverNivelDeLugar(otro.piso) === resolverNivelDeLugar(lugar.piso),
    );
    opciones.push({
      id: lugar.id, nombre: lugar.nombre, piso, categoria, nodoId: coincidencia?.[0] ?? null,
      textoBusqueda: normalizarTextoZona(`${lugar.nombre} ${piso} ${categoria}`),
    });
  }
  return opciones.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.piso.localeCompare(b.piso, 'es'));
}

export function calcularRutaCampus(origen: string, destino: string): TramoRuta[] | null {
  const llegada = PASOS_CAMPUS[destino];
  if (!PASOS_CAMPUS[origen] || !llegada) return null;

  type Conexion = { hasta: string; costo: number; tramo: TramoRuta };
  const conexiones = new Map<string, Conexion[]>();
  function agregar(desde: string, hasta: string, giros: PuntoRuta[], indicacion?: string) {
    const a = PASOS_CAMPUS[desde];
    const b = PASOS_CAMPUS[hasta];
    const puntos = [a.punto, ...giros, b.punto];
    let costo = 0;
    for (let i = 1; i < puntos.length; i++) {
      const [x, y, z] = puntos[i];
      const [xa, ya, za] = puntos[i - 1];
      costo += Math.hypot(x - xa, z - za, 2 * (y - ya));
    }
    const tramo = { nivel: a.nivel, nivelLlegada: b.nivel, puntos, indicacion: indicacion ?? `Avanza hacia ${b.nombre}.` };
    const vecinos = conexiones.get(desde) ?? [];
    vecinos.push({ hasta, costo, tramo });
    conexiones.set(desde, vecinos);
  }
  for (const [a, b, giros = [], ida, vuelta] of ENLACES_CAMPUS) {
    agregar(a, b, giros, ida);
    agregar(b, a, [...giros].reverse(), vuelta);
  }

  const distancias = new Map<string, number>([[origen, 0]]);
  const anteriores = new Map<string, { desde: string; tramo: TramoRuta }>();
  const pendientes = new Set([origen]);
  while (pendientes.size) {
    const actual = [...pendientes].reduce((mejor, nodo) =>
      (distancias.get(nodo) ?? Infinity) < (distancias.get(mejor) ?? Infinity) ? nodo : mejor,
    );
    if (actual === destino) break;
    pendientes.delete(actual);
    const distancia = distancias.get(actual) ?? Infinity;
    for (const conexion of conexiones.get(actual) ?? []) {
      const candidato = distancia + conexion.costo;
      if (candidato >= (distancias.get(conexion.hasta) ?? Infinity)) continue;
      distancias.set(conexion.hasta, candidato);
      anteriores.set(conexion.hasta, { desde: actual, tramo: conexion.tramo });
      pendientes.add(conexion.hasta);
    }
  }
  if (!distancias.has(destino)) return null;

  const ruta: TramoRuta[] = [{
    nivel: llegada.nivel,
    nivelLlegada: llegada.nivel,
    puntos: [llegada.punto],
    indicacion: origen === destino ? `Ya estás en ${llegada.nombre}.` : `Llegaste a ${llegada.nombre}.`,
  }];
  for (let nodo = destino; nodo !== origen;) {
    const anterior = anteriores.get(nodo);
    if (!anterior) return null;
    ruta.push(anterior.tramo);
    nodo = anterior.desde;
  }
  return ruta.reverse();
}
