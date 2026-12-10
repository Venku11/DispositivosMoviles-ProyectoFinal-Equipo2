// Orden de apilado. El cristal nunca lleva `elevation`: el orden se resuelve con `zIndex`.
export const zIndex = {
  mapa: 0,
  controles: 10,
  tarjeta: 20,
  barra: 30,
  panel: 40,
  velo: 50,
  aviso: 60,
} as const;
