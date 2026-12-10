// Opción del sistema "Quitar animaciones" / "Reducir movimiento".
// Con ella activa: sin escala, sin desplazamientos, sin bucles; solo fundidos cortos.
//
// Un único almacén a nivel de módulo comparte una sola suscripción del sistema entre
// todos los componentes (una lista de tarjetas no abre cientos de oyentes). La
// suscripción se crea con el primer consumidor y se limpia cuando el último se va.
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, type EmitterSubscription } from 'react-native';

let reducido = false;
let suscripcionSistema: EmitterSubscription | null = null;
const oyentes = new Set<() => void>();

function fijarValor(nuevo: boolean) {
  if (nuevo === reducido) return;
  reducido = nuevo;
  oyentes.forEach((oyente) => oyente());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);

  if (oyentes.size === 1) {
    suscripcionSistema = AccessibilityInfo.addEventListener('reduceMotionChanged', fijarValor);
    AccessibilityInfo.isReduceMotionEnabled()
      .then((activo) => {
        // Si ya no hay consumidores, no hace falta publicar nada.
        if (oyentes.size > 0) fijarValor(activo);
      })
      .catch(() => {
        // Sin dato del sistema se conserva el último valor conocido.
      });
  }

  return () => {
    oyentes.delete(oyente);
    if (oyentes.size === 0) {
      suscripcionSistema?.remove();
      suscripcionSistema = null;
    }
  };
}

// Consulta inicial al cargar el módulo: así el valor ya suele ser el correcto cuando
// monta la primera pantalla (la respuesta del sistema es asíncrona).
AccessibilityInfo.isReduceMotionEnabled()
  .then(fijarValor)
  .catch(() => {
    // Sin dato del sistema se asume movimiento normal.
  });

const leerValor = () => reducido;
const valorInicialServidor = () => false;

export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(suscribir, leerValor, valorInicialServidor);
}
