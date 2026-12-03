// Página a la que llega el enlace de "olvidé mi contraseña" (desde la app o el panel).
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Cargando } from '../componentes/Guardias';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

export function Restablecer() {
  const { sesion, cargando } = useSesion();
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (cargando) return <Cargando />;

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (contrasena.length < 8) return setError('La contraseña debe tener al menos 8 caracteres');
    if (contrasena !== confirmacion) return setError('Las contraseñas no coinciden');
    setEnviando(true);
    try {
      await api.auth.cambiarContrasena(contrasena);
      setListo(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <form className="tarjeta formulario" onSubmit={guardar} noValidate>
        <h1>Nueva contraseña</h1>
        {!sesion ? (
          <p className="error">
            El enlace expiró o ya se usó. Pide uno nuevo desde “Olvidé mi contraseña”.
          </p>
        ) : listo ? (
          <>
            <p className="exito">Listo. Ya puedes entrar con tu nueva contraseña en la app o en el panel.</p>
            <Link className="boton" to="/">Ir al panel</Link>
          </>
        ) : (
          <>
            <label>
              Contraseña nueva
              <input type="password" autoComplete="new-password" value={contrasena}
                onChange={(e) => setContrasena(e.target.value)} />
            </label>
            <label>
              Confirmar contraseña
              <input type="password" autoComplete="new-password" value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)} />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boton" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
