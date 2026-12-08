import { puede, type Rol, type UsuarioAdmin } from '@guia/compartido';
import { useCallback, useEffect, useState } from 'react';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

function fecha(valor: string | null) {
  return valor ? new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(valor)) : 'Sin accesos registrados';
}

export function Usuarios() {
  const { perfil, sesion } = useSesion();
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const cargar = useCallback(async () => {
    try { setError(null); setUsuarios(await api.usuarios.listar()); }
    catch (e) { setError((e as Error).message); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  async function cambiarRol(usuario: UsuarioAdmin, rol: Rol) {
    setOcupado(usuario.id); setError(null); setMensaje(null);
    try {
      await api.usuarios.cambiarRol(usuario.id, rol);
      setUsuarios((lista) => lista.map((u) => u.id === usuario.id ? { ...u, rol } : u));
      setMensaje(`El rol de ${usuario.correo} se cambió a ${rol === 'admin' ? 'Administrador' : rol === 'guia' ? 'Guía' : 'Visitante'}.`);
    } catch (e) { setError((e as Error).message); }
    finally { setOcupado(null); }
  }

  if (!puede.gestionarUsuarios(perfil)) return <section className="tarjeta"><h1>Acceso restringido</h1><p>Solo un administrador puede gestionar usuarios.</p></section>;
  return <>
    <header><h1>Usuarios</h1><p className="suave">Consulta las cuentas y administra sus roles.</p></header>
    {error && <p className="error" role="alert">{error}</p>}{mensaje && <p className="exito" role="status">{mensaje}</p>}
    {cargando ? <p className="suave">Cargando usuarios…</p> : <div className="tabla-contenedor"><table className="tabla-usuarios"><thead><tr><th>Correo</th><th>Nombre</th><th>Rol</th><th>Último acceso</th></tr></thead><tbody>
      {usuarios.map((usuario) => <tr key={usuario.id}>
        <td data-label="Correo">{usuario.correo}</td><td data-label="Nombre">{usuario.nombre_completo ?? usuario.nombre_usuario}</td>
        <td data-label="Rol"><select aria-label={`Rol de ${usuario.correo}`} value={usuario.rol} disabled={usuario.id === sesion?.user.id || ocupado === usuario.id} onChange={(e) => void cambiarRol(usuario, e.target.value as Rol)}><option value="visitante">Visitante</option><option value="guia">Guía</option><option value="admin">Administrador</option></select>{usuario.id === sesion?.user.id && <small className="suave"> Tu cuenta</small>}</td>
        <td data-label="Último acceso">{fecha(usuario.ultimo_acceso)}</td>
      </tr>)}
      {usuarios.length === 0 && <tr><td colSpan={4}>No hay usuarios para mostrar.</td></tr>}
    </tbody></table></div>}
  </>;
}
