import { puede } from '@guia/compartido';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Cargando } from '../componentes/Guardias';
import { Aviso, Teselado } from '../componentes/ui';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

export function IniciarSesion() {
  const { sesion, perfil, cargando } = useSesion();
  const ubicacion = useLocation();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [modoRecuperar, setModoRecuperar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  if (cargando) return <Cargando />;
  if (sesion) {
    const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? '/';
    return <Navigate to={puede.entrarAlPanel(perfil) ? destino : '/sin-acceso'} replace />;
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      if (modoRecuperar) {
        await api.auth.recuperarContrasena(correo, `${window.location.origin}/restablecer`);
        setAviso('Si existe una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva.');
      } else {
        await api.auth.iniciarSesion(correo, contrasena);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="acceso">
      <form className="tarjeta formulario acceso-tarjeta" onSubmit={enviar} noValidate>
        <div className="acceso-marca">
          <Teselado tam={28} />
          <span>Guía UPIIT</span>
        </div>
        <h1>{modoRecuperar ? 'Recuperar contraseña' : 'Panel de la guía'}</h1>
        <p className="suave">
          {modoRecuperar
            ? 'Te enviaremos un enlace a tu correo.'
            : 'Acceso para guías y administradores.'}
        </p>

        <label>
          Correo
          <input type="email" autoComplete="email" required value={correo}
            onChange={(e) => setCorreo(e.target.value)} />
        </label>
        {!modoRecuperar && (
          <label>
            Contraseña
            <input type="password" autoComplete="current-password" required value={contrasena}
              onChange={(e) => setContrasena(e.target.value)} />
          </label>
        )}

        {error && <Aviso tipo="error">{error}</Aviso>}
        {aviso && <Aviso tipo="exito">{aviso}</Aviso>}

        <button className="boton" disabled={enviando}>
          {enviando ? 'Un momento…' : modoRecuperar ? 'Enviar enlace' : 'Entrar'}
        </button>
        <button type="button" className="boton-texto" onClick={() => { setModoRecuperar(!modoRecuperar); setError(null); setAviso(null); }}>
          {modoRecuperar ? 'Volver a iniciar sesión' : 'Olvidé mi contraseña'}
        </button>
      </form>
    </div>
  );
}
