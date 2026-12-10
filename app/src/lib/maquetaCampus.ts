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

const HUELLA_CASETAS = { x: 9.9, z: 17.7, w: 4.4, d: 4.0 };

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
    geometriaVoxeles: { x: -4.7, y: -0.43, z: 16.05, w: 12.8, h: 0.32, d: 9.6 },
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
    geometriaVoxeles: { x: -3.0, z: 9.5, w: 19, d: 3.6 },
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
      'Foro al aire libre con gradas semicirculares ubicado en la explanada sureste del campus.',
    aliases: ['agora', 'foro agora'],
    geometria: { x: 17.5, y: 0.65, z: 14.5, w: 8.8, h: 1.4, d: 8.8, color: '#2D7D5E', forma: 'agora' },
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
