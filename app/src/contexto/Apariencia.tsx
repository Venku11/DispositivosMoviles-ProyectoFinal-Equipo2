// Preferencias de apariencia que se guardan en el celular (no en la cuenta).
//   const { barraTransparente, cambiarBarraTransparente } = useApariencia();
// Hoy solo hay una: la barra de pestañas de abajo, opaca (como estaba) o transparente.
// Se guarda en el localStorage de expo-sqlite (el mismo que usa la sesión), que se lee al instante.
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const CLAVE_BARRA_TRANSPARENTE = 'guia.apariencia.barraTransparente';

function leerBarraTransparente(): boolean {
  try {
    return localStorage.getItem(CLAVE_BARRA_TRANSPARENTE) === '1';
  } catch {
    return false;
  }
}

type ValorApariencia = {
  barraTransparente: boolean;
  cambiarBarraTransparente: (valor: boolean) => void;
};

const ContextoApariencia = createContext<ValorApariencia | null>(null);

export function ProveedorApariencia({ children }: { children: ReactNode }) {
  const [barraTransparente, setBarraTransparente] = useState(leerBarraTransparente);

  const cambiarBarraTransparente = useCallback((valor: boolean) => {
    setBarraTransparente(valor);
    try {
      localStorage.setItem(CLAVE_BARRA_TRANSPARENTE, valor ? '1' : '0');
    } catch {
      // Si no se puede guardar, el cambio vale solo mientras la app esté abierta.
    }
  }, []);

  const valor = useMemo(
    () => ({ barraTransparente, cambiarBarraTransparente }),
    [barraTransparente, cambiarBarraTransparente],
  );

  return <ContextoApariencia.Provider value={valor}>{children}</ContextoApariencia.Provider>;
}

export function useApariencia(): ValorApariencia {
  const valor = useContext(ContextoApariencia);
  if (!valor) throw new Error('useApariencia debe usarse dentro de <ProveedorApariencia>');
  return valor;
}