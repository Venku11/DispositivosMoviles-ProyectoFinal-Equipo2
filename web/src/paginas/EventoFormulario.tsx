import { puede, type EventoConLugar, type Lugar } from '@guia/compartido';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

function aFechaLocal(valor: string | null | undefined) {
  if (!valor) return '';
  const fecha = new Date(valor);
  const ajuste = fecha.getTimezoneOffset() * 60000;
  return new Date(fecha.getTime() - ajuste).toISOString().slice(0, 16);
}

export function EventoFormulario() {
  const { id } = useParams();
  const navegar = useNavigate();
  const { perfil } = useSesion();
  const editando = Boolean(id);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [lugarId, setLugarId] = useState('');
  const [inicio, setInicio] = useState('');
  const [fin, setFin] = useState('');
  const [imagenActual, setImagenActual] = useState<string | null>(null);
  const [quitarImagen, setQuitarImagen] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const esAdmin = puede.publicar(perfil);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const lista = await api.lugares.listar();
        if (activo) setLugares(lista);
        if (id) {
          const evento: EventoConLugar | null = await api.eventos.obtener(id);
          if (!evento) throw new Error('No se encontró el evento o no tienes permiso para verlo.');
          if (!activo) return;
          setTitulo(evento.titulo);
          setDescripcion(evento.descripcion);
          setLugarId(evento.lugar_id ?? '');
          setInicio(aFechaLocal(evento.inicio));
          setFin(aFechaLocal(evento.fin));
          setImagenActual(evento.imagen_url);
        }
      } catch (e) { if (activo) setError((e as Error).message); }
      finally { if (activo) setCargando(false); }
    }
    void cargar();
    return () => { activo = false; };
  }, [id]);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const nombre = titulo.trim();
    if (nombre.length < 2 || nombre.length > 120) { setError('El título debe tener entre 2 y 120 caracteres.'); return; }
    if (!inicio || Number.isNaN(new Date(inicio).getTime())) { setError('Indica una fecha de inicio válida.'); return; }
    if (fin && (Number.isNaN(new Date(fin).getTime()) || new Date(fin) < new Date(inicio))) { setError('La fecha de fin no puede ser anterior al inicio.'); return; }
    setGuardando(true);
    try {
      const cambios = { titulo: nombre, descripcion: descripcion.trim(), lugar_id: lugarId || null, inicio: new Date(inicio).toISOString(), fin: fin ? new Date(fin).toISOString() : null };
      let eventoId = id;
      let imagenAnterior = imagenActual;
      if (id) {
        await api.eventos.actualizar(id, cambios);
        if (quitarImagen) {
          await api.eventos.actualizar(id, { imagen_url: null });
          if (imagenAnterior) await api.archivos.eliminarPorUrl(imagenAnterior);
          imagenAnterior = null;
        }
      } else {
        const creado = await api.eventos.crear({ ...cambios, publicado: false });
        eventoId = creado.id;
      }
      if (archivo && eventoId) {
        const url = await api.archivos.subirFotoEvento(eventoId, archivo, archivo.name, archivo.type || 'image/jpeg');
        await api.eventos.actualizar(eventoId, { imagen_url: url });
        if (imagenAnterior) await api.archivos.eliminarPorUrl(imagenAnterior);
      }
      navegar('/eventos', { replace: true });
    } catch (e) { setError((e as Error).message); }
    finally { setGuardando(false); }
  }

  if (cargando) return <p className="suave">Cargando evento…</p>;
  return <>
    <header><h1>{editando ? 'Editar evento' : 'Crear evento'}</h1><p className="suave">{!esAdmin && 'Los eventos que crees o edites quedarán como borrador para revisión de un administrador.'}</p></header>
    {error && <p className="error" role="alert">{error}</p>}
    <form className="formulario formulario-evento" onSubmit={(e) => void guardar(e)}>
      <label>Título (2 a 120 caracteres)<input required minLength={2} maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
      <label>Descripción<textarea rows={5} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></label>
      <label>Lugar (opcional)<select value={lugarId} onChange={(e) => setLugarId(e.target.value)}><option value="">Sin lugar asociado</option>{lugares.map((lugar) => <option key={lugar.id} value={lugar.id}>{lugar.nombre}</option>)}</select></label>
      <label>Inicio<input required type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} /></label>
      <label>Fin (opcional)<input type="datetime-local" min={inicio || undefined} value={fin} onChange={(e) => setFin(e.target.value)} /></label>
      {imagenActual && !quitarImagen && <div><img className="evento-imagen-preview" src={imagenActual} alt="Imagen actual del evento" /><label className="check-imagen"><input type="checkbox" checked={quitarImagen} onChange={(e) => setQuitarImagen(e.target.checked)} /> Quitar imagen actual</label></div>}
      <label>Imagen del evento<input type="file" accept="image/*" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} /></label>
      {!esAdmin && <p className="suave">Como guía, no puedes publicar eventos. Un administrador podrá revisar y publicar este borrador.</p>}
      <div className="acciones-evento"><button className="boton" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar evento'}</button><Link className="boton-secundario" to="/eventos">Cancelar</Link></div>
    </form>
  </>;
}
