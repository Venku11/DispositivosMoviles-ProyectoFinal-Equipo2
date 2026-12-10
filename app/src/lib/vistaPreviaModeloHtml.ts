// HTML de la vista previa del modelo 3D del detalle de un lugar (VistaPreviaModelo.tsx).
// Usa <model-viewer> (el mismo motor del visor AR) pero solo para mirar: el modelo gira solo,
// sin controles de cámara, sin zoom y sin botón de AR. Para interactuar está el visor completo.
import { SCRIPT_MODEL_VIEWER } from './escena3dHtml';

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generarHtmlVistaPreviaModelo(opciones: {
  modeloUrl: string;
  nombre: string;
  escala: number;
}): string {
  const escala = Number.isFinite(opciones.escala) && opciones.escala > 0 ? opciones.escala : 1;
  const modelo = escaparHtml(opciones.modeloUrl);
  const nombre = escaparHtml(opciones.nombre);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script type="module" src="${SCRIPT_MODEL_VIEWER}"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #F7F5F6; font-family: system-ui, -apple-system, sans-serif; }
    model-viewer {
      width: 100%;
      height: 100%;
      background: radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EAE3E6 100%);
      --poster-color: #F7F5F6;
    }
    .aviso {
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      transform: translateY(-50%);
      text-align: center;
      color: #6B6468;
      font-size: 13px;
      font-weight: 600;
      pointer-events: none;
    }
    .oculto { display: none; }
  </style>
</head>
<body>
  <div id="aviso" class="aviso">Cargando modelo 3D…</div>
  <model-viewer
    id="visor"
    src="${modelo}"
    alt="Vista previa del modelo 3D de ${nombre}"
    scale="${escala} ${escala} ${escala}"
    auto-rotate
    rotation-per-second="30deg"
    camera-orbit="35deg 72deg auto"
    interaction-prompt="none"
    disable-zoom
    disable-pan
    shadow-intensity="0.8"
    exposure="1"
    loading="eager"
  ></model-viewer>
  <script>
    (function () {
      var visor = document.getElementById('visor');
      var aviso = document.getElementById('aviso');
      visor.addEventListener('load', function () { aviso.classList.add('oculto'); });
      visor.addEventListener('error', function () { aviso.textContent = 'Vista previa no disponible'; });
      // Si el motor no llegó a cargar (sin internet), se avisa en lugar de dejar el recuadro vacío.
      setTimeout(function () {
        if (!aviso.classList.contains('oculto')) aviso.textContent = 'Vista previa no disponible (revisa tu conexión)';
      }, 10000);
    })();
  </script>
</body>
</html>`;
}