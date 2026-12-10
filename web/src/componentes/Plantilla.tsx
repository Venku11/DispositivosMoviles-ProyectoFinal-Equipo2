// Estructura del panel: barra lateral con las secciones y contenido a la derecha.
import { NOMBRE_ROL, puede } from '@guia/compartido';
import { NavLink, Outlet } from 'react-router-dom';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';
import { Icono, Insignia, Teselado, type NombreIcono, type TonoInsignia } from './ui';

// Presentación: el rol de la cuenta se distingue por color (guinda = administrador).
const TONO_ROL: Record<string, TonoInsignia> = { admin: 'guinda', guia: 'indigo', visitante: 'neutro' };

export function Plantilla() {
  const { perfil } = useSesion();

  const secciones: { a: string; texto: string; icono: NombreIcono; visible: boolean }[] = [
    { a: '/', texto: 'Inicio', icono: 'inicio', visible: true },
    { a: '/lugares', texto: 'Lugares', icono: 'lugar', visible: puede.editarContenido(perfil) },
    { a: '/eventos', texto: 'Eventos', icono: 'evento', visible: puede.editarContenido(perfil) },
    { a: '/codigos-qr', texto: 'Códigos QR', icono: 'qr', visible: puede.editarContenido(perfil) },
    { a: '/estadisticas', texto: 'Estadísticas', icono: 'estadisticas', visible: puede.verEstadisticas(perfil) },
    { a: '/usuarios', texto: 'Usuarios', icono: 'usuarios', visible: puede.gestionarUsuarios(perfil) },
  ];

  return (
    <div className="plantilla">
      <aside className="lateral">
        <div className="marca">
          <span className="marca-icono" aria-hidden="true">
            <Teselado tam={32} />
          </span>
          <div>
            <strong>
              Guía <span className="marca-institucion">UPIIT</span>
            </strong>
            <small>Panel de administración</small>
          </div>
        </div>
        <nav aria-label="Secciones">
          {secciones
            .filter((s) => s.visible)
            .map((s) => (
              <NavLink key={s.a} to={s.a} end={s.a === '/'} className="enlace">
                <Icono nombre={s.icono} />
                {s.texto}
              </NavLink>
            ))}
        </nav>
        <div className="usuario">
          <div>
            <strong>{perfil?.nombre_completo ?? perfil?.nombre_usuario}</strong>
            {perfil && (
              <Insignia tono={TONO_ROL[perfil.rol] ?? 'neutro'}>{NOMBRE_ROL[perfil.rol]}</Insignia>
            )}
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
