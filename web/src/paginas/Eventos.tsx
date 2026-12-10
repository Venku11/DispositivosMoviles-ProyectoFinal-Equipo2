import { puede, type EventoConLugar } from '@guia/compartido';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImagenConRespaldo } from '../componentes/ImagenConRespaldo';
import { Aviso, EncabezadoPagina, EstadoVacio, EsqueletoFilas, Icono, Insignia } from '../componentes/ui';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

function fecha(valor: string) {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(valor));
}

// Mes abreviado y día para el bloque de fecha (solo presentación).
function partesFecha(valor: string) {
  const d = new Date(valor);
  const mes = new Intl.DateTimeFormat('es-MX', { month: 'short' }).format(d).replace('.', '');
  return { mes: mes.charAt(0).toUpperCase() + mes.slice(1), dia: d.getDate() };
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
    <EncabezadoPagina
      titulo="Eventos"
      subtitulo="Administra los eventos del campus."
      acciones={<Link className="boton" to="/eventos/nuevo"><Icono nombre="mas" tam={18} />Nuevo evento</Link>}
    />
    {error && <Aviso tipo="error" accion={{ texto: 'Reintentar', alPulsar: () => void cargar() }}>{error}</Aviso>}
    {cargando ? <EsqueletoFilas filas={4} /> : eventos.length === 0 ? <section className="tarjeta eventos-vacio">
      <EstadoVacio
        titulo="Todavía no hay eventos"
        texto="Crea el primero: quedará como borrador hasta que un administrador lo publique y se vea en la app."
        accion={<Link className="boton" to="/eventos/nuevo">Crear el primer evento</Link>}
      />
    </section> :
      <ul className="lista-eventos" aria-label="Eventos">{eventos.map((evento) => {
        const { mes, dia } = partesFecha(evento.inicio);
        return <li className="evento" key={evento.id}>
          <time className="evento-fecha" dateTime={evento.inicio}><span className="evento-mes">{mes}</span><span className="evento-dia">{dia}</span></time>
          {evento.imagen_url && <ImagenConRespaldo className="evento-imagen" src={evento.imagen_url} alt="" />}
          <div className="evento-contenido">
            <div className="evento-titulo"><h2>{evento.titulo}</h2>{!evento.publicado && <Insignia tono="aviso">Borrador</Insignia>}</div>
            <p className="evento-meta">{fecha(evento.inicio)}{evento.fin ? ` – ${fecha(evento.fin)}` : ''}{evento.lugar ? ` · ${evento.lugar.nombre}` : ''}{evento.notificado_en && <span className="evento-notificado"> · Última notificación: {fecha(evento.notificado_en)}</span>}</p>
            <p className="evento-descripcion">{evento.descripcion || 'Sin descripción.'}</p>
            {avisos[evento.id] && <Aviso tipo="exito">{avisos[evento.id]}</Aviso>}
            <div className="acciones-evento">
              <Link className="boton-secundario boton-compacto" to={`/eventos/${evento.id}`}><Icono nombre="editar" tam={18} />Editar</Link>
              {esAdmin && <>
                <button className="boton-texto" disabled={ocupado === evento.id} onClick={() => void cambiarPublicacion(evento)}><Icono nombre={evento.publicado ? 'ojo-tachado' : 'ojo'} tam={18} />{evento.publicado ? 'Ocultar' : 'Publicar'}</button>
                <button className="boton-texto" disabled={!evento.publicado || ocupado === evento.id} onClick={() => void notificar(evento)}><Icono nombre="campana" tam={18} />Notificar</button>
                <button className="boton-texto evento-borrar" aria-label={`Borrar evento ${evento.titulo}`} disabled={ocupado === evento.id} onClick={() => void borrar(evento)}><Icono nombre="borrar" tam={18} />Borrar</button>
              </>}
            </div>
          </div>
        </li>;
      })}</ul>}
  </>;
}
