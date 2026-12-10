// Estadísticas de visitas (Sprint 3, solo admin).
// Usa api.estadisticas.resumen(), porDia(dias) y lugares(desde). Las visitas las registra
// la app al abrir un lugar desde el catálogo, el QR, el mapa o la realidad aumentada.
import {
  NOMBRE_ROL,
  type EstadisticaDia,
  type EstadisticaLugar,
  type OrigenVisita,
  type ResumenEstadisticas,
  type Rol,
} from '@guia/compartido';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Aviso, EncabezadoPagina, EstadoVacio, Esqueleto } from '../componentes/ui';
import { api } from '../lib/supabase';

const PERIODOS = [7, 30, 90] as const;
type Periodo = (typeof PERIODOS)[number];

const NOMBRE_ORIGEN: Record<OrigenVisita, string> = {
  catalogo: 'Catálogo',
  qr: 'Código QR',
  mapa: 'Mapa',
  ar: 'Realidad aumentada',
};

const numero = new Intl.NumberFormat('es-MX');
const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const fechaLarga = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const fechaHora = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const hora = new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' });

/** "2026-12-08" -> fecha local (sin el desfase que daría new Date("2026-12-08"), que es UTC). */
function leerDia(dia: string): Date {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** Medianoche local de hace (dias - 1) días: el mismo periodo que usa porDia(dias). */
function inicioDelPeriodo(dias: number): Date {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (dias - 1));
}

function plural(n: number, uno: string, varios: string) {
  return `${numero.format(n)} ${n === 1 ? uno : varios}`;
}

type Datos = {
  resumen: ResumenEstadisticas;
  dias: EstadisticaDia[];
  lugares: EstadisticaLugar[];
};

