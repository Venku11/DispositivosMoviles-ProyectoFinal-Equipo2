// Códigos QR de los lugares (Sprint 3): generarlos, elegir cuáles imprimir y descargarlos en PNG.
// El contenido de cada QR es lugar.codigo_qr; la app lo lee con su pestaña "Escanear".
// Con ?lugar=<id> (desde el formulario de un lugar) solo queda seleccionado ese lugar.
import type { Lugar } from '@guia/compartido';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CodigoQR, descargarQRComoPNG } from '../componentes/CodigoQR';
import { Aviso, EncabezadoPagina, EstadoVacio, Esqueleto, Icono, Insignia } from '../componentes/ui';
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
  // Solo presentación: el botón dice "Descargado" 2 s tras bajar el PNG.
  const [descargado, setDescargado] = useState<string | null>(null);
  const temporizador = useRef<number | undefined>(undefined);

  const primeraCarga = useRef(true);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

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
      setDescargado(lugar.id);
      window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setDescargado(null), 2000);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No se pudo descargar la imagen.');
    } finally {
      setDescargando(null);
    }
  }

  return (
    <>
      <div className="no-imprimir">
        <EncabezadoPagina
          titulo="Códigos QR"
          subtitulo="Imprime el código de cada lugar y pégalo en la entrada. Al escanearlo con la app se abre el lugar y se cuenta una visita con origen QR."
        />
      </div>

      <section className="qr-barra no-imprimir">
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
            <Icono nombre="imprimir" tam={18} />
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
          <Icono nombre="info" tam={16} />
          <span>
            Consejo: en el cuadro de impresión elige tamaño carta, escala 100 % y desactiva
            “Encabezados y pies de página”.
          </span>
        </p>
      </section>

      {error && (
        <div className="no-imprimir">
          <Aviso tipo="error" accion={{ texto: 'Reintentar', alPulsar: () => void cargar() }}>
            {error}
          </Aviso>
        </div>
      )}
      {aviso && (
        <div className="no-imprimir">
          <Aviso tipo="error">{aviso}</Aviso>
        </div>
      )}

      {!lugares && !error && (
        <div className="qr-rejilla no-imprimir" role="status" aria-busy="true">
          <span className="solo-lector">Cargando…</span>
          {Array.from({ length: 6 }, (_, i) => (
            <Esqueleto key={i} className="qr-esqueleto" />
          ))}
        </div>
      )}

      {lugares && visibles.length === 0 && (
        <div className="no-imprimir">
          <EstadoVacio
            titulo={lugares.length === 0 ? 'Todavía no hay lugares' : 'Sin resultados'}
            texto={
              lugares.length === 0
                ? 'Crea uno en la sección Lugares y su código QR aparecerá aquí.'
                : 'No hay lugares que coincidan con los filtros.'
            }
          />
        </div>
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
                className={`tarjeta tarjeta-toque qr-tarjeta${marcado ? ' qr-seleccionada' : ''}`}
              >
                <label className="qr-marcar no-imprimir">
                  <input type="checkbox" checked={marcado} onChange={() => alternar(lugar.id)} />
                  Imprimir
                  {!lugar.publicado && <Insignia tono="aviso">Borrador</Insignia>}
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
                  <Icono nombre={descargado === lugar.id ? 'check' : 'descargar'} tam={18} />
                  <span aria-live="polite">
                    {descargando === lugar.id
                      ? 'Preparando…'
                      : descargado === lugar.id
                        ? 'Descargado'
                        : 'Descargar PNG'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
