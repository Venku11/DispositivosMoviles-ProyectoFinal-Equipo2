// Foto de portada, galería y modelo 3D de un lugar (aparece al editar un lugar ya creado).
// Cada cambio se guarda al instante: no depende del botón "Guardar lugar".
import type { LugarDetalle, LugarFoto } from '@guia/compartido';
import { useState, type ChangeEvent } from 'react';
import { ImagenConRespaldo } from '../componentes/ImagenConRespaldo';
import { Aviso, Insignia } from '../componentes/ui';
import { api } from '../lib/supabase';

// Un nombre distinto en cada subida evita que un archivo nuevo pise o borre a otro con el mismo nombre.
const nombreUnico = (archivo: File) => `${Date.now()}-${archivo.name}`;
const tipoImagen = (archivo: File) => archivo.type || 'image/jpeg';

function nombreArchivo(url: string): string {
  const ultimo = url.split('/').pop() ?? url;
  try {
    return decodeURIComponent(ultimo);
  } catch {
    return ultimo;
  }
}

export function LugarMedios({
  lugar,
  alCambiar,
}: {
  lugar: LugarDetalle;
  alCambiar: () => Promise<void>;
}) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const bloqueado = ocupado !== null;
  const fotos = [...lugar.fotos].sort((a, b) => a.orden - b.orden);
  const enGaleria = (url: string | null) => !!url && fotos.some((f) => f.url === url);

  async function ejecutar(descripcion: string, tarea: () => Promise<void>, mensaje: string) {
    setOcupado(descripcion);
    setError(null);
    setAviso(null);
    try {
      await tarea();
      await alCambiar();
      setAviso(mensaje);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar la operación.');
      await alCambiar().catch(() => {});
    } finally {
      setOcupado(null);
    }
  }

  // Borrar el archivo es secundario: si falla, el cambio ya quedó guardado.
  async function borrarArchivo(url: string | null) {
    if (!url) return;
    await api.archivos.eliminarPorUrl(url).catch(() => {});
  }

  // ---- Portada ----
  function cambiarPortada(e: ChangeEvent<HTMLInputElement>) {
    const entrada = e.currentTarget;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      setError('La portada debe ser una imagen.');
      return;
    }
    void ejecutar(
      'Subiendo la portada…',
      async () => {
        const anterior = lugar.foto_portada_url;
        const url = await api.archivos.subirFotoLugar(
          lugar.id,
          archivo,
          nombreUnico(archivo),
          tipoImagen(archivo),
        );
        await api.lugares.actualizar(lugar.id, { foto_portada_url: url });
        // Si la portada anterior también está en la galería, el archivo se conserva.
        if (!enGaleria(anterior)) await borrarArchivo(anterior);
      },
      'Portada actualizada.',
    );
  }

  function quitarPortada() {
    if (!window.confirm('¿Quitar la foto de portada?')) return;
    const anterior = lugar.foto_portada_url;
    void ejecutar(
      'Quitando la portada…',
      async () => {
        await api.lugares.actualizar(lugar.id, { foto_portada_url: null });
        if (!enGaleria(anterior)) await borrarArchivo(anterior);
      },
      'Portada quitada.',
    );
  }

  // ---- Galería ----
  function agregarFotos(e: ChangeEvent<HTMLInputElement>) {
    const entrada = e.currentTarget;
    const archivos = Array.from(entrada.files ?? []);
    entrada.value = '';
    if (archivos.length === 0) return;
    if (archivos.some((a) => !a.type.startsWith('image/'))) {
      setError('Solo se pueden subir imágenes a la galería.');
      return;
    }
    void ejecutar(
      archivos.length === 1 ? 'Subiendo la foto…' : `Subiendo ${archivos.length} fotos…`,
      async () => {
        let orden = fotos.reduce((mayor, f) => Math.max(mayor, f.orden), 0);
        for (const archivo of archivos) {
          const url = await api.archivos.subirFotoLugar(
            lugar.id,
            archivo,
            nombreUnico(archivo),
            tipoImagen(archivo),
          );
          orden += 1;
          await api.lugares.agregarFoto(lugar.id, url, undefined, orden);
        }
      },
      archivos.length === 1 ? 'Foto agregada.' : 'Fotos agregadas.',
    );
  }

  function quitarFoto(foto: LugarFoto) {
    if (!window.confirm('¿Quitar esta foto de la galería?')) return;
    void ejecutar(
      'Quitando la foto…',
      async () => {
        await api.lugares.eliminarFoto(foto.id);
        // Si la foto también es la portada, el archivo se conserva.
        if (foto.url !== lugar.foto_portada_url) await borrarArchivo(foto.url);
      },
      'Foto quitada.',
    );
  }

  function usarComoPortada(foto: LugarFoto) {
    const anterior = lugar.foto_portada_url;
    void ejecutar(
      'Cambiando la portada…',
      async () => {
        await api.lugares.actualizar(lugar.id, { foto_portada_url: foto.url });
        if (anterior && anterior !== foto.url && !enGaleria(anterior)) {
          await borrarArchivo(anterior);
        }
      },
      'Portada actualizada.',
    );
  }

  // ---- Modelo 3D ----
  function subirModelo(e: ChangeEvent<HTMLInputElement>) {
    const entrada = e.currentTarget;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    if (!archivo.name.toLowerCase().endsWith('.glb')) {
      setError('El modelo debe ser un archivo .glb.');
      return;
    }
    void ejecutar(
      'Subiendo el modelo 3D…',
      async () => {
        const anterior = lugar.modelo_url;
        const url = await api.archivos.subirModelo(lugar.id, archivo, nombreUnico(archivo));
        await api.lugares.actualizar(lugar.id, { modelo_url: url });
        await borrarArchivo(anterior);
      },
      'Modelo 3D actualizado.',
    );
  }

  function quitarModelo() {
    if (!window.confirm('¿Quitar el modelo 3D de este lugar?')) return;
    const anterior = lugar.modelo_url;
    void ejecutar(
      'Quitando el modelo…',
      async () => {
        await api.lugares.actualizar(lugar.id, { modelo_url: null });
        await borrarArchivo(anterior);
      },
      'Modelo 3D quitado.',
    );
  }

  return (
    <section className="medios" aria-labelledby="medios-titulo">
      <div className="medios-intro">
        <h2 id="medios-titulo">Fotos y modelo 3D</h2>
        <p className="suave">
          Los cambios de esta sección se guardan al instante; no hace falta pulsar &quot;Guardar
          lugar&quot;.
        </p>
      </div>

      {ocupado && <Aviso tipo="info">{ocupado}</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      {aviso && !ocupado && !error && <Aviso tipo="exito">{aviso}</Aviso>}

      <section className="medios-bloque" aria-labelledby="medios-portada">
        <h3 id="medios-portada">Foto de portada</h3>
        {lugar.foto_portada_url ? (
          <ImagenConRespaldo
            className="medios-portada"
            src={lugar.foto_portada_url}
            alt="Portada actual"
          />
        ) : (
          <p className="suave">Este lugar todavía no tiene portada.</p>
        )}
        <label className="medios-campo">
          {lugar.foto_portada_url ? 'Cambiar la portada' : 'Subir la portada'}
          <input type="file" accept="image/*" disabled={bloqueado} onChange={cambiarPortada} />
        </label>
        {lugar.foto_portada_url && (
          <div className="acciones-evento">
            <button
              type="button"
              className="boton-peligro boton-compacto"
              disabled={bloqueado}
              onClick={quitarPortada}
            >
              Quitar portada
            </button>
          </div>
        )}
      </section>

      <section className="medios-bloque" aria-labelledby="medios-galeria">
        <h3 id="medios-galeria">Galería</h3>
        {fotos.length === 0 ? (
          <p className="suave">La galería está vacía.</p>
        ) : (
          <ul className="medios-galeria">
            {fotos.map((foto, indice) => (
              <li key={foto.id}>
                <ImagenConRespaldo src={foto.url} alt={`Foto ${indice + 1} de la galería`} />
                <div className="medios-foto-acciones">
                  {foto.url === lugar.foto_portada_url ? (
                    <Insignia tono="indigo">Portada</Insignia>
                  ) : (
                    <button
                      type="button"
                      className="boton-texto"
                      disabled={bloqueado}
                      aria-label={`Usar de portada la foto ${indice + 1}`}
                      onClick={() => usarComoPortada(foto)}
                    >
                      Usar de portada
                    </button>
                  )}
                  <button
                    type="button"
                    className="boton-peligro boton-compacto"
                    disabled={bloqueado}
                    aria-label={`Quitar la foto ${indice + 1}`}
                    onClick={() => quitarFoto(foto)}
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <label className="medios-campo">
          Agregar fotos a la galería
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={bloqueado}
            onChange={agregarFotos}
          />
        </label>
      </section>

      <section className="medios-bloque" aria-labelledby="medios-modelo">
        <h3 id="medios-modelo">Modelo 3D (para la realidad aumentada)</h3>
        {lugar.modelo_url ? (
          <p>
            Modelo actual:{' '}
            <a href={lugar.modelo_url} target="_blank" rel="noreferrer">
              {nombreArchivo(lugar.modelo_url)}
            </a>
          </p>
        ) : (
          <p className="suave">Este lugar todavía no tiene modelo 3D.</p>
        )}
        <label className="medios-campo">
          {lugar.modelo_url ? 'Reemplazar el modelo (.glb)' : 'Subir el modelo (.glb)'}
          <input
            type="file"
            accept=".glb,model/gltf-binary"
            disabled={bloqueado}
            onChange={subirModelo}
          />
        </label>
        {lugar.modelo_url && (
          <div className="acciones-evento">
            <button
              type="button"
              className="boton-peligro boton-compacto"
              disabled={bloqueado}
              onClick={quitarModelo}
            >
              Quitar modelo
            </button>
          </div>
        )}
        <p className="suave">
          La escala del modelo se ajusta en el formulario de arriba, en Avanzado &gt; &quot;Escala del modelo
          3D&quot;.
        </p>
      </section>
    </section>
  );
}
