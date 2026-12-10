import type { LugarDetalle } from '@guia/compartido';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import {
  generarHtmlRecorrido3D,
  generarHtmlVisorAR3D,
  SCRIPT_MODEL_VIEWER,
} from '../../../app/src/lib/escena3dHtml';
import {
  resolverNivelDeLugar,
  resolverZonaDeLugar,
  ZONAS_MAQUETA,
} from '../../../app/src/lib/maquetaCampus';
import { api } from '../lib/supabase';
import { ImagenConRespaldo } from './ImagenConRespaldo';
import { Aviso, Esqueleto, Icono } from './ui';

type Modo = '3d' | 'ar';
const COLOR_CAMPUS = '#742143';

/**
 * Botones "Ver 3D" y "Ver en AR" que abren la vista previa del lugar.
 * `variante="fila"` (por defecto): texto compacto para tablas. `variante="principal"`: botones completos
 * (tonal y turquesa de AR) para una vista con un solo lugar, como el formulario.
 */
export function AccionesVistaPreviaLugar({
  id,
  variante = 'fila',
}: {
  id: string;
  variante?: 'fila' | 'principal';
}) {
  const [modo, setModo] = useState<Modo | null>(null);
  const principal = variante === 'principal';
  return (
    <>
      <span className="lg-vista-previa" role="group" aria-label="Vista previa">
        <button
          type="button"
          className={principal ? 'boton-secundario' : 'boton-texto'}
          aria-haspopup="dialog"
          onClick={() => setModo('3d')}
        >
          <Icono nombre="cubo" tam={principal ? 20 : 16} />
          Ver 3D
        </button>
        <button
          type="button"
          className={principal ? 'boton-ar' : 'boton-texto lg-ar-texto'}
          aria-haspopup="dialog"
          onClick={() => setModo('ar')}
        >
          <Icono nombre="ar" tam={principal ? 20 : 16} />
          Ver en AR
        </button>
      </span>
      {modo && <VistaPreviaLugar key={id} id={id} modo={modo} alCerrar={() => setModo(null)} />}
    </>
  );
}

function VistaPreviaLugar({ id, modo, alCerrar }: { id: string; modo: Modo; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [lugar, setLugar] = useState<LugarDetalle | null>();
  const [error, setError] = useState<string>();
  const titulo = modo === '3d' ? 'Vista 3D' : 'Vista en AR';

  useEffect(() => {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) elemento.showModal();
  }, []);

  useEffect(() => {
    let vigente = true;
    let peticion = 0;
    async function cargar() {
      const numero = ++peticion;
      try {
        const datos = await api.lugares.obtener(id);
        if (!vigente || numero !== peticion) return;
        setLugar(datos);
        setError(undefined);
      } catch (e) {
        if (vigente && numero === peticion) {
          setError(e instanceof Error ? e.message : 'No se pudo cargar la vista previa.');
        }
      }
    }
    const cancelar = api.lugares.suscribirse(({ nuevo, anterior }) => {
      if (nuevo?.id === id || anterior?.id === id) void cargar();
    });
    void cargar();
    return () => {
      vigente = false;
      cancelar();
    };
  }, [id]);

  return (
    <dialog ref={dialogo} className="vista-previa-lugar" aria-label={titulo} onClose={alCerrar}>
      <header className="vista-previa-encabezado">
        <h2>{lugar ? `${titulo} · ${lugar.nombre}` : titulo}</h2>
        <button type="button" className="boton-secundario" onClick={() => dialogo.current?.close()}>
          Cerrar
        </button>
      </header>
      {error && <Aviso tipo="error">{error}</Aviso>}
      {lugar === undefined && !error && (
        <div role="status" aria-busy="true">
          <span className="solo-lector">Cargando lugar…</span>
          <Esqueleto className="vista-previa-esqueleto" />
        </div>
      )}
      {lugar === null && <Aviso tipo="info">Este lugar ya no está disponible.</Aviso>}
      {lugar && <ContenidoVistaPrevia lugar={lugar} modo={modo} />}
    </dialog>
  );
}

