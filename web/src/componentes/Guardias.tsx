// Protegen rutas según la sesión y el rol. La seguridad real está en la base de datos;
// esto solo evita mostrar pantallas que el usuario no podría usar.
import { puede } from '@guia/compartido';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { EstadoVacio, Teselado } from './ui';
import { useSesion } from '../contexto/Sesion';

export function Cargando() {
  return (
    <div className="centrado" role="status" aria-live="polite">
      <span className="cargando-pulso" aria-hidden="true">
        <Teselado tam={36} />
      </span>
      <span>Cargando…</span>
    </div>
  );
}

/** Solo guías y administradores. */
export function RequiereStaff({ children }: { children: ReactNode }) {
  const { sesion, perfil, cargando } = useSesion();
  const ubicacion = useLocation();
  if (cargando) return <Cargando />;
  if (!sesion) return <Navigate to="/iniciar-sesion" replace state={{ desde: ubicacion.pathname }} />;
  if (!puede.entrarAlPanel(perfil)) return <Navigate to="/sin-acceso" replace />;
  return <>{children}</>;
}

/** Solo administradores. */
export function RequiereAdmin({ children }: { children: ReactNode }) {
  const { perfil } = useSesion();
  if (perfil?.rol !== 'admin') {
    return (
      <section className="tarjeta">
        {/* La tesela guinda marca el rol de administrador (identidad). */}
        <EstadoVacio
          titulo="Solo para administradores"
          texto="Tu cuenta de guía no tiene acceso a esta sección."
          color="#742143"
        />
      </section>
    );
  }
  return <>{children}</>;
}
