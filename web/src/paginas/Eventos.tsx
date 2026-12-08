import { puede, type EventoConLugar } from '@guia/compartido';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

function fecha(valor: string) {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(valor));
}

export function Eventos() {
  const { perfil } = useSesion();
  const [eventos, setEventos] = useState<EventoConLugar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avisos, setAvisos] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<string | null>(null);
  const esAdmin = puede.publicar(perfil);

  const cargar = useCallback(async () => {
    try {
      setError(null);
      setEventos(await api.eventos.proximos({ incluirPasados: true }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    const detener = api.eventos.suscribirse(() => void cargar());
    return detener;
  }, [cargar]);

  async function cambiarPublicacion(evento: EventoConLugar) {
    setOcupado(evento.id);
    setError(null);
    try {
      await api.eventos.publicar(evento.id, !evento.publicado);
      await cargar();
    } catch (e) { setError((e as Error).message); }
    finally { setOcupado(null); }
  }

  async function borrar(evento: EventoConLugar) {
    if (!window.confirm(`¿Seguro que quieres borrar “${evento.titulo}”? Esta acción no se puede deshacer.`)) return;
    setOcupado(evento.id);
    setError(null);
    try {
      await api.eventos.eliminar(evento.id);
      setEventos((actuales) => actuales.filter((e) => e.id !== evento.id));
    } catch (e) { setError((e as Error).message); }
    finally { setOcupado(null); }
  }

  async function notificar(evento: EventoConLugar) {
    setOcupado(evento.id);
    setError(null);
    setAvisos((a) => ({ ...a, [evento.id]: '' }));
    try {
      const resultado = await api.eventos.notificar(evento.id);
      const mensaje = `Notificación procesada: ${resultado.enviados} enviados, ${resultado.fallidos} fallidos y ${resultado.tokens_eliminados} tokens eliminados.${resultado.enviados === 0 ? ' Si pruebas con Expo Go en Android, es normal que no lleguen notificaciones push.' : ''}`;
      setAvisos((a) => ({ ...a, [evento.id]: mensaje }));
      await cargar();
    } catch (e) { setError((e as Error).message); }
    finally { setOcupado(null); }
  }

  return <>
    <header className="encabezado">
      <h1>Eventos</h1>
      <p className="suave">Administra los eventos del campus.</p>
      <Link className="boton" to="/eventos/nuevo">Crear evento</Link>
    </header>
    {error && <p className="error" role="alert">{error}</p>}
    {cargando ? <p className="suave">Cargando eventos…</p> : eventos.length === 0 ? <section className="tarjeta"><p>No hay eventos todavía.</p></section> :
      <div className="lista-eventos">{eventos.map((evento) => <article className="tarjeta evento" key={evento.id}>
        {evento.imagen_url && <img className="evento-imagen" src={evento.imagen_url} alt="" />}
        <div className="evento-contenido">
          <div className="evento-titulo"><h2>{evento.titulo}</h2>{!evento.publicado && <span className="insignia">Borrador</span>}</div>
          <p>{evento.descripcion || 'Sin descripción.'}</p>
          <p className="suave">{fecha(evento.inicio)}{evento.fin ? ` – ${fecha(evento.fin)}` : ''}{evento.lugar ? ` · ${evento.lugar.nombre}` : ''}</p>
          {evento.notificado_en && <p className="suave">Última notificación: {fecha(evento.notificado_en)}</p>}
          {avisos[evento.id] && <p className="exito" role="status">{avisos[evento.id]}</p>}
          <div className="acciones-evento">
            <Link className="boton-secundario" to={`/eventos/${evento.id}`}>Editar</Link>
            {esAdmin && <>
              <button className="boton-secundario" disabled={ocupado === evento.id} onClick={() => void cambiarPublicacion(evento)}>{evento.publicado ? 'Ocultar' : 'Publicar'}</button>
              <button className="boton-secundario" disabled={!evento.publicado || ocupado === evento.id} onClick={() => void notificar(evento)}>Notificar</button>
              <button className="boton-peligro" disabled={ocupado === evento.id} onClick={() => void borrar(evento)}>Borrar</button>
            </>}
          </div>
        </div>
      </article>)}</div>}
  </>;
}