export function Estadisticas() {
  const [periodo, setPeriodo] = useState<Periodo>(30);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actualizando, setActualizando] = useState(false);
  const [actualizadoEn, setActualizadoEn] = useState<Date | null>(null);
  const numeroPeticion = useRef(0);

  const cargar = useCallback(async () => {
    const miPeticion = ++numeroPeticion.current;
    setActualizando(true);
    try {
      const [resumen, dias, lugares] = await Promise.all([
        api.estadisticas.resumen(),
        api.estadisticas.porDia(periodo),
        api.estadisticas.lugares(inicioDelPeriodo(periodo)),
      ]);
      if (miPeticion !== numeroPeticion.current) return;
      setDatos({ resumen, dias, lugares });
      setActualizadoEn(new Date());
      setError(null);
    } catch (e) {
      if (miPeticion !== numeroPeticion.current) return;
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las estadísticas.');
    } finally {
      if (miPeticion === numeroPeticion.current) setActualizando(false);
    }
  }, [periodo]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Las visitas no llegan por tiempo real: se vuelven a pedir cada minuto mientras la pestaña está visible.
  useEffect(() => {
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === 'visible') void cargar();
    }, 60_000);
    return () => window.clearInterval(intervalo);
  }, [cargar]);

  return (
    <>
      <EncabezadoPagina
        titulo="Estadísticas"
        subtitulo="Visitas registradas desde la app: catálogo, código QR, mapa y realidad aumentada."
        acciones={
          <div className="estad-actualizar">
            {actualizadoEn && (
              <span className="suave">Actualizado a las {hora.format(actualizadoEn)}</span>
            )}
            <button
              className="boton-secundario"
              onClick={() => void cargar()}
              disabled={actualizando}
            >
              {actualizando ? 'Actualizando…' : 'Actualizar'}
            </button>
          </div>
        }
      />

      {error && (
        <Aviso tipo="error" accion={{ texto: 'Reintentar', alPulsar: () => void cargar() }}>
          {error}
        </Aviso>
      )}

      {!datos && !error && <EsqueletoEstadisticas />}

      {datos && (
        <div className={`estad-contenido${actualizando ? ' estad-recargando' : ''}`}>
          <Resumen resumen={datos.resumen} />

          <div className="estad-periodo" role="group" aria-label="Periodo de las gráficas">
            <span className="suave">Periodo</span>
            {PERIODOS.map((p) => (
              <button
                key={p}
                className={`estad-periodo-boton${p === periodo ? ' activo' : ''}`}
                aria-pressed={p === periodo}
                onClick={() => setPeriodo(p)}
              >
                Últimos {p} días
              </button>
            ))}
          </div>

          <VisitasPorDia dias={datos.dias} />
          <LugaresMasVisitados lugares={datos.lugares} periodo={periodo} />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------
// Resumen general (no depende del periodo)
// ---------------------------------------------------------------------
function Resumen({ resumen }: { resumen: ResumenEstadisticas }) {
  const indicadores = [
    { etiqueta: 'Visitas totales', valor: resumen.total_visitas },
    { etiqueta: 'Visitas hoy', valor: resumen.visitas_hoy },
    { etiqueta: 'Visitantes en 30 días', valor: resumen.visitantes_30_dias },
    { etiqueta: 'Lugares publicados', valor: resumen.lugares_publicados },
    { etiqueta: 'Borradores', valor: resumen.lugares_borrador },
    { etiqueta: 'Eventos próximos', valor: resumen.eventos_proximos },
  ];

  const origenes = (Object.keys(NOMBRE_ORIGEN) as OrigenVisita[])
    .map((o) => ({ nombre: NOMBRE_ORIGEN[o], valor: resumen.visitas_por_origen[o] ?? 0, ar: o === 'ar' }))
    .sort((a, b) => b.valor - a.valor);

  const roles = (['visitante', 'guia', 'admin'] as Rol[]).map((r) => ({
    nombre: NOMBRE_ROL[r],
    valor: resumen.usuarios_por_rol[r] ?? 0,
  }));

  return (
    <>
      <section className="indicadores estad-indicadores" aria-label="Resumen general">
        {indicadores.map((i, n) => (
          <div key={i.etiqueta} className={`indicador${n === 0 ? ' estad-kpi-principal' : ''}`}>
            <span className="estad-indicador-valor">{numero.format(i.valor)}</span>
            <span className="suave">{i.etiqueta}</span>
          </div>
        ))}
      </section>

      <div className="estad-dos">
        <section className="tarjeta">
          <h2>Visitas por origen</h2>
          <p className="suave estad-subtitulo">Desde dónde abrieron el lugar (histórico)</p>
          <ListaMedidores filas={origenes} mostrarPorcentaje conEstadoVacio />
        </section>
        <section className="tarjeta">
          <h2>Usuarios por rol</h2>
          <ListaMedidores filas={roles} />
        </section>
      </div>
    </>
  );
}

/** Una fila por categoría: nombre, barra (misma escala para todas) y cifra. */
function ListaMedidores({
  filas,
  mostrarPorcentaje = false,
  conEstadoVacio = false,
}: {
  filas: { nombre: string; valor: number; ar?: boolean }[];
  mostrarPorcentaje?: boolean;
  conEstadoVacio?: boolean;
}) {
  const total = filas.reduce((suma, f) => suma + f.valor, 0);
  const maximo = Math.max(1, ...filas.map((f) => f.valor));
  if (total === 0) {
    return conEstadoVacio ? (
      <EstadoVacio
        titulo="Todavía no hay datos"
        texto="Cuando los visitantes abran lugares en la app, aparecerán aquí."
      />
    ) : (
      <p className="suave">Todavía no hay datos.</p>
    );
  }

  return (
    <ul className="estad-medidores">
      {filas.map((f) => {
        const porcentaje = Math.round((f.valor / total) * 100);
        return (
          <li key={f.nombre}>
            <span className="estad-medidor-nombre">{f.nombre}</span>
            <span className={`estad-medidor-pista${f.ar ? ' estad-medidor-pista-ar' : ''}`} aria-hidden="true">
              <span
                className={`estad-medidor-barra${f.ar ? ' estad-medidor-barra-ar' : ''}`}
                style={{ width: `${(f.valor / maximo) * 100}%` }}
              />
            </span>
            <span className="estad-medidor-cifra">
              {numero.format(f.valor)}
              {mostrarPorcentaje && <span className="suave"> · {porcentaje} %</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------
// Visitas por día: gráfica de columnas con tooltip y tabla
// ---------------------------------------------------------------------
function useAnchoDe<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    const observador = new ResizeObserver(([entrada]) => setAncho(entrada.contentRect.width));
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);
  return [ref, ancho] as const;
}

/** Tope "redondo" para el eje: 4, 5, 6, 8, 10, 20, 25, 30, 40, 50, 60, 80, 100… */
function topeRedondo(maximo: number): number {
  if (maximo <= 4) return 4;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  for (const paso of [1, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (paso * potencia >= maximo) return paso * potencia;
  }
  return 10 * potencia;
}

/** Columna con las esquinas de arriba redondeadas (4 px) y la base recta. */
function rutaColumna(x: number, y: number, ancho: number, alto: number): string {
  const r = Math.min(4, ancho / 2, alto);
  return [
    `M${x},${y + alto}`,
    `V${y + r}`,
    `A${r},${r} 0 0 1 ${x + r},${y}`,
    `H${x + ancho - r}`,
    `A${r},${r} 0 0 1 ${x + ancho},${y + r}`,
    `V${y + alto}`,
    'Z',
  ].join(' ');
}

const ALTO_GRAFICA = 240;
const MARGEN = { arriba: 20, derecha: 8, abajo: 28, izquierda: 40 };

function VisitasPorDia({ dias }: { dias: EstadisticaDia[] }) {
  const [contenedor, ancho] = useAnchoDe<HTMLDivElement>();
  const [activo, setActivo] = useState<number | null>(null);

  const total = dias.reduce((s, d) => s + d.total_visitas, 0);
  const maximo = Math.max(0, ...dias.map((d) => d.total_visitas));
  const indiceMaximo = maximo > 0 ? dias.findIndex((d) => d.total_visitas === maximo) : -1;
  const tope = topeRedondo(maximo);
  // Líneas guía en números enteros: el tope se divide en 4, 5 o 2 partes iguales.
  const partes = [4, 5, 2].find((n) => Number.isInteger(tope / n)) ?? 1;
  const marcas = Array.from({ length: partes + 1 }, (_, i) => (tope / partes) * i);

  const anchoGrafica = Math.max(0, ancho - MARGEN.izquierda - MARGEN.derecha);
  const altoGrafica = ALTO_GRAFICA - MARGEN.arriba - MARGEN.abajo;
  const banda = dias.length > 0 ? anchoGrafica / dias.length : 0;
  // Columnas de máximo 24 px con al menos 2 px de aire entre una y otra.
  const grosor = Math.max(1, Math.min(24, banda - 2));
  const y = (valor: number) => MARGEN.arriba + altoGrafica - (valor / tope) * altoGrafica;
  // Etiquetas del eje X sin encimarse: una cada "salto" días, contando desde hoy hacia atrás.
  const salto = Math.max(1, Math.ceil(dias.length / Math.max(1, Math.floor(anchoGrafica / 56))));

  const diaActivo = activo !== null ? dias[activo] : null;

  return (
    <section className="tarjeta">
      <h2>Visitas por día</h2>
      <p className="suave estad-subtitulo">
        {plural(total, 'visita', 'visitas')} en el periodo
        {indiceMaximo >= 0 &&
          ` · el día con más fue el ${fechaLarga.format(leerDia(dias[indiceMaximo].dia))}`}
      </p>

      <div className="estad-grafica" ref={contenedor} onPointerLeave={() => setActivo(null)}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={ALTO_GRAFICA}
            role="img"
            aria-label={`Visitas por día. ${plural(total, 'visita', 'visitas')} en ${dias.length} días.`}
          >
            {marcas.map((m) => (
              <g key={m}>
                <line
                  className="estad-rejilla"
                  x1={MARGEN.izquierda}
                  x2={ancho - MARGEN.derecha}
                  y1={y(m)}
                  y2={y(m)}
                />
                <text className="estad-eje" x={MARGEN.izquierda - 8} y={y(m)} dy="0.32em" textAnchor="end">
                  {numero.format(m)}
                </text>
              </g>
            ))}

            {/* La clave por número de días hace que las columnas entren animadas solo al cambiar de periodo, no en cada refresco. */}
            <g key={dias.length} className="estad-columnas">
              {dias.map((d, i) => {
                if (d.total_visitas <= 0) return null;
                const centro = MARGEN.izquierda + banda * i + banda / 2;
                const alto = y(0) - y(d.total_visitas);
                return (
                  <path
                    key={d.dia}
                    className={`estad-columna${i === indiceMaximo ? ' maxima' : ''}${activo === i ? ' activa' : ''}`}
                    d={rutaColumna(centro - grosor / 2, y(d.total_visitas), grosor, alto)}
                  />
                );
              })}
            </g>

            {dias.map((d, i) => {
              const centro = MARGEN.izquierda + banda * i + banda / 2;
              const etiquetaX = (dias.length - 1 - i) % salto === 0;
              return (
                <g key={d.dia}>
                  {i === indiceMaximo && (
                    <text className="estad-valor" x={centro} y={y(d.total_visitas) - 6} textAnchor="middle">
                      {numero.format(d.total_visitas)}
                    </text>
                  )}
                  {etiquetaX && (
                    <text className="estad-eje" x={centro} y={ALTO_GRAFICA - 8} textAnchor="middle">
                      {fechaCorta.format(leerDia(d.dia))}
                    </text>
                  )}
                  {/* Zona sensible: toda la altura de la banda, más grande que la columna. */}
                  <rect
                    className="estad-zona"
                    x={MARGEN.izquierda + banda * i}
                    y={MARGEN.arriba}
                    width={banda}
                    height={altoGrafica}
                    tabIndex={0}
                    aria-label={`${fechaLarga.format(leerDia(d.dia))}: ${plural(d.total_visitas, 'visita', 'visitas')}, ${plural(d.visitantes_unicos, 'visitante único', 'visitantes únicos')}`}
                    onPointerEnter={() => setActivo(i)}
                    onFocus={() => setActivo(i)}
                    onBlur={() => setActivo(null)}
                  />
                </g>
              );
            })}

            <line
              className="estad-base"
              x1={MARGEN.izquierda}
              x2={ancho - MARGEN.derecha}
              y1={y(0)}
              y2={y(0)}
            />
          </svg>
        )}

        {total === 0 && (
          <div className="estad-grafica-vacia">
            <EstadoVacio
              titulo="Todavía no hay visitas en este periodo"
              texto="Cuando los visitantes abran lugares en la app, aparecerán aquí."
            />
          </div>
        )}

        {diaActivo && activo !== null && (
          <div
            className="estad-tooltip"
            role="status"
            style={{
              left: Math.min(
                Math.max(MARGEN.izquierda + banda * activo + banda / 2, 80),
                Math.max(80, ancho - 80),
              ),
            }}
          >
            <strong>{plural(diaActivo.total_visitas, 'visita', 'visitas')}</strong>
            <span>{plural(diaActivo.visitantes_unicos, 'visitante único', 'visitantes únicos')}</span>
            <span className="suave">{fechaLarga.format(leerDia(diaActivo.dia))}</span>
          </div>
        )}
      </div>

      <details className="estad-detalles">
        <summary>Ver como tabla</summary>
        <div className="lugares-tabla-contenedor">
          <table className="lugares-tabla">
            <thead>
              <tr>
                <th>Día</th>
                <th className="numero">Visitas</th>
                <th className="numero">Visitantes únicos</th>
              </tr>
            </thead>
            <tbody>
              {[...dias].reverse().map((d) => (
                <tr key={d.dia}>
                  <td>{fechaLarga.format(leerDia(d.dia))}</td>
                  <td className="numero">{numero.format(d.total_visitas)}</td>
                  <td className="numero">{numero.format(d.visitantes_unicos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

// ---------------------------------------------------------------------
// Lugares más visitados (tabla con barra) y exportación a CSV
// ---------------------------------------------------------------------
function celdaCSV(valor: string | number): string {
  let texto = String(valor);
  // Evita que Excel interprete un nombre como fórmula (=, +, -, @).
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

function exportarCSV(lugares: EstadisticaLugar[], periodo: number) {
  const filas = [
    ['Posición', 'Lugar', 'Categoría', 'Estado', 'Visitas', 'Visitantes únicos', 'Última visita'],
    ...lugares.map((l, i) => [
      i + 1,
      l.nombre,
      l.categoria ?? '',
      l.publicado ? 'Publicado' : 'Borrador',
      l.total_visitas,
      l.visitantes_unicos,
      l.ultima_visita ? fechaHora.format(new Date(l.ultima_visita)) : '',
    ]),
  ];
  const csv = filas.map((f) => f.map(celdaCSV).join(',')).join('\r\n');
  // El BOM (﻿) hace que Excel respete los acentos.
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  const hoy = new Date().toISOString().slice(0, 10);
  enlace.download = `lugares-mas-visitados-${periodo}-dias-${hoy}.csv`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function LugaresMasVisitados({ lugares, periodo }: { lugares: EstadisticaLugar[]; periodo: Periodo }) {
  const maximo = Math.max(1, ...lugares.map((l) => l.total_visitas));
  const conVisitas = lugares.filter((l) => l.total_visitas > 0).length;

  return (
    <section className="tarjeta">
      <div className="estad-titulo-con-accion">
        <div>
          <h2>Lugares más visitados</h2>
          <p className="suave estad-subtitulo">
            {conVisitas === 0
              ? `Ningún lugar tiene visitas en los últimos ${periodo} días.`
              : `${plural(conVisitas, 'lugar', 'lugares')} con visitas en los últimos ${periodo} días`}
          </p>
        </div>
        <button
          className="boton-secundario"
          onClick={() => exportarCSV(lugares, periodo)}
          disabled={lugares.length === 0}
        >
          Exportar CSV
        </button>
      </div>

      {lugares.length === 0 ? (
        <EstadoVacio titulo="Todavía no hay lugares" />
      ) : (
        <div className="lugares-tabla-contenedor">
          <table className="lugares-tabla estad-tabla">
            <thead>
              <tr>
                <th className="numero">#</th>
                <th>Lugar</th>
                <th>Visitas</th>
                <th className="numero">Visitantes únicos</th>
                <th className="estad-ocultar-movil">Última visita</th>
              </tr>
            </thead>
            <tbody>
              {lugares.map((l, i) => (
                <tr key={l.lugar_id}>
                  <td className="numero suave">{i + 1}</td>
                  <td>
                    <strong>{l.nombre}</strong>
                    <span className="estad-celda-secundaria">
                      {l.categoria ?? 'Sin categoría'}
                      {!l.publicado && ' · Borrador'}
                    </span>
                  </td>
                  <td>
                    <div className="estad-barra-celda">
                      <span className="estad-medidor-pista" aria-hidden="true">
                        <span
                          className="estad-medidor-barra"
                          style={{ width: `${(l.total_visitas / maximo) * 100}%` }}
                        />
                      </span>
                      <span className="estad-medidor-cifra">{numero.format(l.total_visitas)}</span>
                    </div>
                  </td>
                  <td className="numero">{numero.format(l.visitantes_unicos)}</td>
                  <td className="suave estad-ocultar-movil">
                    {l.ultima_visita ? fechaHora.format(new Date(l.ultima_visita)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------
// Carga inicial: esqueleto con la forma de la página (KPIs, tarjetas y gráfica)
// ---------------------------------------------------------------------
function EsqueletoEstadisticas() {
  return (
    <div className="estad-contenido" role="status" aria-busy="true">
      <span className="solo-lector">Cargando estadísticas…</span>
      <Esqueleto className="estad-esqueleto-kpis" />
      <div className="estad-dos">
        <Esqueleto className="estad-esqueleto-tarjeta" />
        <Esqueleto className="estad-esqueleto-tarjeta" />
      </div>
      <Esqueleto className="estad-esqueleto-grafica" />
    </div>
  );
}
