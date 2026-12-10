// Página a la que llega el enlace de "olvidé mi contraseña" (desde la app o el panel).
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Cargando } from '../componentes/Guardias';
import { Aviso, Teselado } from '../componentes/ui';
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
      <form className="tarjeta formulario acceso-tarjeta" onSubmit={guardar} noValidate>
        <div className="acceso-marca">
          <Teselado tam={28} />
          <span>Guía UPIIT</span>
        </div>
        <h1>Nueva contraseña</h1>
        {!sesion ? (
          <Aviso tipo="error">
            El enlace expiró o ya se usó. Pide uno nuevo desde “Olvidé mi contraseña”.
          </Aviso>
        ) : listo ? (
          <>
            <Aviso tipo="exito">Listo. Ya puedes entrar con tu nueva contraseña en la app o en el panel.</Aviso>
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
            {error && <Aviso tipo="error">{error}</Aviso>}
            <button className="boton" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
