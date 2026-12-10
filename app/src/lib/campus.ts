// Datos del campus que usan el mapa y el escáner (Sprint 3).
import type { Lugar } from '@guia/compartido';

/**
 * Centro del campus UPIIT: Plaza Bicentenario, Blvd. Guillermo Valle, Tlaxcala.
 * Fuente: geolocalización del registro de escuelas de la SEP (CCT 29DPN0001E).
 * Solo se usa para centrar el mapa cuando todavía no hay lugares cargados.
 */
export const CENTRO_CAMPUS = { latitud: 19.323142, longitud: -98.233699 };

/** Lo que reciben las dos versiones del mapa (MapaCampus.tsx y MapaCampus.web.tsx). */
export type PropsMapaCampus = {
  lugares: Lugar[];
  /** Color del marcador de cada lugar (el de su categoría). */
  colorDe: (lugar: Lugar) => string;
  seleccionadoId: string | null;
  onSeleccionar: (id: string | null) => void;
};

/** Enlace que abre Google Maps (app o web) con la ruta a pie hasta el lugar. */
export function urlComoLlegar(lugar: Pick<Lugar, 'latitud' | 'longitud'>): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lugar.latitud},${lugar.longitud}&travelmode=walking`;
}
