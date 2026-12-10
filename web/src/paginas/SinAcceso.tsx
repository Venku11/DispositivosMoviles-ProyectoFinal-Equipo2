import { Navigate } from 'react-router-dom';
import { puede } from '@guia/compartido';
import { Teselado } from '../componentes/ui';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

export function SinAcceso() {
  const { sesion, perfil } = useSesion();
  if (!sesion) return <Navigate to="/iniciar-sesion" replace />;
  if (puede.entrarAlPanel(perfil)) return <Navigate to="/" replace />;

  return (
    <div className="acceso">
      <section className="tarjeta formulario acceso-tarjeta">
        <div className="acceso-marca">
          <Teselado tam={28} />
          <span>Guía UPIIT</span>
        </div>
        <h1>Sin acceso al panel</h1>
        <p className="suave">
          Tu cuenta es de visitante. El panel es solo para guías y administradores; usa la app
          móvil para recorrer el campus. Si necesitas acceso, pídele a un administrador que
          cambie tu rol.
        </p>
        <button className="boton" onClick={() => void api.auth.cerrarSesion()}>
          Usar otra cuenta
        </button>
      </section>
    </div>
  );
}
