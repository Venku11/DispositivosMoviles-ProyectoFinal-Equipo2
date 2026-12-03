// Qué puede hacer cada rol. Sirve para mostrar u ocultar botones en la app y el panel.
// La seguridad real está en la base de datos (RLS); esto es solo para la interfaz.
import type { Perfil, Rol } from './tipos';

export const NOMBRE_ROL: Record<Rol, string> = {
  visitante: 'Visitante',
  guia: 'Guía',
  admin: 'Administrador',
};

type ConRol = Pick<Perfil, 'rol'> | null | undefined;

export const puede = {
  entrarAlPanel: (p: ConRol) => p?.rol === 'guia' || p?.rol === 'admin',
  editarContenido: (p: ConRol) => p?.rol === 'guia' || p?.rol === 'admin',
  publicar: (p: ConRol) => p?.rol === 'admin',
  borrar: (p: ConRol) => p?.rol === 'admin',
  verEstadisticas: (p: ConRol) => p?.rol === 'admin',
  gestionarUsuarios: (p: ConRol) => p?.rol === 'admin',
  gestionarCategorias: (p: ConRol) => p?.rol === 'admin',
};
