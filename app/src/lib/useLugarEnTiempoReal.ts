import type { LugarDetalle } from '@guia/compartido';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/supabase';

export function useLugarEnTiempoReal(id: string) {
  const [resultado, setResultado] = useState<{
    id: string;
    lugar?: LugarDetalle | null;
    error?: string;
  }>();
  const [intento, setIntento] = useState(0);
  const reintentar = useCallback(() => setIntento((actual) => actual + 1), []);

  useEffect(() => {
    let vigente = true;
    let peticion = 0;
    async function cargar() {
      const numero = ++peticion;
      try {
        const lugar = await api.lugares.obtener(id);
        if (vigente && numero === peticion) setResultado({ id, lugar });
      } catch (e) {
        if (vigente && numero === peticion) {
          const error = e instanceof Error ? e.message : 'No se pudo cargar el lugar.';
          setResultado((actual) => ({ id, lugar: actual?.id === id ? actual.lugar : undefined, error }));
        }
      }
    }
    const cancelar = api.lugares.suscribirse(({ nuevo, anterior }) => {
      if (nuevo?.id === id || anterior?.id === id) void cargar();
    });
    void cargar();
    return () => {
      vigente = false;
      cancelar();
    };
  }, [id, intento]);

  return {
    lugar: resultado?.id === id ? resultado.lugar : undefined,
    error: resultado?.id === id ? resultado.error : undefined,
    reintentar,
  };
}
