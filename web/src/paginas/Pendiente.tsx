// Marcador para las secciones que construyen los siguientes sprints.
// Cada uno indica qué funciones de la API ya están listas para usarse.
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
      <header className="encabezado">
        <h1>{titulo}</h1>
        <p className="suave">Esta sección la construye el equipo del {sprint}.</p>
      </header>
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
