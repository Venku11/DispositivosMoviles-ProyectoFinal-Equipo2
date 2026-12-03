// Contexto de sesión: quién está conectado y cuál es su perfil (con su rol).
//   const { sesion, perfil, cargando, recargarPerfil } = useSesion();
import type { Session } from '@supabase/supabase-js';
import type { Perfil } from '@guia/compartido';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/supabase';

type ValorSesion = {
  sesion: Session | null;
  perfil: Perfil | null;
  /** true mientras se revisa si había una sesión guardada. */
  cargando: boolean;
  recargarPerfil: () => Promise<void>;
};

const ContextoSesion = createContext<ValorSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api.auth
      .sesionActual()
      .then(setSesion)
      .finally(() => setCargando(false));
    // Ojo: dentro de este callback solo se actualiza estado (no llamar a Supabase aquí).
    return api.auth.alCambiarSesion(setSesion);
  }, []);

  const idUsuario = sesion?.user.id;

  const recargarPerfil = useCallback(async () => {
    if (!idUsuario) {
      setPerfil(null);
      return;
    }
    try {
      setPerfil(await api.auth.perfilActual());
    } catch {
      setPerfil(null);
    }
  }, [idUsuario]);

  useEffect(() => {
    void recargarPerfil();
  }, [recargarPerfil]);

  return (
    <ContextoSesion.Provider value={{ sesion, perfil, cargando, recargarPerfil }}>
      {children}
    </ContextoSesion.Provider>
  );
}

export function useSesion(): ValorSesion {
  const valor = useContext(ContextoSesion);
  if (!valor) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>');
  return valor;
}
