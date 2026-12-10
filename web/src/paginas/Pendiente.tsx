// Marcador para las secciones que construyen los siguientes sprints.
// Cada uno indica qué funciones de la API ya están listas para usarse.
import { EncabezadoPagina } from '../componentes/ui';

export function Pendiente({
  titulo,
  sprint,
  funciones,
}: {
  titulo: string;
  sprint: string;
  funciones: string[];
}) {
  return (
    <>
      <EncabezadoPagina
        titulo={titulo}
        subtitulo={`Esta sección la construye el equipo del ${sprint}.`}
      />
      <section className="tarjeta">
        <h2>Funciones listas en <code>api</code></h2>
        <ul className="lista-codigo">
          {funciones.map((f) => (
            <li key={f}><code>{f}</code></li>
          ))}
        </ul>
        <p className="suave">Detalles y ejemplos en <code>docs/api.md</code>.</p>
      </section>
    </>
  );
}