function ContenidoVistaPrevia({ lugar, modo }: { lugar: LugarDetalle; modo: Modo }) {
  const zona = resolverZonaDeLugar(lugar);
  const zonaId = zona?.id;
  const nivel = zona?.nivel ?? resolverNivelDeLugar(lugar.piso);
  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');
  const portada = urlHttp(lugar.foto_portada_url);
  const modelo = urlHttp(lugar.modelo_url);
  const [modeloFallido, setModeloFallido] = useState<string>();

  const escena = useMemo(() => {
    if (modo === '3d') {
      return generarHtmlRecorrido3D(
        ZONAS_MAQUETA.map((espacio) => ({ ...espacio, vinculadaBD: espacio.id === zonaId })),
        COLOR_CAMPUS,
        { nivel, zonaId },
      );
    }
    return generarHtmlVisorAR3D({
      nombre: lugar.nombre,
      subtitulo: ubicacion || 'Campus UPIIT',
      modeloUrl: null,
      escala: 1,
      colorPrimario: COLOR_CAMPUS,
    });
  }, [modo, zonaId, nivel, lugar.nombre, ubicacion]);

  return (
    <>
      {modo === 'ar' && modelo && modelo !== modeloFallido ? (
        <VisorModelo
          key={modelo}
          url={modelo}
          portada={portada}
          nombre={lugar.nombre}
          escala={lugar.modelo_escala}
          alFallar={setModeloFallido}
        />
      ) : (
        <iframe
          className="vista-previa-visor"
          title={modo === '3d' ? 'Maqueta interactiva del campus' : 'Vista 3D de respaldo'}
          sandbox="allow-scripts"
          srcDoc={escena}
        />
      )}
      {modo === '3d' && !zona && (
        <Aviso tipo="info">Este lugar todavía no tiene un espacio asignado en la maqueta.</Aviso>
      )}
      {modo === 'ar' && modelo && modelo === modeloFallido && (
        <Aviso tipo="aviso">No se pudo cargar el modelo. Se muestra la vista 3D de respaldo.</Aviso>
      )}
      <div className="vista-previa-ficha">
        {portada && <ImagenConRespaldo src={portada} alt={`Portada de ${lugar.nombre}`} />}
        <div>
          {ubicacion && <p className="suave">{ubicacion}</p>}
          {lugar.descripcion && <p>{lugar.descripcion}</p>}
        </div>
      </div>
    </>
  );
}

function urlHttp(valor: string | null): string | undefined {
  if (!valor) return;
  try {
    const url = new URL(valor);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // Las URL de Storage deben ser absolutas.
  }
}

let cargaVisor: Promise<void> | undefined;

function cargarVisor(): Promise<void> {
  if (customElements.get('model-viewer')) return Promise.resolve();
  cargaVisor ??= new Promise<void>((resolver, rechazar) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = SCRIPT_MODEL_VIEWER;
    function fallar() {
      script.remove();
      rechazar(new Error('No se pudo cargar el visor 3D.'));
    }
    script.onload = () => customElements.get('model-viewer') ? resolver() : fallar();
    script.onerror = fallar;
    document.head.append(script);
  }).catch((e: unknown) => {
    cargaVisor = undefined;
    throw e;
  });
  return cargaVisor;
}

function VisorModelo({ url, portada, nombre, escala, alFallar }: {
  url: string;
  portada?: string;
  nombre: string;
  escala: number;
  alFallar: (url: string) => void;
}) {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elemento = contenedor.current?.querySelector('model-viewer');
    if (!elemento) return;
    let vigente = true;
    function fallar() {
      if (vigente) alFallar(url);
    }
    elemento.addEventListener('error', fallar);
    void cargarVisor().catch(fallar);
    return () => {
      vigente = false;
      elemento.removeEventListener('error', fallar);
    };
  }, [url, alFallar]);

  return (
    <div ref={contenedor}>
      {createElement(
        'model-viewer',
        {
          class: 'vista-previa-visor',
          src: url,
          poster: portada,
          alt: `Modelo 3D de ${nombre}`,
          ar: true,
          'ar-modes': 'webxr scene-viewer quick-look',
          'camera-controls': '',
          'auto-rotate': '',
          scale: `${escala} ${escala} ${escala}`,
        },
        <button type="button" slot="ar-button" className="boton-ar vista-previa-activar-ar">
          Ver en mi espacio
        </button>,
      )}
    </div>
  );
}
