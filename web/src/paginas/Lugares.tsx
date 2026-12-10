// Lista de lugares del panel: búsqueda, filtros por estado y categoría, y acciones rápidas.
import { puede, type Categoria, type Lugar } from '@guia/compartido';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cargando } from '../componentes/Guardias';
import { AccionesVistaPreviaLugar } from '../componentes/VistaPreviaLugar';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

type Estado = 'todos' | 'publicados' | 'borradores';

export function Lugares() {
  const navigate = useNavigate();
  const { perfil } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<Estado>('todos');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null); // id del lugar en proceso

  // Cada carga recibe un número; si llega una respuesta vieja (por teclear rápido), se ignora.
  const numeroPeticion = useRef(0);

  const cargar = useCallback(async () => {
    const miPeticion = ++numeroPeticion.current;
    try {
      const datos = await api.lugares.listar({
        estado,
        categoriaId: categoriaId ?? undefined,
        busqueda: busqueda.trim() || undefined,
      });
      if (miPeticion !== numeroPeticion.current) return;
      setLugares(datos);
      setError(null);
    } catch (e) {
      if (miPeticion !== numeroPeticion.current) return;
      setError(e instanceof Error ? e.message : 'No se pudo cargar la lista de lugares.');
    }
  }, [estado, categoriaId, busqueda]);

  // Las categorías se cargan una sola vez.
  useEffect(() => {
    api.categorias.listar().then(setCategorias).catch(() => {});
  }, []);

  // Recarga al cambiar un filtro (con una pequeña espera al teclear en el buscador).
  useEffect(() => {
    const temporizador = setTimeout(() => {
      void cargar();
    }, busqueda ? 300 : 0);
    return () => clearTimeout(temporizador);
  }, [cargar, busqueda]);

  // Tiempo real: si alguien crea, edita o publica un lugar, la lista se actualiza sola.
  const recargar = useRef(cargar);
  useEffect(() => {
    recargar.current = cargar;
  }, [cargar]);
  useEffect(
    () =>
      api.lugares.suscribirse(() => {
        void recargar.current();
      }),
    [],
  );

  async function alternarPublicacion(lugar: Lugar) {
    setOcupado(lugar.id);
    setError(null);
    try {
      await api.lugares.publicar(lugar.id, !lugar.publicado);
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el estado del lugar.');
    } finally {
      setOcupado(null);
    }
  }

  async function borrar(lugar: Lugar) {
    const confirmado = window.confirm(
      `¿Borrar "${lugar.nombre}"?\n\nTambién se borrarán sus fotos, favoritos y visitas. Esta acción no se puede deshacer.`,
    );
    if (!confirmado) return;
    setOcupado(lugar.id);
    setError(null);
    try {
      await api.lugares.eliminar(lugar.id);
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo borrar el lugar.');
    } finally {
      setOcupado(null);
    }
  }

  const nombreCategoria = new Map(categorias.map((c) => [c.id, c.nombre] as const));
  const hayFiltros = busqueda.trim() !== '' || estado !== 'todos' || categoriaId !== null;

  return (
    <>
      <header className="encabezado">
        <div className="lugares-barra">
          <div>
            <h1>Lugares</h1>
            <p className="suave">
              {lugares
                ? `${lugares.length} ${lugares.length === 1 ? 'lugar' : 'lugares'}`
                : 'Cargando…'}
            </p>
          </div>
          {puede.editarContenido(perfil) && (
            <button className="boton" onClick={() => navigate('/lugares/nuevo')}>
              Nuevo lugar
            </button>
          )}
        </div>
      </header>

      <section className="tarjeta">
        <div className="formulario lugares-filtros" role="search">
          <label className="lugares-campo lugares-campo-ancho">
            <span className="suave">Buscar</span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre del lugar"
            />
          </label>
          <label className="lugares-campo">
            <span className="suave">Estado</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
              <option value="todos">Todos</option>
              <option value="publicados">Publicados</option>
              <option value="borradores">Borradores</option>
            </select>
          </label>
          <label className="lugares-campo">
            <span className="suave">Categoría</span>
            <select
              value={categoriaId ?? ''}
              onChange={(e) =>
                setCategoriaId(e.target.value === '' ? null : Number(e.target.value))
              }
            >
              <option value="">Todas</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {!lugares && !error && <Cargando />}

      {lugares && (
        <section className="tarjeta">
          {lugares.length === 0 ? (
            <p className="suave">
              {hayFiltros
                ? 'No hay lugares que coincidan con los filtros.'
                : 'Todavía no hay lugares. Crea el primero con "Nuevo lugar".'}
            </p>
          ) : (
            <div className="lugares-tabla-contenedor">
              <table className="lugares-tabla">
                <thead>
                  <tr>
                    <th>Lugar</th>
                    <th>Categoría</th>
                    <th>Ubicación</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {lugares.map((lugar) => {
                    const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');
                    const enProceso = ocupado === lugar.id;
                    return (
                      <tr key={lugar.id}>
                        <td>
                          <div className="lugar-celda">
                            {lugar.foto_portada_url ? (
                              <img
                                className="lugar-miniatura"
                                src={lugar.foto_portada_url}
                                alt=""
                              />
                            ) : (
                              <span className="lugar-miniatura" aria-hidden="true" />
                            )}
                            <strong>{lugar.nombre}</strong>
                          </div>
                        </td>
                        <td>{nombreCategoria.get(lugar.categoria_id ?? -1) ?? '—'}</td>
                        <td>{ubicacion || '—'}</td>
                        <td>
                          {lugar.publicado ? (
                            <span className="insignia insignia-publicado">Publicado</span>
                          ) : (
                            <span className="insignia insignia-borrador">Borrador</span>
                          )}
                        </td>
                        <td>
                          <div className="lugares-acciones">
                            <AccionesVistaPreviaLugar id={lugar.id} />
                            {puede.editarContenido(perfil) && (
                              <button
                                className="boton-texto"
                                disabled={enProceso}
                                onClick={() => navigate(`/lugares/${lugar.id}`)}
                              >
                                Editar
                              </button>
                            )}
                            {puede.publicar(perfil) && (
                              <button
                                className="boton-texto"
                                disabled={enProceso}
                                onClick={() => void alternarPublicacion(lugar)}
                              >
                                {lugar.publicado ? 'Ocultar' : 'Publicar'}
                              </button>
                            )}
                            {puede.borrar(perfil) && (
                              <button
                                className="boton-texto lugares-borrar"
                                disabled={enProceso}
                                onClick={() => void borrar(lugar)}
                              >
                                Borrar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
