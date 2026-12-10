// Códigos QR de los lugares (Sprint 3): generarlos, elegir cuáles imprimir y descargarlos en PNG.
// El contenido de cada QR es lugar.codigo_qr; la app lo lee con su pestaña "Escanear".
// Con ?lugar=<id> (desde el formulario de un lugar) solo queda seleccionado ese lugar.
import type { Lugar } from '@guia/compartido';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CodigoQR, descargarQRComoPNG } from '../componentes/CodigoQR';
import { Cargando } from '../componentes/Guardias';
import { api } from '../lib/supabase';

type Estado = 'todos' | 'publicados' | 'borradores';
type Tamano = 'chico' | 'mediano' | 'grande';

// Lado del QR al imprimir. 4 cm se lee bien a unos 40 cm de distancia; 9 cm, a más de un metro.
const TAMANOS: Record<Tamano, { etiqueta: string; lado: string }> = {
  chico: { etiqueta: 'Chico (4 cm)', lado: '4cm' },
  mediano: { etiqueta: 'Mediano (6 cm)', lado: '6cm' },
  grande: { etiqueta: 'Grande (9 cm)', lado: '9cm' },
};

export function CodigosQR() {
  const [parametros] = useSearchParams();
  const lugarInicial = parametros.get('lugar');

  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<Estado>('todos');
  const [tamano, setTamano] = useState<Tamano>('mediano');
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [descargando, setDescargando] = useState<string | null>(null);

  const primeraCarga = useRef(true);

  const cargar = useCallback(async () => {
    try {
      const datos = await api.lugares.listar();
      setLugares(datos);
      setError(null);
      // La primera vez se seleccionan todos (o solo el que llegó por la URL).
      if (primeraCarga.current) {
        primeraCarga.current = false;
        const elegido =
          lugarInicial && datos.some((l) => l.id === lugarInicial) ? lugarInicial : null;
        setSeleccion(new Set(elegido ? [elegido] : datos.map((l) => l.id)));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los lugares.');
    }
  }, [lugarInicial]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Tiempo real: un lugar nuevo aparece aquí sin recargar la página.
  useEffect(() => api.lugares.suscribirse(() => void cargar()), [cargar]);

  // Si se llegó desde un lugar, se lleva la vista a su tarjeta (una sola vez).
  const yaDesplazado = useRef(false);
  useEffect(() => {
    if (!lugarInicial || !lugares || yaDesplazado.current) return;
    yaDesplazado.current = true;
    document.getElementById(`qr-${lugarInicial}`)?.scrollIntoView({ block: 'center' });
  }, [lugarInicial, lugares]);

  const texto = busqueda.trim().toLowerCase();
  const visibles = (lugares ?? []).filter((l) => {
    if (estado === 'publicados' && !l.publicado) return false;
    if (estado === 'borradores' && l.publicado) return false;
    if (!texto) return true;
    return l.nombre.toLowerCase().includes(texto) || l.codigo_qr.toLowerCase().includes(texto);
  });
  const seleccionadosVisibles = visibles.filter((l) => seleccion.has(l.id));

  function alternar(id: string) {
    setSeleccion((actual) => {
      const nueva = new Set(actual);
      if (nueva.has(id)) nueva.delete(id);
      else nueva.add(id);
      return nueva;
    });
  }

  function seleccionarVisibles(marcar: boolean) {
    setSeleccion((actual) => {
      const nueva = new Set(actual);
      for (const l of visibles) {
        if (marcar) nueva.add(l.id);
        else nueva.delete(l.id);
      }
      return nueva;
    });
  }

  async function descargar(lugar: Lugar) {
    const svg = document.querySelector<SVGSVGElement>(`#qr-${lugar.id} svg.qr-imagen`);
    if (!svg) return;
    setDescargando(lugar.id);
    setAviso(null);
    try {
      await descargarQRComoPNG(svg, lugar.nombre, lugar.codigo_qr);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo descargar la imagen.');
    } finally {
      setDescargando(null);
    }
  }

  return (
    <>
      <header className="encabezado no-imprimir">
        <h1>Códigos QR</h1>
        <p className="suave">
          Imprime el código de cada lugar y pégalo en la entrada. Al escanearlo con la app se abre
          el lugar y se cuenta una visita con origen QR.
        </p>
      </header>

      <section className="tarjeta no-imprimir">
        <div className="formulario lugares-filtros" role="search">
          <label className="lugares-campo lugares-campo-ancho">
            <span className="suave">Buscar</span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre o código"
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
            <span className="suave">Tamaño al imprimir</span>
            <select value={tamano} onChange={(e) => setTamano(e.target.value as Tamano)}>
              {Object.entries(TAMANOS).map(([clave, t]) => (
                <option key={clave} value={clave}>
                  {t.etiqueta}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="qr-acciones">
          <button
            className="boton"
            disabled={seleccionadosVisibles.length === 0}
            onClick={() => window.print()}
          >
            Imprimir {seleccionadosVisibles.length}{' '}
            {seleccionadosVisibles.length === 1 ? 'código' : 'códigos'}
          </button>
          <button className="boton-secundario" onClick={() => seleccionarVisibles(true)}>
            Seleccionar todos
          </button>
          <button className="boton-secundario" onClick={() => seleccionarVisibles(false)}>
            Quitar selección
          </button>
        </div>
        <p className="suave qr-nota">
          Consejo: en el cuadro de impresión elige tamaño carta, escala 100 % y desactiva
          “Encabezados y pies de página”.
        </p>
      </section>

      {error && (
        <p className="error no-imprimir" role="alert">
          {error}
        </p>
      )}
      {aviso && (
        <p className="error no-imprimir" role="alert">
          {aviso}
        </p>
      )}

      {!lugares && !error && <Cargando />}

      {lugares && visibles.length === 0 && (
        <p className="suave no-imprimir">
          {lugares.length === 0
            ? 'Todavía no hay lugares. Crea uno en la sección Lugares.'
            : 'No hay lugares que coincidan con los filtros.'}
        </p>
      )}

      {visibles.length > 0 && (
        <ul
          className="qr-rejilla"
          style={{ '--qr-lado': TAMANOS[tamano].lado } as CSSProperties}
          aria-label="Códigos QR"
        >
          {visibles.map((lugar) => {
            const marcado = seleccion.has(lugar.id);
            const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');
            return (
              <li
                key={lugar.id}
                id={`qr-${lugar.id}`}
                className={`tarjeta qr-tarjeta${marcado ? ' qr-seleccionada' : ''}`}
              >
                <label className="qr-marcar no-imprimir">
                  <input type="checkbox" checked={marcado} onChange={() => alternar(lugar.id)} />
                  Imprimir
                  {!lugar.publicado && <span className="insignia">Borrador</span>}
                </label>
                <span className="qr-marca solo-imprimir">Guía del campus UPIIT</span>
                <CodigoQR valor={lugar.codigo_qr} titulo={`Código QR de ${lugar.nombre}`} />
                <strong className="qr-nombre">{lugar.nombre}</strong>
                {ubicacion && <span className="suave qr-ubicacion">{ubicacion}</span>}
                <span className="qr-instruccion solo-imprimir">
                  Escanéame con la app Guía UPIIT
                </span>
                <code className="qr-codigo">{lugar.codigo_qr}</code>
                <button
                  className="boton-texto no-imprimir"
                  disabled={descargando === lugar.id}
                  onClick={() => void descargar(lugar)}
                >
                  {descargando === lugar.id ? 'Preparando…' : 'Descargar PNG'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
