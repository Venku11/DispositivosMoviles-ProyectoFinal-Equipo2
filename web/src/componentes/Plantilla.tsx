// Estructura del panel: barra lateral con las secciones y contenido a la derecha.
import { NOMBRE_ROL, puede } from '@guia/compartido';
import { NavLink, Outlet } from 'react-router-dom';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

export function Plantilla() {
  const { perfil } = useSesion();

  const secciones = [
    { a: '/', texto: 'Inicio', visible: true },
    { a: '/lugares', texto: 'Lugares', visible: puede.editarContenido(perfil) },
    { a: '/eventos', texto: 'Eventos', visible: puede.editarContenido(perfil) },
    { a: '/codigos-qr', texto: 'Códigos QR', visible: puede.editarContenido(perfil) },
    { a: '/estadisticas', texto: 'Estadísticas', visible: puede.verEstadisticas(perfil) },
    { a: '/usuarios', texto: 'Usuarios', visible: puede.gestionarUsuarios(perfil) },
  ];

  return (
    <div className="plantilla">
      <aside className="lateral">
        <div className="marca">
          <span className="marca-icono" aria-hidden="true">◉</span>
          <div>
            <strong>Guía del campus</strong>
            <small>Panel de administración</small>
          </div>
        </div>
        <nav aria-label="Secciones">
          {secciones
            .filter((s) => s.visible)
            .map((s) => (
              <NavLink key={s.a} to={s.a} end={s.a === '/'} className="enlace">
                {s.texto}
              </NavLink>
            ))}
        </nav>
        <div className="usuario">
          <div>
            <strong>{perfil?.nombre_completo ?? perfil?.nombre_usuario}</strong>
            <small>{perfil ? NOMBRE_ROL[perfil.rol] : ''}</small>
          </div>
          <button className="boton-texto" onClick={() => void api.auth.cerrarSesion()}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  );
}
