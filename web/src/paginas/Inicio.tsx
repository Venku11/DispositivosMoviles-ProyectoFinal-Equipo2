// Inicio del panel (Sprint 1): resumen rápido que comprueba la conexión y los permisos.
import { NOMBRE_ROL, type ResumenEstadisticas } from '@guia/compartido';
import { useEffect, useState } from 'react';
import { useSesion } from '../contexto/Sesion';
import { api } from '../lib/supabase';

type Indicador = { etiqueta: string; valor: number | string };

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

  return (
    <>
      <header className="encabezado">
        <h1>Hola, {perfil?.nombre_completo ?? perfil?.nombre_usuario}</h1>
        <p className="suave">Entraste como {perfil ? NOMBRE_ROL[perfil.rol].toLowerCase() : ''}.</p>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="indicadores" aria-label="Resumen">
        {(indicadores ?? []).map((i) => (
          <div key={i.etiqueta} className="tarjeta indicador">
            <span className="indicador-valor">{i.valor}</span>
            <span className="suave">{i.etiqueta}</span>
          </div>
        ))}
        {!indicadores && !error && <p className="suave">Cargando…</p>}
      </section>
    </>
  );
}
