// Compatibilidad: la fuente de verdad ahora es @/ui/tokens.
// Este archivo conserva la superficie pública de siempre (`colores`, `espacio`, `radio`)
// y suma `radios`, `tipografia` y `sombras`. `radio` sigue siendo el número 12 y
// `colores.fondo` sigue siendo un hex de 6 dígitos (se inyecta en el CSS del visor 3D).
export { colores, espacio, radio, radios, tipografia, sombras } from '@/ui/tokens';

export function esPantallaCompacta(ancho: number, alto: number): boolean {
  return ancho <= 375 || alto <= 700;
}
