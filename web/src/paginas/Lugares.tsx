// Lista de lugares del panel: búsqueda, filtros por estado y categoría, y acciones rápidas.
import { puede, type Categoria, type Lugar } from '@guia/compartido';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImagenConRespaldo } from '../componentes/ImagenConRespaldo';
import { Aviso, EncabezadoPagina, EstadoVacio, EsqueletoFilas, Icono, Insignia, Teselado } from '../componentes/ui';
import { AccionesVistaPreviaLugar } from '../componentes/VistaPreviaLugar';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

type Estado = 'todos' | 'publicados' | 'borradores';

// Insignia de estado. Hace un pequeño "pop" solo cuando un lugar pasa de borrador a publicado
// (no al cargar la lista). Es presentación: no interviene en la publicación.
function InsigniaEstado({ publicado }: { publicado: boolean }) {
  const [previo, setPrevio] = useState(publicado);
  const [pop, setPop] = useState(false);
  if (publicado !== previo) {
    setPrevio(publicado);
    setPop(publicado);
  }
  return (
    <span className={`lg-estado${pop ? ' lg-pop' : ''}`} onAnimationEnd={() => setPop(false)}>
      <Insignia tono={publicado ? 'exito' : 'aviso'}>{publicado ? 'Publicado' : 'Borrador'}</Insignia>
    </span>
  );
}

export function Lugares() {
  const navigate = useNavigate();
  const { perfil } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<Estado>('todos');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriasFallidas, setCategoriasFallidas] = useState(false);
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

  // Las categorías se cargan una sola vez (y de nuevo si la persona pulsa "Reintentar").
  const cargarCategorias = useCallback(() => {
    api.categorias
      .listar()
      .then((lista) => {
        setCategorias(lista);
        setCategoriasFallidas(false);
      })
      .catch(() => setCategoriasFallidas(true));
  }, []);
  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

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

  const categoriaPorId = new Map(categorias.map((c) => [c.id, c] as const));
  const hayFiltros = busqueda.trim() !== '' || estado !== 'todos' || categoriaId !== null;

  return (
    <>
      <EncabezadoPagina
        titulo="Lugares"
        subtitulo={
          lugares ? `${lugares.length} ${lugares.length === 1 ? 'lugar' : 'lugares'}` : undefined
        }
        acciones={
          puede.editarContenido(perfil) && (
            <button className="boton" onClick={() => navigate('/lugares/nuevo')}>
              Nuevo lugar
            </button>
          )
        }
      />

      <div className="formulario lugares-filtros lg-filtros" role="search">
        <label className="lugares-campo lugares-campo-ancho">
          <span>Buscar</span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Nombre del lugar"
          />
        </label>
        <label className="lugares-campo">
          <span>Estado</span>
          <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
            <option value="todos">Todos</option>
            <option value="publicados">Publicados</option>
            <option value="borradores">Borradores</option>
          </select>
        </label>
        <label className="lugares-campo">
          <span>Categoría</span>
          <select
            value={categoriaId ?? ''}
            onChange={(e) => setCategoriaId(e.target.value === '' ? null : Number(e.target.value))}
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

      {categoriasFallidas && (
        <Aviso tipo="aviso" accion={{ texto: 'Reintentar', alPulsar: cargarCategorias }}>
          No se pudieron cargar las categorías. El filtro y la columna Categoría pueden verse incompletos.
        </Aviso>
      )}

      {error && (
        <Aviso
          tipo="error"
          accion={{
            texto: lugares ? 'Recargar lista' : 'Reintentar',
            alPulsar: () => void cargar(),
          }}
        >
          {error}
        </Aviso>
      )}

      {!lugares && !error && <EsqueletoFilas filas={6} />}

      {lugares &&
        (lugares.length === 0 ? (
          hayFiltros ? (
            <EstadoVacio
              titulo="Sin resultados"
              texto="Ningún lugar coincide con los filtros. Prueba con otra búsqueda, estado o categoría."
            />
          ) : (
            <EstadoVacio
              titulo="Todavía no hay lugares"
              texto="Crea el primero para que aparezca en el catálogo de la app."
              accion={
                puede.editarContenido(perfil) ? (
                  <button className="boton" onClick={() => navigate('/lugares/nuevo')}>
                    Crear el primer lugar
                  </button>
                ) : undefined
              }
            />
          )
        ) : (
          <div className="lugares-tabla-contenedor lg-tabla-contenedor">
            <table className="lugares-tabla">
              <thead>
                <tr>
                  <th scope="col">Lugar</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">Ubicación</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lugares.map((lugar) => {
                  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');
                  const enProceso = ocupado === lugar.id;
                  const categoria = categoriaPorId.get(lugar.categoria_id ?? -1);
                  return (
                    <tr key={lugar.id}>
                      <td>
                        <div className="lugar-celda">
                          {lugar.foto_portada_url ? (
                            <ImagenConRespaldo
                              className="lugar-miniatura"
                              src={lugar.foto_portada_url}
                              alt=""
                            />
                          ) : (
                            <span className="lugar-miniatura" aria-hidden="true" />
                          )}
                          {puede.editarContenido(perfil) ? (
                            <Link className="lg-nombre" to={`/lugares/${lugar.id}`}>
                              {lugar.nombre}
                            </Link>
                          ) : (
                            <strong>{lugar.nombre}</strong>
                          )}
                        </div>
                      </td>
                      <td>
                        {categoria ? (
                          <span className="lg-categoria">
                            <Teselado color={categoria.color} />
                            {categoria.nombre}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{ubicacion || '—'}</td>
                      <td>
                        <InsigniaEstado publicado={lugar.publicado} />
                      </td>
                      <td>
                        <div className="lg-acciones">
                          {puede.editarContenido(perfil) && (
                            <button
                              className="boton-secundario boton-compacto"
                              disabled={enProceso}
                              aria-label={`Editar ${lugar.nombre}`}
                              onClick={() => navigate(`/lugares/${lugar.id}`)}
                            >
                              <Icono nombre="editar" tam={16} />
                              Editar
                            </button>
                          )}
                          <AccionesVistaPreviaLugar id={lugar.id} />
                          {puede.publicar(perfil) && (
                            <button
                              className="boton-texto"
                              disabled={enProceso}
                              aria-label={`${lugar.publicado ? 'Ocultar' : 'Publicar'} ${lugar.nombre}`}
                              onClick={() => void alternarPublicacion(lugar)}
                            >
                              {lugar.publicado ? 'Ocultar' : 'Publicar'}
                            </button>
                          )}
                          {puede.borrar(perfil) && (
                            <button
                              className="boton-texto lg-borrar"
                              disabled={enProceso}
                              aria-label={`Borrar ${lugar.nombre}`}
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
        ))}
    </>
  );
}
