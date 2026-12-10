// Formulario de lugar del panel: crear y editar (Sprint 2).
// Al editar, debajo del formulario aparece el bloque de fotos y modelo 3D (LugarMedios).
import { puede, type Categoria, type LugarDetalle } from '@guia/compartido';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CodigoQR } from '../componentes/CodigoQR';
import { Aviso, EncabezadoPagina, Esqueleto, Insignia } from '../componentes/ui';
import { AccionesVistaPreviaLugar } from '../componentes/VistaPreviaLugar';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';
import { LugarMedios } from './LugarMedios';

function aNumero(valor: string): number {
  return valor.trim() === '' ? Number.NaN : Number(valor);
}

export function LugarFormulario() {
  const { id } = useParams();
  const navegar = useNavigate();
  const ubicacionActual = useLocation();
  const { perfil } = useSesion();
  const editando = Boolean(id);
  const esAdmin = puede.publicar(perfil);
  const recienCreado =
    (ubicacionActual.state as { recienCreado?: boolean } | null)?.recienCreado === true;

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [edificio, setEdificio] = useState('');
  const [piso, setPiso] = useState('');
  const [latitud, setLatitud] = useState('');
  const [longitud, setLongitud] = useState('');
  const [escala, setEscala] = useState('1');
  const [orden, setOrden] = useState('0');
  const [lugar, setLugar] = useState<LugarDetalle | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avanzado = useRef<HTMLDetailsElement>(null);

  // Solo vista: si el error es de un campo de "Avanzado", se despliega para que se vea el campo.
  useEffect(() => {
    if (error && /escala|orden/i.test(error) && avanzado.current) avanzado.current.open = true;
  }, [error]);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      if (id) {
        setCargando(true);
        setLugar(null);
        setError(null);
      }
      try {
        const lista = await api.categorias.listar();
        if (activo) setCategorias(lista);
        if (id) {
          const datos = await api.lugares.obtener(id);
          if (!datos) throw new Error('No se encontró el lugar o no tienes permiso para verlo.');
          if (!activo) return;
          setLugar(datos);
          setNombre(datos.nombre);
          setDescripcion(datos.descripcion ?? '');
          setCategoriaId(datos.categoria_id === null ? '' : String(datos.categoria_id));
          setEdificio(datos.edificio ?? '');
          setPiso(datos.piso ?? '');
          setLatitud(String(datos.latitud));
          setLongitud(String(datos.longitud));
          setEscala(String(datos.modelo_escala));
          setOrden(String(datos.orden));
        }
      } catch (e) {
        if (activo) setError((e as Error).message);
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargar();
    return () => {
      activo = false;
    };
  }, [id]);

  // Vuelve a leer solo el lugar (fotos y modelo), sin tocar lo que se esté escribiendo en el formulario.
  async function recargarLugar() {
    if (!id) return;
    const datos = await api.lugares.obtener(id);
    if (datos) setLugar(datos);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const lat = aNumero(latitud);
    const lon = aNumero(longitud);
    const escalaModelo = aNumero(escala);
    const ordenNumero = aNumero(orden);

    // Mismas reglas que la base de datos, con mensajes en español.
    if (nombreLimpio.length < 2 || nombreLimpio.length > 120) {
      setError('El nombre debe tener entre 2 y 120 caracteres.');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError('La latitud debe ser un número entre -90 y 90.');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setError('La longitud debe ser un número entre -180 y 180.');
      return;
    }
    if (!Number.isFinite(escalaModelo) || escalaModelo <= 0) {
      setError('La escala del modelo debe ser un número mayor que 0.');
      return;
    }
    if (!Number.isInteger(ordenNumero)) {
      setError('El orden debe ser un número entero.');
      return;
    }

    setGuardando(true);
    try {
      const datos = {
        nombre: nombreLimpio,
        descripcion: descripcion.trim(),
        categoria_id: categoriaId === '' ? null : Number(categoriaId),
        latitud: lat,
        longitud: lon,
        edificio: edificio.trim() || null,
        piso: piso.trim() || null,
        modelo_escala: escalaModelo,
        orden: ordenNumero,
      };
      if (id) {
        await api.lugares.actualizar(id, datos);
        navegar('/lugares', { replace: true });
      } else {
        const creado = await api.lugares.crear({ ...datos, publicado: false });
        // Se abre la edición del lugar nuevo para poder agregarle fotos y el modelo 3D.
        navegar(`/lugares/${creado.id}`, { replace: true, state: { recienCreado: true } });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return (
      <>
        <EncabezadoPagina titulo={editando ? 'Editar lugar' : 'Nuevo lugar'} />
        <div className="lugar-carga" role="status" aria-busy="true">
          <span className="solo-lector">Cargando lugar…</span>
          <Esqueleto alto={44} />
          <Esqueleto alto={120} />
          <Esqueleto alto={44} />
        </div>
      </>
    );
  }

  // Si se quiso editar un lugar que no se pudo cargar, no se muestra el formulario vacío.
  if (editando && !lugar) {
    return (
      <>
        <EncabezadoPagina titulo="Editar lugar" />
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="acciones-evento">
          <Link className="boton-secundario" to="/lugares">
            Volver a lugares
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <EncabezadoPagina
        titulo={editando ? 'Editar lugar' : 'Nuevo lugar'}
        insignia={
          lugar && (
            <Insignia tono={lugar.publicado ? 'exito' : 'aviso'}>
              {lugar.publicado ? 'Publicado' : 'Borrador'}
            </Insignia>
          )
        }
        subtitulo={
          lugar && (
            <>
              Código QR: <code>{lugar.codigo_qr}</code>
            </>
          )
        }
        acciones={lugar && <AccionesVistaPreviaLugar id={lugar.id} variante="principal" />}
      />

      {!esAdmin && (
        <Aviso tipo="info">
          Como guía, los lugares que crees o edites quedan como borrador hasta que un administrador
          los revise y los publique.
        </Aviso>
      )}
      {recienCreado && (
        <Aviso tipo="exito">
          Lugar creado como borrador. Ahora puedes agregarle fotos y el modelo 3D más abajo.
        </Aviso>
      )}

      <form
        className="formulario lugar-formulario"
        onSubmit={(e) => void guardar(e)}
        noValidate
      >
        <div className="lugar-columnas">
          <section className="lugar-grupo" aria-labelledby="lugar-datos">
            <h2 id="lugar-datos">Datos</h2>
            <label>
              Nombre (2 a 120 caracteres)
              <input value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <label>
              Descripción
              <textarea
                rows={5}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </label>
            <label>
              Categoría (opcional)
              <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                <option value="">Sin categoría</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>
            <div className="lugar-fila-2">
              <label>
                Edificio (opcional)
                <input value={edificio} onChange={(e) => setEdificio(e.target.value)} />
              </label>
              <label>
                Piso (opcional)
                <input value={piso} onChange={(e) => setPiso(e.target.value)} />
              </label>
            </div>
          </section>

          <section className="lugar-grupo" aria-labelledby="lugar-ubicacion">
            <h2 id="lugar-ubicacion">Ubicación</h2>
            <div className="lugar-fila-2">
              <label>
                Latitud (entre -90 y 90)
                <input
                  type="number"
                  step="any"
                  aria-describedby="lugar-ayuda-coordenadas"
                  value={latitud}
                  onChange={(e) => setLatitud(e.target.value)}
                />
              </label>
              <label>
                Longitud (entre -180 y 180)
                <input
                  type="number"
                  step="any"
                  aria-describedby="lugar-ayuda-coordenadas"
                  value={longitud}
                  onChange={(e) => setLongitud(e.target.value)}
                />
              </label>
            </div>
            <p className="ayuda" id="lugar-ayuda-coordenadas">
              Para obtener las coordenadas, en Google Maps haz clic derecho sobre el punto y copia
              los dos números (el primero es la latitud y el segundo la longitud).
            </p>
            <details className="lugar-avanzado" ref={avanzado}>
              <summary>Avanzado</summary>
              <div className="lugar-avanzado-campos">
                <div className="lugar-campo">
                  <label>
                    Escala del modelo 3D (mayor que 0)
                    <input
                      type="number"
                      step="any"
                      aria-describedby="lugar-ayuda-escala"
                      value={escala}
                      onChange={(e) => setEscala(e.target.value)}
                    />
                  </label>
                  <p className="ayuda" id="lugar-ayuda-escala">
                    1 conserva el tamaño del modelo; 2 lo duplica.
                  </p>
                </div>
                <div className="lugar-campo">
                  <label>
                    Orden en el catálogo
                    <input
                      type="number"
                      step="1"
                      aria-describedby="lugar-ayuda-orden"
                      value={orden}
                      onChange={(e) => setOrden(e.target.value)}
                    />
                  </label>
                  <p className="ayuda" id="lugar-ayuda-orden">
                    Los números menores aparecen primero.
                  </p>
                </div>
              </div>
            </details>
          </section>
        </div>

        <div className="barra-acciones-fija">
          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="acciones-evento">
            <button className="boton" type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear lugar'}
            </button>
            <Link className="boton-secundario" to="/lugares">
              {editando ? 'Volver a lugares' : 'Cancelar'}
            </Link>
          </div>
        </div>
      </form>

      {lugar && (
        <section className="qr-ficha lugar-qr" aria-label="Código QR del lugar">
          <CodigoQR valor={lugar.codigo_qr} tamano={120} titulo={`Código QR de ${lugar.nombre}`} />
          <div>
            <h2>Código QR</h2>
            <p className="suave">
              Contiene el texto <code>{lugar.codigo_qr}</code>. Al escanearlo con la app se abre este
              lugar y se cuenta una visita con origen QR.
            </p>
            <Link className="boton-secundario" to={`/codigos-qr?lugar=${lugar.id}`}>
              Imprimir o descargar
            </Link>
          </div>
        </section>
      )}

      {lugar && <LugarMedios lugar={lugar} alCambiar={recargarLugar} />}
    </>
  );
}
