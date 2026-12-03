// Contexto de sesión del panel: quién está conectado y cuál es su rol.
import type { Session } from '@supabase/supabase-js';
import type { Perfil } from '@guia/compartido';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/supabase';

type ValorSesion = {
  sesion: Session | null;
  perfil: Perfil | null;
  /** true mientras se revisa la sesión guardada o se carga el perfil. */
  cargando: boolean;
  /** true si el usuario llegó desde el enlace de "restablecer contraseña". */
  recuperandoContrasena: boolean;
  recargarPerfil: () => Promise<void>;
};

const ContextoSesion = createContext<ValorSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [revisandoSesion, setRevisandoSesion] = useState(true);
  // id del usuario cuyo perfil ya terminó de cargarse (para no mostrar "sin acceso" antes de tiempo)
  const [perfilCargadoDe, setPerfilCargadoDe] = useState<string | null>(null);
  const [recuperandoContrasena, setRecuperando] = useState(false);

  useEffect(() => {
    api.auth.sesionActual().then(setSesion).finally(() => setRevisandoSesion(false));
    const { data } = api.cliente.auth.onAuthStateChange((evento, nueva) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true);
      setSesion(nueva);
    });
    return () => data.subscription.unsubscribe();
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
    } finally {
      setPerfilCargadoDe(idUsuario);
    }
  }, [idUsuario]);

  useEffect(() => {
    void recargarPerfil();
  }, [recargarPerfil]);

  return (
    <ContextoSesion.Provider
      value={{
        sesion,
        perfil,
        cargando: revisandoSesion || (!!idUsuario && perfilCargadoDe !== idUsuario),
        recuperandoContrasena,
        recargarPerfil,
      }}
    >
      {children}
    </ContextoSesion.Provider>
  );
}

export function useSesion(): ValorSesion {
  const valor = useContext(ContextoSesion);
  if (!valor) throw new Error('useSesion debe usarse dentro de <ProveedorSesion>');
  return valor;
}
