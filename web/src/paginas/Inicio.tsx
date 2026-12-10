// Inicio del panel (Sprint 1): resumen rápido que comprueba la conexión y los permisos.
import { NOMBRE_ROL, puede, type ResumenEstadisticas } from '@guia/compartido';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Aviso, EncabezadoPagina, Esqueleto, Icono } from '../componentes/ui';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

type Indicador = { etiqueta: string; valor: number | string };

// Inicio solo muestra 3 cifras (el resto está en Estadísticas). Se eligen por etiqueta al pintar.
const ETIQUETAS_BORRADORES = ['Borradores por revisar', 'Borradores'];
const ETIQUETAS_PLANAS = ['Lugares publicados', 'Eventos próximos'];

/** Saludo según la hora local: se calcula al pintar. */
function saludoPorHora(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Buenos días';
  if (h >= 12 && h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export function Inicio() {
  const { perfil } = useSesion();
  const [indicadores, setIndicadores] = useState<Indicador[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function cargar() {
      try {
        if (perfil?.rol === 'admin') {
          const r: ResumenEstadisticas = await api.estadisticas.resumen();
          setIndicadores([
            { etiqueta: 'Lugares publicados', valor: r.lugares_publicados },
            { etiqueta: 'Borradores por revisar', valor: r.lugares_borrador },
            { etiqueta: 'Visitas hoy', valor: r.visitas_hoy },
            { etiqueta: 'Visitas totales', valor: r.total_visitas },
            { etiqueta: 'Visitantes (30 días)', valor: r.visitantes_30_dias },
            { etiqueta: 'Eventos próximos', valor: r.eventos_proximos },
          ]);
        } else {
          const lugares = await api.lugares.listar();
          const eventos = await api.eventos.proximos();
          setIndicadores([
            { etiqueta: 'Lugares publicados', valor: lugares.filter((l) => l.publicado).length },
            { etiqueta: 'Borradores', valor: lugares.filter((l) => !l.publicado).length },
            { etiqueta: 'Eventos próximos', valor: eventos.length },
          ]);
        }
      } catch (e) {
        setError((e as Error).message);
      }
    }
    void cargar();
  }, [perfil?.rol]);

  const nombre = perfil?.nombre_completo ?? perfil?.nombre_usuario;
  const borradores = (indicadores ?? []).find((i) => ETIQUETAS_BORRADORES.includes(i.etiqueta));
  const planas = (indicadores ?? []).filter((i) => ETIQUETAS_PLANAS.includes(i.etiqueta));

  return (
    <>
      <EncabezadoPagina
        titulo={nombre ? `${saludoPorHora()}, ${nombre}` : saludoPorHora()}
        subtitulo={`Entraste como ${perfil ? NOMBRE_ROL[perfil.rol].toLowerCase() : ''}.`}
      />

      {error && <Aviso tipo="error">{error}</Aviso>}

      {!indicadores && !error && (
        <div className="inicio-resumen" role="status" aria-busy="true">
          <span className="solo-lector">Cargando…</span>
          <Esqueleto className="inicio-esqueleto-principal" />
          <Esqueleto className="inicio-esqueleto-plano" />
          <Esqueleto className="inicio-esqueleto-plano" />
        </div>
      )}

      {indicadores && (
        <section className="inicio-resumen" aria-label="Resumen">
          {borradores && (
            <Link to="/lugares" className="tarjeta tarjeta-toque inicio-principal">
              <span className="inicio-principal-valor">{borradores.valor}</span>
              <span className="inicio-principal-etiqueta">{borradores.etiqueta}</span>
              <span className="inicio-principal-accion">
                Ver lugares
                <Icono nombre="lugar" tam={18} />
              </span>
            </Link>
          )}
          <div className="inicio-planos">
            {planas.map((i) => (
              <div key={i.etiqueta} className="indicador">
                <span className="indicador-valor">{i.valor}</span>
                <span className="suave">{i.etiqueta}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {indicadores && puede.verEstadisticas(perfil) && (
        <div>
          <Link to="/estadisticas" className="boton-texto inicio-enlace">
            Ver todas las cifras en Estadísticas
          </Link>
        </div>
      )}
    </>
  );
}
