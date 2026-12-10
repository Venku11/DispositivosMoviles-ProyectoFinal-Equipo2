// Generadores de HTML autocontenido para WebView:
// 1) Recorrido 3D interactivo del campus UPIIT con Three.js (recorrido-3d.tsx).
// 2) Visor AR con <model-viewer> + Plan B 3D interactivo en Three.js (ar/[id].tsx).

import {
  ACCESO_SUR_VOXELES,
  ANEXOS_VOXELES,
  CARACOL_AUDITORIO_VOXELES,
  ESCALERA_LOBBY_VOXELES,
  PUERTAS_EDIFICIO_VOXELES,
  RAMPA_LOBBY_VOXELES,
  SENDA_AGORA_VOXELES,
  SENDAS_LOBBY_VOXELES,
  type AcabadoZona,
  type BloqueAulas,
  type LadoAcceso,
} from './maquetaCampus';
import { CODIGO_MAQUETA_VOXELES } from './maquetaVoxelesHtml';

export type ZonaParaEscena = {
  id: string;
  nombre: string;
  etiquetaCorta: string;
  nivel: 'pb' | 'p1' | 'p2';
  esPrincipal: boolean;
  vinculadaBD: boolean;
  acabado?: AcabadoZona;
  bloquesAulas?: BloqueAulas[];
  ladoAcceso?: LadoAcceso;
  cuartosOficina?: number;
  geometria: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    color: string;
    forma?: string;
  };
  camara: {
    pos: [number, number, number];
    target: [number, number, number];
  };
  camaraInterior: {
    pos: [number, number, number];
    target: [number, number, number];
  };
};

export const SCRIPT_MODEL_VIEWER =
  'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generarHtmlRecorrido3D(
  zonas: ZonaParaEscena[],
  colorPrimario: string,
  enfoque?: { nivel: 'completo' | ZonaParaEscena['nivel']; zonaId?: string },
  estilo?: 'voxeles',
): string {
  const zonasJson = JSON.stringify(zonas).replace(/</g, '\\u003c');
  const enfoqueJson = JSON.stringify(enfoque ?? null).replace(/</g, '\\u003c');
  const primario = escaparHtml(colorPrimario);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Recorrido 3D UPIIT</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; height: 100%; overflow: hidden; overscroll-behavior: none; background: #ECE8EA; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
    #lienzo { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; }
    #etiquetas { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    .etiqueta {
      position: absolute;
      transform: translate(-50%, -100%);
      pointer-events: auto;
      touch-action: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.92);
      color: #1D1B1C;
      border: 1px solid rgba(116, 33, 67, 0.28);
      box-shadow: 0 2px 8px rgba(0,0,0,0.16);
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
      transition: transform 0.16s ease, background-color 0.16s ease, color 0.16s ease, opacity 0.16s ease;
    }
    .etiqueta.secundaria {
      background: rgba(247, 245, 246, 0.85);
      font-weight: 600;
      font-size: 10px;
      border-color: rgba(29, 27, 28, 0.18);
    }
    .etiqueta.activa {
      background: ${primario};
      color: #FFFFFF;
      border-color: #FFFFFF;
      transform: translate(-50%, -108%) scale(1.08);
      z-index: 20;
    }
    .punto-bd {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #1E7A46;
      flex-shrink: 0;
    }
    .etiqueta.activa .punto-bd { background: #A8F0C6; }
    #estado-carga {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: #F7F5F6;
      color: #1D1B1C;
      font-size: 14px;
      font-weight: 600;
      padding: 24px;
      text-align: center;
      z-index: 40;
    }
    .oculto { display: none !important; }
    #brujula {
      position: absolute;
      right: 12px;
      top: 12px;
      width: 40px;
      height: 40px;
      border-radius: 20px;
      background: rgba(255,255,255,0.88);
      border: 1px solid rgba(29,27,28,0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      color: ${primario};
      box-shadow: 0 2px 6px rgba(0,0,0,0.12);
      pointer-events: none;
    }
    @media (max-width: 380px) {
      .etiqueta { gap: 3px; padding: 3px 6px; font-size: 10px; }
      .etiqueta.secundaria { font-size: 9px; }
      #estado-carga { padding: 16px; font-size: 12px; }
      #brujula { right: 8px; top: 8px; width: 30px; height: 30px; font-size: 10px; }
    }
  </style>
</head>
<body>
  <canvas id="lienzo"></canvas>
  <div id="etiquetas"></div>
  <div id="brujula">N ↑</div>
  <div id="estado-carga">Construyendo maqueta 3D del campus UPIIT…</div>

  <script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
  <script>
    (function () {
      function iniciarSiListo() {
        if (window.THREE) {
          arrancar();
          return;
        }
        var respaldo = document.createElement('script');
        respaldo.src = 'https://unpkg.com/three@0.147.0/build/three.min.js';
        respaldo.onload = arrancar;
        respaldo.onerror = function () {
          document.getElementById('estado-carga').textContent =
            'No se pudo cargar el motor 3D (Three.js). Verifica tu conexión a internet y reintenta.';
        };
        document.head.appendChild(respaldo);
      }

      function enviarRN(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      function arrancar() {
        var THREE = window.THREE;
        var ZONAS = ${zonasJson};
        var PRIMARIO = '${primario}';
        ${estilo === 'voxeles' ? CODIGO_MAQUETA_VOXELES : ''}

        var estadoEl = document.getElementById('estado-carga');
        var lienzo = document.getElementById('lienzo');
        var capaEtiquetas = document.getElementById('etiquetas');

        var renderer;
        try {
          renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
          estadoEl.textContent = 'WebGL no está disponible en este dispositivo.';
          return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        var scene = new THREE.Scene();
        scene.background = new THREE.Color('#EAE5E8');
        scene.fog = new THREE.Fog('#EAE5E8', 65, 145);

        var camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 220);

        // Iluminación arquitectónica suave
        var hemi = new THREE.HemisphereLight('#FFFDF9', '#8A8186', 0.92);
        hemi.position.set(0, 35, 0);
        scene.add(hemi);

        var dir = new THREE.DirectionalLight('#FFF6EC', 1.15);
        dir.position.set(24, 38, 26);
        dir.castShadow = true;
        dir.shadow.mapSize.width = 1024;
        dir.shadow.mapSize.height = 1024;
        dir.shadow.camera.near = 5;
        dir.shadow.camera.far = 110;
        dir.shadow.camera.left = -36;
        dir.shadow.camera.right = 36;
        dir.shadow.camera.top = 36;
        dir.shadow.camera.bottom = -36;
        scene.add(dir);

        var relleno = new THREE.DirectionalLight('#D8E6F5', 0.45);
        relleno.position.set(-22, 18, -20);
        scene.add(relleno);

        // Terreno base general
        var sueloBase = new THREE.Mesh(
          new THREE.PlaneGeometry(130, 130),
          new THREE.MeshStandardMaterial({ color: '#DFD9DC', roughness: 0.96 })
        );
        sueloBase.rotation.x = -Math.PI / 2;
        sueloBase.position.set(0, -3.35, 0);
        sueloBase.receiveShadow = true;
        scene.add(sueloBase);

        var grilla = new THREE.GridHelper(90, 45, '#B9AEB4', '#CFC7CB');
        grilla.position.set(0, -3.33, 0);
        scene.add(grilla);

        // Grupos por nivel
        var gruposNivel = {
          pb: new THREE.Group(),
          p1: new THREE.Group(),
          p2: new THREE.Group(),
        };
        scene.add(gruposNivel.pb);
        scene.add(gruposNivel.p1);
        scene.add(gruposNivel.p2);

        var interactivos = [];
        var voxeles = typeof crearMaquetaVoxeles === 'function'
          ? crearMaquetaVoxeles(THREE, scene, gruposNivel, interactivos)
          : null;
        var accesoSur = ${JSON.stringify(ACCESO_SUR_VOXELES)};
        var bordeSur = 30.1 + accesoSur.desplazamiento;
        if (voxeles) {
          renderer.outputEncoding = THREE.sRGBEncoding;
          renderer.shadowMap.autoUpdate = false;
          scene.background.set('#DCE5E3');
          scene.fog = new THREE.Fog('#DCE5E3', 75, 145);
          sueloBase.position.y = -4.15;
          sueloBase.material.color.set('#DCE5E3');
          grilla.visible = false;
          voxeles.plataforma(bordeSur);
        }

        // Materiales estructurales reutilizables
        var matLosa = new THREE.MeshStandardMaterial({ color: '#F5F2F3', roughness: 0.85 });
        var matLosaP2 = new THREE.MeshStandardMaterial({ color: '#FBF9FA', roughness: 0.82 });
        var matLosaPB = new THREE.MeshStandardMaterial({ color: '#4B525C', roughness: 0.92 });
        var matColumna = new THREE.MeshStandardMaterial({ color: '#C9C0C5', roughness: 0.7 });
        var matEscalera = new THREE.MeshStandardMaterial({ color: '#D4A537', roughness: 0.55 });
        var matBarandal = new THREE.MeshStandardMaterial({
          color: '#78B6D9',
          transparent: true,
          opacity: 0.52,
          roughness: 0.25,
        });
        var matPasillo = new THREE.MeshStandardMaterial({ color: '#E4DDE0', roughness: 0.9 });

        function caja(grupo, x, y, z, w, h, d, material, sombra) {
          var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
          mesh.position.set(x, y, z);
          if (sombra !== false) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
          grupo.add(mesh);
          return mesh;
        }

        function crearEscalera(grupo, x1, y1, z1, x2, y2, z2, ancho, pasos) {
          var n = pasos || 10;
          for (var i = 0; i < n; i++) {
            var t = (i + 0.5) / n;
            var px = x1 + (x2 - x1) * t;
            var py = y1 + (y2 - y1) * t;
            var pz = z1 + (z2 - z1) * t;
            var dx = (x2 - x1) / n;
            var dz = (z2 - z1) / n;
            var pasoLen = Math.max(Math.hypot(dx, dz) * 1.1, 0.35);
            var step = new THREE.Mesh(
              new THREE.BoxGeometry(Math.abs(dx) > Math.abs(dz) ? pasoLen : ancho, 0.18, Math.abs(dz) >= Math.abs(dx) ? pasoLen : ancho),
              matEscalera
            );
            step.position.set(px, py, pz);
            step.castShadow = true;
            step.receiveShadow = true;
            grupo.add(step);
          }
        }

        // ===================================================================
        // ESTRUCTURA PLANTA BAJA (y = -3.0 m, bloque central 25 x 22 m)
        // ===================================================================
        caja(gruposNivel.pb, 0, -3.12, 2.5, 25.0, 0.24, 22.0, matLosaPB, true);
        // Muros perimetrales bajos (esquemáticos)
        var altoPerimetroPB = voxeles ? 0.48 : 2.1;
        var ejePerimetroPB = voxeles ? -3 + altoPerimetroPB / 2 : -2;
        caja(gruposNivel.pb, 0, ejePerimetroPB, -8.4, 25.0, altoPerimetroPB, 0.24, matColumna);
        caja(gruposNivel.pb, -12.4, ejePerimetroPB, 2.5, 0.24, altoPerimetroPB, 22.0, matColumna);
        caja(gruposNivel.pb, 12.4, ejePerimetroPB, 2.5, 0.24, altoPerimetroPB, 22.0, matColumna);
        // Columnas estructurales
        [-9, -3, 3, 9].forEach(function (cx) {
          [-4, 2, 8].forEach(function (cz) {
            caja(gruposNivel.pb, cx, -1.55, cz, 0.45, 2.9, 0.45, matColumna);
          });
        });
        // Líneas de cajones de estacionamiento + autos estilizados
        var matLinea = new THREE.MeshBasicMaterial({ color: '#DDE2E8' });
        var matAuto = new THREE.MeshStandardMaterial({ color: '#B0BEC5', roughness: 0.45, metalness: 0.25 });
        for (var i = 0; !voxeles && i < 8; i++) {
          var sx = -10.5 + i * 2.1;
          caja(gruposNivel.pb, sx, -2.97, 3.0, 0.1, 0.04, 3.4, matLinea, false);
          caja(gruposNivel.pb, sx, -2.97, 10.2, 0.1, 0.04, 3.4, matLinea, false);
          if (i % 2 === 0) {
            caja(gruposNivel.pb, sx + 1.0, -2.45, 3.0, 1.4, 0.75, 2.6, matAuto);
          }
          if (i % 3 === 1) {
            caja(gruposNivel.pb, sx + 1.0, -2.45, 10.2, 1.4, 0.75, 2.6, matAuto);
          }
        }
        if (voxeles) {
          // Prolongación local de la losa bajo la caseta, sin extenderla bajo las aulas o el patio.
          var extremoCasetaPB = accesoSur.casetaZ + 2.57;
          caja(gruposNivel.pb, 10.6, -3.12, (12.325 + extremoCasetaPB) / 2,
            7.6, 0.24, extremoCasetaPB - 12.325, matLosaPB);
          // Calle al sureste a cota 0. La calzada gira alrededor de las casetas y baja hacia los cajones.
          var matCalle = new THREE.MeshStandardMaterial({ color: '#889A9E', roughness: 0.92 });
          caja(gruposNivel.pb, 28.75, -1.65, 25.5 + accesoSur.desplazamiento, 3.52, 3.3, 4.25, matCalle);
          var calzadaSur = [
            [27, 0, 25.5], [22.5, -0.72, 25.05], [17.5, -1.47, 24.2],
            [12.4, -2.18, 22.65], [8.15, -2.72, 21.8],
            [5.55, -2.97, 19.1],
          ].map(function (punto) { return [punto[0], punto[1], punto[2] + accesoSur.desplazamiento]; });
          calzadaSur.push([5.3, -2.97, 11.25]);
          voxeles.rampa('pb', calzadaSur, 3.45, true);
          // Dos tramos con retorno al este de las casetas, según Planta Baja.
          var caseta = ZONAS.find(function (zona) { return zona.id === 'p1-caseta-vigilancia'; }).geometria;
          voxeles.escalera('pb', 'p1', 12.48, -3, caseta.z - 1.2, 16.25, -1.5, caseta.z - 1.2, 1.34, 8, true);
          voxeles.descanso('pb', 'p1', 16.74, -1.5, caseta.z - 0.32, 1.12, 3.1);
          voxeles.escalera('pb', 'p1', 16.25, -1.5, caseta.z + 0.56, 12.48, 0, caseta.z + 0.56, 1.34, 8, true);
        } else {
          var rampaGeo = new THREE.BoxGeometry(11.5, 0.25, 3.4);
          var rampaMesh = new THREE.Mesh(rampaGeo, new THREE.MeshStandardMaterial({ color: '#7D8590', roughness: 0.85 }));
          rampaMesh.position.set(17.5, -1.5, 16.5);
          rampaMesh.rotation.z = -0.26;
          rampaMesh.rotation.y = -0.22;
          rampaMesh.castShadow = true;
          rampaMesh.receiveShadow = true;
          gruposNivel.pb.add(rampaMesh);
          crearEscalera(gruposNivel.pb, 11.4, -2.9, 9.6, 11.4, -0.1, 13.0, 1.6, 12);
        }

        // ===================================================================
        // ESTRUCTURA PISO 1 (y = 0.0 m, planta principal + explanada + ala norte)
        // ===================================================================
        if (voxeles) {
          // Losas separadas para que el Lobby quede por encima del Domo y los laboratorios.
          var puertasEdificio = ${JSON.stringify(PUERTAS_EDIFICIO_VOXELES)};
          voxeles.fachadaPrincipal(puertasEdificio);
          caja(gruposNivel.p1, 0, -0.57, -0.78, 25.0, 0.24, 15.36, matLosa);
          caja(gruposNivel.p1, -1.86, -0.09, -5.7, 16.24, 0.24, 6.36, matLosa);
          caja(gruposNivel.p1, 9.35, -0.09, -5.17, 6.3, 0.24, 6.54, matLosa);
          caja(gruposNivel.p1, -3.0, -0.09, (7.7 + puertasEdificio.lobby.z) / 2,
            19, 0.24, puertasEdificio.lobby.z - 7.7, matPasillo);
          // La explanada queda ligeramente por debajo del Lobby. El ala de vigilancia
          // queda al ras del desembarco de la escalera y deja visible la calzada al sur.
          var bordeExplanada = accesoSur.entrada[2] + 1.36;
          var matExplanada = new THREE.MeshStandardMaterial({ color: '#738591', roughness: 0.94 });
          caja(gruposNivel.p1, 0.93, -0.42, (puertasEdificio.lobby.z + bordeExplanada) / 2,
            27.92, 0.24, bordeExplanada - puertasEdificio.lobby.z, matExplanada);
          // Antesala exterior y recorrido por el lado abierto de la media luna.
          caja(gruposNivel.p1, 19.32, -0.42, 24.7, 8.86, 0.24, 6.8, matExplanada);
          voxeles.rampa('p1', ${JSON.stringify(SENDA_AGORA_VOXELES)}, 1.45, false);
          caja(gruposNivel.p1, 7.37, -0.07, 12.87, 2.34, 0.24, 3.82, matPasillo);
          caja(gruposNivel.p1, 10.32, -0.12, accesoSur.casetaZ + 0.29, 6.28, 0.24, 4.88, matPasillo);
          voxeles.rampa('p1', [[12.1, -0.27, accesoSur.explanadaZ], [12.48, 0, accesoSur.casetaZ - 2.15]], 1.01, false);
          // El pasillo oeste desemboca directamente en el descanso del caracol.
          caja(gruposNivel.p1, 6.59, -0.07, 11.19, 0.98, 0.24, 1.3, matPasillo);
          var sendasLobby = ${JSON.stringify(SENDAS_LOBBY_VOXELES)};
          [sendasLobby.comun, sendasLobby.rampa, sendasLobby.escalera].forEach(function (senda, i) {
            // La loseta se lee sobre la explanada y sobre el umbral sin caras coplanares.
            var alzado = 0.014 + i * 0.004;
            voxeles.rampa('p1', senda.map(function (punto) {
              return [punto[0], punto[1] + alzado, punto[2]];
            }), i === 0 ? 1.36 : 1.04, false);
          });
          voxeles.rampa('p1', ${JSON.stringify(RAMPA_LOBBY_VOXELES)}, 1.01, false);
          var escaleraLobby = ${JSON.stringify(ESCALERA_LOBBY_VOXELES)};
          voxeles.escalera('p1', 'p1', ...escaleraLobby.pie, ...escaleraLobby.cabecera, 1.12, 3, false, true);
          voxeles.rampa('p1', [
            escaleraLobby.cabecera, [puertasEdificio.lobby.x, 0.05, escaleraLobby.cabecera[2]],
            [puertasEdificio.lobby.x, puertasEdificio.lobby.piso, puertasEdificio.lobby.z],
          ], 1.05, false);

          // Los dos pasillos y el patio de Aulas son exteriores y desembocan hacia el Domo.
          caja(gruposNivel.p1, -16.35, -0.56, -16.65, 15.35, 0.17, 1.4, matPasillo);
          caja(gruposNivel.p1, -18.4, -0.58, -12.0, 10.65, 0.16, 1.6, matPasillo);
          caja(gruposNivel.p1, -11.89, -0.58, -11.52, 2.44, 0.16, 10.12, matPasillo);
          caja(gruposNivel.p1, -15.52, -0.58, -7.29, 7.42, 0.16, 1.5, matPasillo);
          caja(gruposNivel.p1, -21.22, -0.63, -6.7, 4.92, 0.24, 2.74, matPasillo);
          voxeles.rampa('p1', [[-11.45, -0.50, -7.30], [-11.45, -0.43, 3.65]], 1.65, false);
          voxeles.rampa('p1', [
            [puertasEdificio.aulas.x, -0.50, -7.30],
            [puertasEdificio.aulas.x, puertasEdificio.aulas.piso, puertasEdificio.aulas.z],
            [puertasEdificio.aulas.x, -0.375, -10.92],
          ], 1.52, false);
          voxeles.rampa('p1', [
            [puertasEdificio.banos.x, 0.05, -7.95],
            [puertasEdificio.banos.x, puertasEdificio.banos.piso, puertasEdificio.banos.z],
            [puertasEdificio.banos.x, -0.375, -10.15],
          ], 1.46, false);
          caja(gruposNivel.p1, 6.45, -0.5, -12.12, 1.45, 0.22, 4.0, matPasillo);
          caja(gruposNivel.p1, 8.02, -0.583, -14.1, 3.44, 0.20, 1.05, matPasillo);

          // Rampa accesible al oeste y dos bajadas de tres escalones en la línea del Lobby.
          voxeles.rampa('p1', [
            [-11.87, 0.05, 7.8], [-11.87, -0.43, 4.35], [-11.87, -0.43, 3.65], [-9.5, -0.43, 3.65],
          ], 0.93, false);
          voxeles.escalera('p1', 'p1', -10.66, -0.43, 6.25, -10.66, 0.05, 7.76, 1.04, 3);
          voxeles.escalera('p1', 'p1', puertasEdificio.lobby.x, -0.43, 6.25,
            puertasEdificio.lobby.x, 0.05, 7.76, 1.23, 3);
          voxeles.barandal(-9.96, -1.69, -1.64, -1.69, 'p1', -0.43);
          voxeles.barandal(-9.96, 5.66, -1.64, 5.66, 'p1', -0.43);
          voxeles.barandal(-1.64, -1.69, -1.64, 5.66, 'p1', -0.43);
          voxeles.barandal(-9.96, -1.69, -9.96, 2.83, 'p1', -0.43);
          voxeles.barandal(-9.96, 4.47, -9.96, 5.66, 'p1', -0.43);
          // Domo: retorno intermedio y salida por el lado oeste del barandal.
          voxeles.escalera('p1', 'p2', -9.05, -0.43, 3.65, -5.05, 1.69, 3.65, 1.44, 10, true);
          voxeles.descanso('p1', 'p2', -4.45, 1.69, 4.55, 1.23, 3.18);
          voxeles.escalera('p1', 'p2', -5.05, 1.69, 5.45, -9.76, 3.8, 5.45, 1.48, 10, true);
          // Patio: sube hacia el este y gira al sur en el descanso del Piso 2.
          voxeles.escalera('p1', 'p2', 0.75, -0.375, -10.15, 5.6, 3.8, -10.15, 1.52, 20, true);
          voxeles.descanso('p1', 'p2', 6.43, 3.8, -9.67, 1.72, 2.5);
          // Una vuelta cuadrada conecta el Auditorio, el descanso junto al Lobby y el Piso 2.
          var caracol = ${JSON.stringify(CARACOL_AUDITORIO_VOXELES)};
          caracol.forEach(function (descanso, i) {
            voxeles.descanso('p1', i === 0 ? 'p1' : 'p2', ...descanso, 1.17, 1.17);
            if (i === 0) return;
            var previo = caracol[i - 1];
            var dx = Math.sign(descanso[0] - previo[0]) * 0.56;
            var dz = Math.sign(descanso[2] - previo[2]) * 0.56;
            voxeles.escalera('p1', i === 1 ? 'p1' : 'p2',
              previo[0] + dx, previo[1], previo[2] + dz,
              descanso[0] - dx, descanso[1], descanso[2] - dz,
              1.08, i === 1 ? 5 : 7, true);
          });
        } else {
          caja(gruposNivel.p1, -4.6, -0.12, 1.5, 15.8, 0.24, 20.0, matLosa);
          caja(gruposNivel.p1, 7.9, -0.12, -2.0, 9.2, 0.24, 13.0, matLosa);
          caja(gruposNivel.p1, 11.4, -0.12, 8.0, 2.2, 0.24, 7.0, matLosa);
          caja(gruposNivel.p1, 4.5, -0.18, 16.0, 35.0, 0.24, 9.6, matPasillo);
          var rampaNorte = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 3.0), matPasillo);
          rampaNorte.position.set(-10.2, -0.35, -9.4);
          rampaNorte.rotation.x = 0.22;
          gruposNivel.p1.add(rampaNorte);
          crearEscalera(gruposNivel.p1, -8.2, 0.1, 5.8, -4.2, 3.7, 5.8, 1.5, 14);
          crearEscalera(gruposNivel.p1, 5.8, -0.5, -10.8, 5.8, 3.7, -8.4, 1.8, 14);
          crearEscalera(gruposNivel.p1, 11.2, 0.1, 8.0, 11.2, 3.7, 11.8, 1.8, 14);
        }

        // ===================================================================
        // ESTRUCTURA PISO 2 (y = +3.8 m, exactamente sobre bloque central 25 x 22 m)
        // Incluye vacío/doble altura sobre el Domo con barandal.
        // ===================================================================
        // Losa armada alrededor del hueco del Domo (X: -9.6..-1.4, Z: +0.6..+8.4)
        caja(gruposNivel.p2, 0.0, 3.68, -4.0, 25.0, 0.24, 9.0, matLosaP2); // Franja norte
        caja(gruposNivel.p2, 5.5, 3.68, 4.5, 14.0, 0.24, 8.0, matLosaP2);  // Ala centro-este
        caja(gruposNivel.p2, -11.1, 3.68, 4.5, 2.8, 0.24, 8.0, matLosaP2); // Pasillo oeste del vacío
        // Barandal alrededor del vacío sobre el Domo
        if (voxeles) {
          caja(gruposNivel.p2, 0, 3.68, 9.37, 25.0, 0.24, 1.94, matLosaP2);
          caja(gruposNivel.p2, -1.99, 3.68, 11.97, 21.02, 0.24, 3.26, matLosaP2);
          var salaMaestros = ZONAS.find(function (zona) { return zona.id === 'p2-sala-maestros'; }).geometria;
          voxeles.cupulaDomo(salaMaestros.y - salaMaestros.h / 2 + 2.28);
          voxeles.barandal(-9.55, 0.65, -1.45, 0.65);
          voxeles.barandal(-9.55, 8.35, -1.45, 8.35);
          voxeles.barandal(-9.55, 0.65, -9.55, 4.63);
          voxeles.barandal(-9.55, 6.27, -9.55, 8.35);
          voxeles.barandal(-1.45, 0.65, -1.45, 8.35);
          voxeles.barandal(8.52, 10.36, 8.52, 13.58);
          voxeles.barandal(9.68, 10.36, 12.45, 10.36);
        } else {
          caja(gruposNivel.p2, 0.0, 3.68, 11.0, 25.0, 0.24, 5.2, matLosaP2);
          caja(gruposNivel.p2, -5.5, 4.35, 0.65, 8.2, 1.0, 0.12, matBarandal, false);
          caja(gruposNivel.p2, -5.5, 4.35, 8.35, 8.2, 1.0, 0.12, matBarandal, false);
          caja(gruposNivel.p2, -9.55, 4.35, 4.5, 0.12, 1.0, 7.8, matBarandal, false);
          caja(gruposNivel.p2, -1.45, 4.35, 4.5, 0.12, 1.0, 7.8, matBarandal, false);
          var matVentanilla = new THREE.MeshStandardMaterial({
            color: '#FFFFFF', emissive: '#D8B2C2', emissiveIntensity: 0.35,
          });
          [2.4, 4.4, 6.4].forEach(function (vz) {
            caja(gruposNivel.p2, 4.75, 5.2, vz, 0.16, 0.9, 1.1, matVentanilla, false);
          });
        }

        // ===================================================================
        // MESHES INTERACTIVOS POR ZONA + ETIQUETAS PROYECTADAS
        // ===================================================================
        var mapaZonas = {};
        var elementosEtiqueta = {};
        var zonasConEtiqueta = ZONAS.slice();

        function crearMeshZona(zona) {
          var g = zona.geometria;
          if (voxeles && zona.acabado) {
            var piezas = voxeles.construirZona(zona);
            var xEtiqueta = zona.id === 'pb-caseta-vigilancia' ? g.x - 2.2 : g.x;
            registrarZona(
              zona,
              piezas.material,
              new THREE.Vector3(xEtiqueta, piezas.yEtiqueta, g.z),
              new THREE.Vector3(xEtiqueta, piezas.suelo + 1.05, g.z)
            );
            return;
          }
          var grupo = gruposNivel[zona.nivel];
          var contenedor = new THREE.Group();
          contenedor.position.set(g.x, g.y, g.z);

          var mat = new THREE.MeshStandardMaterial({
            color: g.color,
            roughness: 0.62,
            metalness: 0.08,
            transparent: g.forma === 'domo',
            opacity: g.forma === 'domo' ? 0.58 : 0.94,
          });

          var principal;
          if (g.forma === 'agora') {
            principal = new THREE.Mesh(new THREE.CylinderGeometry(g.w * 0.46, g.w * 0.5, g.h * 0.35, 24, 1, false, 0, Math.PI), mat);
            principal.position.y = -g.h * 0.25;
            principal.rotation.y = Math.PI * 0.65;
            // Gradas concéntricas del Ágora
            for (var r = 1; r <= 3; r++) {
              var grada = new THREE.Mesh(
                new THREE.CylinderGeometry(g.w * (0.42 - r * 0.08), g.w * (0.45 - r * 0.08), 0.34, 20, 1, false, 0, Math.PI),
                new THREE.MeshStandardMaterial({ color: r % 2 === 0 ? '#3E8F6E' : '#266B50', roughness: 0.75 })
              );
              grada.position.y = -g.h * 0.1 + r * 0.28;
              grada.rotation.y = Math.PI * 0.65;
              grada.castShadow = true;
              grada.receiveShadow = true;
              contenedor.add(grada);
            }
          } else if (g.forma === 'auditorio') {
            principal = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h * 0.45, g.d), mat);
            principal.position.y = -1.1;
            // Gradas descendentes del auditorio semi-hundido
            for (var t = 0; t < 4; t++) {
              var fila = new THREE.Mesh(
                new THREE.BoxGeometry(g.w * 0.85, 0.28, g.d * 0.16),
                new THREE.MeshStandardMaterial({ color: '#8A3059', roughness: 0.65 })
              );
              fila.position.set(0, -0.65 + t * 0.26, -g.d * 0.32 + t * (g.d * 0.2));
              contenedor.add(fila);
            }
          } else if (g.forma === 'domo') {
            principal = new THREE.Mesh(new THREE.BoxGeometry(g.w, 0.28, g.d), mat);
            principal.position.y = -g.h * 0.48;
            // Cubierta traslúcida del Domo y mesas de estudio
            var techoDomo = new THREE.Mesh(
              new THREE.CylinderGeometry(g.w * 0.48, g.w * 0.5, 0.6, 16, 1, false),
              new THREE.MeshStandardMaterial({ color: '#7AC4B0', transparent: true, opacity: 0.38, roughness: 0.2 })
            );
            techoDomo.position.y = g.h * 0.35;
            contenedor.add(techoDomo);
            var matMesa = new THREE.MeshStandardMaterial({ color: '#E8DFD5', roughness: 0.6 });
            [-1.8, 1.8].forEach(function (mx) {
              [-1.4, 1.2].forEach(function (mz) {
                var mesa = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.65, 12), matMesa);
                mesa.position.set(mx, -g.h * 0.32, mz);
                contenedor.add(mesa);
              });
            });
          } else if (g.forma === 'verde') {
            principal = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), mat);
            var matCopa = new THREE.MeshStandardMaterial({ color: '#2F6E3E', roughness: 0.78 });
            var matTronco = new THREE.MeshStandardMaterial({ color: '#6E4F3A', roughness: 0.9 });
            [-2.6, 0.2, 2.8].forEach(function (ax, idx) {
              var tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 8), matTronco);
              tronco.position.set(ax, 0.6, idx % 2 === 0 ? -1.0 : 1.1);
              var copa = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), matCopa);
              copa.position.set(ax, 1.4, idx % 2 === 0 ? -1.0 : 1.1);
              contenedor.add(tronco);
              contenedor.add(copa);
            });
          } else if (g.forma === 'rampa') {
            principal = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), mat);
            // Pórtico institucional o zigzag visual
            var arco = new THREE.Mesh(
              new THREE.BoxGeometry(Math.min(g.w * 0.55, 4.4), 2.1, 0.45),
              new THREE.MeshStandardMaterial({ color: PRIMARIO, roughness: 0.5 })
            );
            arco.position.set(0, 1.1, 0);
            contenedor.add(arco);
          } else {
            principal = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), mat);
          }

          principal.castShadow = true;
          principal.receiveShadow = true;
          principal.userData = { zonaId: zona.id };
          contenedor.add(principal);

          // Borde sutil arquitectónico para distinguir bloques
          var edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(principal.geometry),
            new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 })
          );
          edges.position.copy(principal.position);
          edges.rotation.copy(principal.rotation);
          contenedor.add(edges);

          grupo.add(contenedor);

          interactivos.push(principal);
          registrarZona(zona, mat, new THREE.Vector3(g.x, g.y + (g.h * 0.55) + 0.55, g.z));
        }

        function registrarZona(zona, material, labelPos, labelInterior) {
          mapaZonas[zona.id] = {
            zona: zona,
            material: material,
            labelPos: labelPos,
            labelInterior: labelInterior,
          };

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'etiqueta' + (zona.esPrincipal ? '' : ' secundaria');
          btn.dataset.zonaId = zona.id;
          btn.innerHTML =
            (zona.vinculadaBD ? '<span class="punto-bd"></span>' : '') +
            '<span>' + zona.etiquetaCorta + '</span>';
          btn.addEventListener('click', function (ev) {
            // Los toques y clics con puntero se resuelven junto con los gestos del lienzo.
            if (ev.detail === 0) seleccionarZona(zona.id, true);
          });
          capaEtiquetas.appendChild(btn);
          elementosEtiqueta[zona.id] = btn;
        }

        ZONAS.forEach(crearMeshZona);
        if (voxeles) {
          var anexos = ${estilo === 'voxeles' ? JSON.stringify(ANEXOS_VOXELES) : '[]'};
          anexos.forEach(function (anexo) {
            var piezas = voxeles.construirAnexo(anexo);
            var g = anexo.geometria;
            mapaZonas[anexo.id] = {
              labelPos: new THREE.Vector3(g.x, piezas.yEtiqueta, g.z),
              labelInterior: new THREE.Vector3(g.x, piezas.suelo + 1.05, g.z),
            };
            var etiqueta = document.createElement('span');
            etiqueta.className = 'etiqueta secundaria';
            etiqueta.style.pointerEvents = 'none';
            etiqueta.textContent = anexo.nombre;
            capaEtiquetas.appendChild(etiqueta);
            elementosEtiqueta[anexo.id] = etiqueta;
            zonasConEtiqueta.push(anexo);
          });
          voxeles.construirBloques();
        }

        // ===================================================================
        // CÁMARA ORBITAL SUAVE + VUELOS ANIMADOS
        // ===================================================================
        var camTarget = new THREE.Vector3(0, 1.0, 1.0);
        var camGoalTarget = camTarget.clone();
        var spherical = { theta: 0.72, phi: 0.96, radius: 46 };
        var goalSpherical = { theta: 0.72, phi: 0.96, radius: 46 };
        var animandoVuelo = false;
        var interiorVoxeles = false;
        var radioMinimo = 3.2;
        var radioMaximo = 64;
        var phiMinimo = 0.14;
        var phiMaximo = 1.44;

        function sincronizarCamaraDesdeVector(pos, target) {
          var offset = pos.clone().sub(target);
          var r = Math.max(offset.length(), 0.01);
          var phi = Math.acos(THREE.MathUtils.clamp(offset.y / r, -1, 1));
          var theta = Math.atan2(offset.x, offset.z);
          var giro = theta - spherical.theta;
          goalSpherical.radius = THREE.MathUtils.clamp(r, radioMinimo, radioMaximo);
          goalSpherical.phi = THREE.MathUtils.clamp(phi, phiMinimo, phiMaximo);
          goalSpherical.theta = spherical.theta + Math.atan2(Math.sin(giro), Math.cos(giro));
          camGoalTarget.copy(target);
          animandoVuelo = true;
        }

        // Posición inicial directa
        function aplicarCamaraInmediata() {
          var sinPhi = Math.sin(spherical.phi);
          camera.position.set(
            camTarget.x + spherical.radius * sinPhi * Math.sin(spherical.theta),
            camTarget.y + spherical.radius * Math.cos(spherical.phi),
            camTarget.z + spherical.radius * sinPhi * Math.cos(spherical.theta)
          );
          camera.lookAt(camTarget);
        }
        aplicarCamaraInmediata();

        var superficie = document.body;
        var punteros = new Map();
        var inicio = null;
        var toquePosible = false;
        var arrastrando = false;
        var pellizcoAnterior = null;
        var toquePendiente = null;
        var umbralToque = 8;
        var intervaloDobleToque = 285;

        function medirPellizco() {
          if (punteros.size !== 2) return null;
          var par = punteros.values();
          var a = par.next().value;
          var b = par.next().value;
          return {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            distancia: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)),
            angulo: Math.atan2(b.y - a.y, b.x - a.x),
          };
        }

        function cancelarToquePendiente() {
          if (!toquePendiente) return;
          clearTimeout(toquePendiente.temporizador);
          toquePendiente = null;
        }

        function tomarControlDeCamara() {
          cancelarToquePendiente();
          if (!animandoVuelo) return;
          Object.assign(goalSpherical, spherical);
          camGoalTarget.copy(camTarget);
          animandoVuelo = false;
        }

        function limitarObjetivo() {
          camGoalTarget.x = THREE.MathUtils.clamp(camGoalTarget.x, -30, 30);
          camGoalTarget.z = THREE.MathUtils.clamp(camGoalTarget.z, -32, voxeles ? bordeSur : 28);
        }

        function desplazarCamara(dx, dy) {
          var escala = 2 * spherical.radius * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
            / Math.max(1, lienzo.clientHeight);
          var lateral = -dx * escala;
          var longitudinal = dy * escala;
          var seno = Math.sin(spherical.theta);
          var coseno = Math.cos(spherical.theta);
          camGoalTarget.x += lateral * coseno - longitudinal * seno;
          camGoalTarget.z -= lateral * seno + longitudinal * coseno;
          limitarObjetivo();
        }

        function orbitarCamara(dx, dy, giro) {
          goalSpherical.theta -= dx * 0.0055 + giro;
          goalSpherical.phi = THREE.MathUtils.clamp(
            goalSpherical.phi - dy * 0.0055, phiMinimo, phiMaximo
          );
        }

        superficie.addEventListener('pointerdown', function (e) {
          var etiqueta = e.target.closest('.etiqueta');
          if ((e.target !== lienzo && !etiqueta) || e.button !== 0) return;
          superficie.setPointerCapture(e.pointerId);
          var punto = { x: e.clientX, y: e.clientY };
          punteros.set(e.pointerId, punto);
          if (punteros.size === 1) {
            inicio = { x: punto.x, y: punto.y, zonaId: etiqueta ? etiqueta.dataset.zonaId : null };
            toquePosible = true;
            arrastrando = false;
            return;
          }
          tomarControlDeCamara();
          toquePosible = false;
          pellizcoAnterior = medirPellizco();
        });

        superficie.addEventListener('pointermove', function (e) {
          var anterior = punteros.get(e.pointerId);
          if (!anterior) return;
          var gestoMovil = voxeles && e.pointerType !== 'mouse';
          var punto = { x: e.clientX, y: e.clientY };
          punteros.set(e.pointerId, punto);
          if (punteros.size === 1) {
            if (!arrastrando) {
              if (Math.hypot(punto.x - inicio.x, punto.y - inicio.y) < umbralToque) return;
              arrastrando = true;
              toquePosible = false;
              tomarControlDeCamara();
            }
            var dx = punto.x - anterior.x;
            var dy = punto.y - anterior.y;
            if (gestoMovil) desplazarCamara(dx, dy);
            else orbitarCamara(dx, dy, 0);
            return;
          }
          var pellizco = medirPellizco();
          if (!pellizco || !pellizcoAnterior) return;
          var factor = Math.pow(pellizcoAnterior.distancia / pellizco.distancia, 0.85);
          goalSpherical.radius = THREE.MathUtils.clamp(
            goalSpherical.radius * factor, radioMinimo, radioMaximo
          );
          var desplazamientoX = pellizco.x - pellizcoAnterior.x;
          var desplazamientoY = pellizco.y - pellizcoAnterior.y;
          if (gestoMovil) {
            var delta = pellizco.angulo - pellizcoAnterior.angulo;
            var giro = Math.min(pellizco.distancia, pellizcoAnterior.distancia) > 19
              ? Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.8
              : 0;
            orbitarCamara(-desplazamientoX, desplazamientoY, -giro);
          } else {
            desplazarCamara(desplazamientoX, desplazamientoY);
          }
          pellizcoAnterior = pellizco;
        });

        function soltarPuntero(e) {
          if (!punteros.has(e.pointerId)) return;
          var seleccionar = e.type === 'pointerup' && toquePosible && punteros.size === 1
            && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < umbralToque;
          punteros.delete(e.pointerId);
          toquePosible = false;
          pellizcoAnterior = medirPellizco();
          if (punteros.size === 1) {
            inicio = punteros.values().next().value;
            arrastrando = false;
          } else if (seleccionar) {
            procesarToque(inicio, e.pointerType);
          }
        }
        superficie.addEventListener('pointerup', soltarPuntero);
        superficie.addEventListener('pointercancel', soltarPuntero);
        superficie.addEventListener('lostpointercapture', soltarPuntero);
        lienzo.addEventListener('wheel', function (e) {
          e.preventDefault();
          tomarControlDeCamara();
          goalSpherical.radius = THREE.MathUtils.clamp(
            goalSpherical.radius * Math.exp(e.deltaY * 0.001), radioMinimo, radioMaximo
          );
        }, { passive: false });

        var raycaster = new THREE.Raycaster();
        var ndc = new THREE.Vector2();
        var planoObjetivo = new THREE.Plane(new THREE.Vector3(0, 1, 0));
        var puntoEnPlano = new THREE.Vector3();

        function impactoEnZona(toque) {
          var rect = lienzo.getBoundingClientRect();
          ndc.x = ((toque.x - rect.left) / rect.width) * 2 - 1;
          ndc.y = 1 - ((toque.y - rect.top) / rect.height) * 2;
          raycaster.setFromCamera(ndc, camera);
          var visibles = interactivos.filter(function (malla) {
            var datos = malla.userData;
            var nivel = datos.nivel || mapaZonas[datos.zonaId].zona.nivel;
            return malla.parent.visible && (nivelActivo === 'completo' || nivel === nivelActivo);
          });
          var impactos = raycaster.intersectObjects(visibles, false);
          for (var i = 0; i < impactos.length; i++) {
            var impacto = impactos[i];
            var datos = impacto.object.userData;
            var zonaInstancia = datos.zonasPorInstancia && datos.zonasPorInstancia[impacto.instanceId];
            var zonaId = datos.zonaId || (zonaInstancia && zonaInstancia.id);
            if (zonaId) return { zonaId: zonaId, punto: impacto.point };
          }
          return null;
        }

        function centrarToque(zonaId, impacto) {
          planoObjetivo.constant = -camTarget.y;
          var punto = impacto && impacto.zonaId === zonaId
            ? impacto.punto
            : zonaId
              ? new THREE.Vector3().fromArray(
                  (interiorVoxeles ? mapaZonas[zonaId].zona.camaraInterior : mapaZonas[zonaId].zona.camara).target
                )
              : raycaster.ray.intersectPlane(planoObjetivo, puntoEnPlano);
          tomarControlDeCamara();
          if (punto) {
            camGoalTarget.copy(punto);
            limitarObjetivo();
          }
          goalSpherical.radius = Math.max(radioMinimo, goalSpherical.radius * 0.65);
          animandoVuelo = true;
          if (zonaId) seleccionarZona(zonaId, true, false);
        }

        function confirmarToquePendiente() {
          var pendiente = toquePendiente;
          cancelarToquePendiente();
          if (pendiente && pendiente.zonaId) seleccionarZona(pendiente.zonaId, true, false);
        }

        function procesarToque(toque, tipoPuntero) {
          var impacto = impactoEnZona(toque);
          var zonaId = toque.zonaId || (impacto && impacto.zonaId);
          if (tipoPuntero === 'mouse') {
            if (zonaId) seleccionarZona(zonaId, true);
            return;
          }
          var ahora = performance.now();
          if (toquePendiente && ahora - toquePendiente.tiempo <= intervaloDobleToque
            && Math.hypot(toque.x - toquePendiente.x, toque.y - toquePendiente.y) < 28) {
            centrarToque(zonaId, impacto);
            return;
          }
          confirmarToquePendiente();
          toquePendiente = {
            x: toque.x,
            y: toque.y,
            zonaId: zonaId,
            tiempo: ahora,
            temporizador: setTimeout(confirmarToquePendiente, intervaloDobleToque),
          };
        }

        // ===================================================================
        // ESTADO DE NIVEL, SELECCIÓN Y COMANDOS DESDE REACT NATIVE
        // ===================================================================
        var nivelActivo = 'completo';
        var zonaActivaId = null;
        var mostrarEtiquetas = true;

        function aplicarVisibilidadNivel(nivel, interior) {
          nivelActivo = nivel;
          gruposNivel.pb.visible = nivel === 'completo' || nivel === 'pb';
          gruposNivel.p1.visible = nivel === 'completo' || nivel === 'p1';
          gruposNivel.p2.visible = nivel === 'completo' || nivel === 'p2';
          if (voxeles) {
            interiorVoxeles = !!interior;
            radioMinimo = interiorVoxeles ? 1.45 : 3.2;
            radioMaximo = interiorVoxeles ? 35 : 64;
            camera.near = interiorVoxeles ? 0.09 : 0.2;
            camera.updateProjectionMatrix();
            if (nivel !== 'completo' && zonaActivaId && mapaZonas[zonaActivaId].zona.nivel !== nivel) {
              seleccionarZona(null, false, false);
            }
            voxeles.cambiarVista(nivel, interiorVoxeles);
            renderer.shadowMap.needsUpdate = true;
          }
        }

        function vistaAereaNivel(nivel) {
          aplicarVisibilidadNivel(nivel);
          var extraSur = voxeles ? accesoSur.desplazamiento : 0;
          if (nivel === 'pb') {
            sincronizarCamaraDesdeVector(
              new THREE.Vector3(-18, 22 + extraSur * 0.5, 24 + extraSur * 1.1),
              new THREE.Vector3(-1, -2.5, 3 + extraSur * 0.8)
            );
          } else if (nivel === 'p1') {
            sincronizarCamaraDesdeVector(
              new THREE.Vector3(-18, 30 + extraSur * 0.45, 30 + extraSur * 1.1),
              new THREE.Vector3(0, 0.5, 1 + extraSur * 0.7)
            );
          } else if (nivel === 'p2') {
            sincronizarCamaraDesdeVector(new THREE.Vector3(-16, 28, 25), new THREE.Vector3(0, 4.8, 2.5));
          } else {
            sincronizarCamaraDesdeVector(
              new THREE.Vector3(30, 29 + extraSur * 0.5, 36 + extraSur * 1.25),
              new THREE.Vector3(0, 1, 1.5 + extraSur * 0.7)
            );
          }
        }

        function vistaInteriorNivel(nivel, zonaId) {
          var targetZona = zonaId && mapaZonas[zonaId] ? mapaZonas[zonaId].zona : null;
          if (targetZona) {
            aplicarVisibilidadNivel(targetZona.nivel, true);
            sincronizarCamaraDesdeVector(
              new THREE.Vector3(targetZona.camaraInterior.pos[0], targetZona.camaraInterior.pos[1], targetZona.camaraInterior.pos[2]),
              new THREE.Vector3(targetZona.camaraInterior.target[0], targetZona.camaraInterior.target[1], targetZona.camaraInterior.target[2])
            );
            return;
          }
          var n = nivel === 'completo' ? 'p1' : nivel;
          aplicarVisibilidadNivel(n, true);
          if (n === 'pb') {
            sincronizarCamaraDesdeVector(new THREE.Vector3(6.5, -1.1, 8.0), new THREE.Vector3(-5.0, -2.1, 2.0));
          } else if (n === 'p2') {
            sincronizarCamaraDesdeVector(new THREE.Vector3(6.0, 5.6, 8.5), new THREE.Vector3(-2.5, 4.9, -1.0));
          } else {
            sincronizarCamaraDesdeVector(new THREE.Vector3(-5.5, 1.8, 12.0), new THREE.Vector3(-4.0, 1.1, 1.5));
          }
        }

        function seleccionarZona(zonaId, notificarRN, moverCamara) {
          if (zonaActivaId && mapaZonas[zonaActivaId]) {
            var prev = mapaZonas[zonaActivaId];
            prev.material.emissive.setHex(0x000000);
            prev.material.emissiveIntensity = 0;
            if (elementosEtiqueta[zonaActivaId]) elementosEtiqueta[zonaActivaId].classList.remove('activa');
          }
          zonaActivaId = zonaId;
          if (zonaId && mapaZonas[zonaId]) {
            var cur = mapaZonas[zonaId];
            cur.material.emissive.set(PRIMARIO);
            cur.material.emissiveIntensity = 0.45;
            if (elementosEtiqueta[zonaId]) elementosEtiqueta[zonaId].classList.add('activa');
            if (moverCamara !== false) {
              var vista = interiorVoxeles ? cur.zona.camaraInterior : cur.zona.camara;
              sincronizarCamaraDesdeVector(
                new THREE.Vector3().fromArray(vista.pos),
                new THREE.Vector3().fromArray(vista.target)
              );
            }
          }
          if (notificarRN) {
            enviarRN({
              tipo: 'seleccionar', zonaId: zonaId, moverCamara: moverCamara !== false && !interiorVoxeles,
            });
          }
        }

        var capaRuta;
        var formasRuta;
        var materialesRuta;

        function limpiarRuta() {
          if (capaRuta) capaRuta.clear();
        }

        function dibujarRuta(tramos, paso) {
          var activo = tramos[paso];
          if (!voxeles || !activo || !activo.puntos.length) return;
          limpiarRuta();
          if (!capaRuta) {
            capaRuta = new THREE.Group();
            scene.add(capaRuta);
            formasRuta = {
              linea: new THREE.CylinderGeometry(1, 1, 1, 8),
              flecha: new THREE.ConeGeometry(0.22, 0.52, 5),
              punto: new THREE.SphereGeometry(0.25, 12, 8),
            };
            materialesRuta = {
              activa: new THREE.MeshBasicMaterial({ color: '#14D88E', depthTest: false }),
              restante: new THREE.MeshBasicMaterial({ color: '#468CCA', transparent: true, opacity: 0.68, depthTest: false }),
              inicio: new THREE.MeshBasicMaterial({ color: '#F5BC4A', depthTest: false }),
            };
          }

          function marca(xyz, forma, material) {
            var mesh = new THREE.Mesh(formasRuta[forma], material);
            mesh.position.fromArray(xyz);
            mesh.position.y += 0.17;
            mesh.renderOrder = material === materialesRuta.restante ? 3 : 4;
            capaRuta.add(mesh);
            return mesh;
          }

          var eje = new THREE.Vector3(0, 1, 0);
          var direccion = new THREE.Vector3();
          tramos.forEach(function (tramo, indice) {
            if (indice !== paso && (tramo.nivel !== activo.nivel || tramo.nivelLlegada !== activo.nivel)) return;
            var material = indice === paso ? materialesRuta.activa : materialesRuta.restante;
            for (var i = 1; i < tramo.puntos.length; i++) {
              var a = tramo.puntos[i - 1];
              var b = tramo.puntos[i];
              direccion.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
              var distancia = direccion.length();
              if (distancia < 0.03) continue;
              var mitad = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
              var linea = marca(mitad, 'linea', material);
              var grosor = indice === paso ? 0.105 : 0.065;
              linea.scale.set(grosor, distancia, grosor);
              linea.quaternion.setFromUnitVectors(eje, direccion.normalize());
              if (indice === paso && distancia > 1.05) {
                marca(mitad, 'flecha', materialesRuta.inicio).quaternion.copy(linea.quaternion);
              }
            }
          });
          if (activo.puntos.length > 1) marca(activo.puntos[0], 'punto', materialesRuta.inicio);
          var llegada = activo.puntos[activo.puntos.length - 1];
          marca(llegada, 'punto', materialesRuta.activa);
          seleccionarZona(null, false, false);
          aplicarVisibilidadNivel(activo.nivel, true);
          var limites = new THREE.Box3().setFromPoints(activo.puntos.map(function (punto) {
            return new THREE.Vector3().fromArray(punto);
          }));
          var centro = limites.getCenter(new THREE.Vector3());
          var escala = Math.min(18, Math.max(5, limites.getSize(new THREE.Vector3()).length() * 0.68));
          sincronizarCamaraDesdeVector(
            centro.clone().add(new THREE.Vector3(0.63, 1.18, 0.92).multiplyScalar(escala)),
            centro
          );
        }

        window.__maquetaCmd = function (cmd) {
          if (!cmd || !cmd.tipo) return;
          cancelarToquePendiente();
          if (cmd.tipo === 'ruta') {
            dibujarRuta(cmd.tramos, cmd.paso);
          } else if (cmd.tipo === 'limpiar-ruta') {
            limpiarRuta();
          } else if (cmd.tipo === 'nivel') {
            vistaAereaNivel(cmd.nivel || 'completo');
          } else if (cmd.tipo === 'aerea') {
            vistaAereaNivel(cmd.nivel || nivelActivo);
          } else if (cmd.tipo === 'interior') {
            var zonaInterior = voxeles && cmd.zonaId === null ? null : cmd.zonaId || zonaActivaId;
            vistaInteriorNivel(cmd.nivel || nivelActivo, zonaInterior);
          } else if (cmd.tipo === 'enfocar') {
            if (cmd.nivel && !cmd.interior) aplicarVisibilidadNivel(cmd.nivel);
            if (cmd.interior && cmd.zonaId && mapaZonas[cmd.zonaId]) {
              seleccionarZona(cmd.zonaId, false, false);
              vistaInteriorNivel(cmd.nivel || mapaZonas[cmd.zonaId].zona.nivel, cmd.zonaId);
            } else {
              seleccionarZona(cmd.zonaId, false);
            }
          } else if (cmd.tipo === 'etiquetas') {
            mostrarEtiquetas = !!cmd.mostrar;
            capaEtiquetas.style.display = mostrarEtiquetas ? 'block' : 'none';
          }
        };

        // Proyección de etiquetas HTML 2D sobre la escena 3D
        var proj = new THREE.Vector3();
        function actualizarEtiquetas() {
          if (!mostrarEtiquetas) return;
          var w = window.innerWidth;
          var h = window.innerHeight;
          for (var i = 0; i < zonasConEtiqueta.length; i++) {
            var z = zonasConEtiqueta[i];
            var el = elementosEtiqueta[z.id];
            var visiblePorNivel = nivelActivo === 'completo'
              ? (z.esPrincipal && (z.nivel === 'p1' || z.id === 'pb-areas-verdes' || z.id === 'pb-estacionamiento' || z.id === 'p2-servicios-escolares' || z.id === 'p2-lab-computo-1' || z.id === 'p2-direccion')) || z.id === zonaActivaId
              : z.nivel === nivelActivo;

            if (voxeles && nivelActivo === 'completo'
              && (z.id === 'pb-caseta-vigilancia' || z.id === 'p1-caseta-vigilancia')) {
              visiblePorNivel = true;
            }
            if (!visiblePorNivel) {
              el.style.display = 'none';
              continue;
            }
            var datosZona = mapaZonas[z.id];
            var punto = interiorVoxeles && datosZona.labelInterior ? datosZona.labelInterior : datosZona.labelPos;
            var distanciaEtiquetas = Math.max(5, spherical.radius * 1.4);
            if (interiorVoxeles && z.id !== zonaActivaId && camTarget.distanceToSquared(punto) > distanciaEtiquetas * distanciaEtiquetas) {
              el.style.display = 'none';
              continue;
            }
            proj.copy(punto).project(camera);
            if (proj.z < -1 || proj.z > 1) {
              el.style.display = 'none';
              continue;
            }
            var sx = (proj.x * 0.5 + 0.5) * w;
            var sy = (-proj.y * 0.5 + 0.5) * h;
            if (sx < -40 || sx > w + 40 || sy < 20 || sy > h - 40) {
              el.style.display = 'none';
              continue;
            }
            el.style.display = 'inline-flex';
            el.style.left = sx.toFixed(1) + 'px';
            el.style.top = sy.toFixed(1) + 'px';
          }
        }

        // Bucle principal
        var reloj = new THREE.Clock();
        function animar() {
          requestAnimationFrame(animar);
          var dt = Math.min(reloj.getDelta(), 0.05);
          var factor = 1 - Math.exp(-dt * (animandoVuelo ? 6 : 15));

          spherical.theta += (goalSpherical.theta - spherical.theta) * factor;
          spherical.phi += (goalSpherical.phi - spherical.phi) * factor;
          spherical.radius += (goalSpherical.radius - spherical.radius) * factor;
          camTarget.lerp(camGoalTarget, factor);

          if (
            Math.abs(goalSpherical.radius - spherical.radius) < 0.08 &&
            Math.abs(goalSpherical.theta - spherical.theta) < 0.01 &&
            Math.abs(goalSpherical.phi - spherical.phi) < 0.01 &&
            camTarget.distanceTo(camGoalTarget) < 0.08
          ) {
            animandoVuelo = false;
          }

          aplicarCamaraInmediata();
          renderer.render(scene, camera);
          actualizarEtiquetas();
        }

        window.addEventListener('resize', function () {
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        });

        var enfoque = ${enfoqueJson};
        vistaAereaNivel(enfoque ? enfoque.nivel : 'completo');
        if (enfoque && enfoque.zonaId) seleccionarZona(enfoque.zonaId, false);
        estadoEl.classList.add('oculto');
        enviarRN({ tipo: 'listo' });
        animar();
      }

      iniciarSiListo();
    })();
  </script>
</body>
</html>`;
}

export function generarHtmlVisorAR3D(opciones: {
  nombre: string;
  subtitulo: string;
  modeloUrl: string | null;
  escala: number;
  colorPrimario: string;
}): string {
  const nombreEsc = escaparHtml(opciones.nombre);
  const subtituloEsc = escaparHtml(opciones.subtitulo);
  const primarioEsc = escaparHtml(opciones.colorPrimario);
  const escalaSegura =
    Number.isFinite(opciones.escala) && opciones.escala > 0 ? opciones.escala : 1;
  const escalaStr = `${escalaSegura} ${escalaSegura} ${escalaSegura}`;
  const modeloEsc = opciones.modeloUrl ? escaparHtml(opciones.modeloUrl) : '';

  if (opciones.modeloUrl) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>AR - ${nombreEsc}</title>
  <script id="motor-modelo" type="module" src="${SCRIPT_MODEL_VIEWER}"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #F7F5F6; font-family: system-ui, -apple-system, sans-serif; }
    model-viewer {
      width: 100%;
      height: 100%;
      background: radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EAE3E6 100%);
      --poster-color: #F7F5F6;
    }
    .boton-ar {
      position: absolute;
      top: 16px;
      right: 16px;
      background: ${primarioEsc};
      color: #FFFFFF;
      border: none;
      border-radius: 999px;
      padding: 11px 18px;
      font-size: 14px;
      font-weight: 700;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
      cursor: pointer;
    }
    .aviso-carga {
      position: absolute;
      top: 16px;
      left: 16px;
      background: rgba(255, 255, 255, 0.92);
      color: #1D1B1C;
      border-radius: 999px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
    }
    .oculto { display: none; }
    @media (max-width: 380px) {
      .boton-ar { top: 8px; right: 8px; min-height: 44px; max-width: calc(100% - 16px); padding: 8px 12px; font-size: 12px; }
      .aviso-carga { top: 8px; left: 8px; max-width: calc(100% - 16px); padding: 6px 10px; font-size: 11px; }
    }
  </style>
</head>
<body>
  <div id="aviso" class="aviso-carga">Cargando modelo 3D…</div>
  <model-viewer
    id="visor"
    src="${modeloEsc}"
    alt="Modelo 3D de ${nombreEsc}"
    ar
    ar-modes="scene-viewer webxr quick-look"
    ar-scale="auto"
    scale="${escalaStr}"
    camera-controls
    auto-rotate
    shadow-intensity="1"
    exposure="1"
  >
    <button slot="ar-button" class="boton-ar">Ver en mi espacio (AR)</button>
  </model-viewer>

  <script>
    (function () {
      var visor = document.getElementById('visor');
      var aviso = document.getElementById('aviso');
      visor.addEventListener('load', function () {
        aviso.classList.add('oculto');
      });
      function usarRespaldo() {
        aviso.textContent = 'No se pudo cargar el modelo 3D.';
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'error-modelo' }));
        }
      }
      visor.addEventListener('error', usarRespaldo);
      document.getElementById('motor-modelo').addEventListener('error', usarRespaldo);
    })();
  </script>
</body>
</html>`;
  }

  // Vista 3D representativa de respaldo en Three.js cuando el lugar aún no tiene .glb
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Vista 3D - ${nombreEsc}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: radial-gradient(circle at 50% 35%, #FFFFFF 0%, #E7DFE3 100%); font-family: system-ui, -apple-system, sans-serif; }
    #lienzo { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; }
    #insignia {
      position: absolute;
      top: 14px;
      left: 14px;
      right: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
    }
    .pildora {
      background: rgba(255, 255, 255, 0.92);
      color: #1D1B1C;
      border-radius: 999px;
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid rgba(116, 33, 67, 0.24);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }
    #fallback {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
      color: #1D1B1C;
      font-weight: 600;
    }
    .oculto { display: none !important; }
    @media (max-width: 380px) {
      #insignia { top: 8px; left: 8px; right: 8px; justify-content: flex-start; flex-wrap: wrap; gap: 4px; }
      .pildora { max-width: 100%; padding: 4px 7px; font-size: 10px; overflow-wrap: anywhere; }
      #fallback { padding: 16px; font-size: 12px; }
    }
  </style>
</head>
<body>
  <canvas id="lienzo"></canvas>
  <div id="insignia">
    <span class="pildora">Vista 3D interactiva · ${subtituloEsc || 'Campus UPIIT'}</span>
    <span class="pildora">Arrastra para rotar</span>
  </div>
  <div id="fallback">Preparando vista 3D representativa…</div>

  <script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>
  <script>
    (function () {
      function iniciar() {
        if (!window.THREE) {
          document.getElementById('fallback').textContent = 'Vista de ficha flotante activa (sin conexión para cargar 3D).';
          return;
        }
        var THREE = window.THREE;
        var lienzo = document.getElementById('lienzo');
        var renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.set(0, 2.8, 6.2);
        camera.lookAt(0, 0.7, 0);

        scene.add(new THREE.HemisphereLight('#FFFFFF', '#91848A', 1.05));
        var dir = new THREE.DirectionalLight('#FFF7EE', 1.1);
        dir.position.set(5, 8, 6);
        scene.add(dir);

        // Pabellón arquitectónico representativo con colores institucionales
        var grupo = new THREE.Group();
        var matGuinda = new THREE.MeshStandardMaterial({ color: '${primarioEsc}', roughness: 0.42, metalness: 0.15 });
        var matPiedra = new THREE.MeshStandardMaterial({ color: '#F5F2F3', roughness: 0.78 });
        var matVidrio = new THREE.MeshStandardMaterial({ color: '#6BB0D6', transparent: true, opacity: 0.58, roughness: 0.15 });

        var base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.25, 0.28, 36), matPiedra);
        base.position.y = -0.14;
        grupo.add(base);

        var aro = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.045, 12, 48), matGuinda);
        aro.rotation.x = Math.PI / 2;
        aro.position.y = 0.02;
        grupo.add(aro);

        var bloque = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.8), matPiedra);
        bloque.position.y = 0.68;
        grupo.add(bloque);

        var cenefa = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.28, 1.96), matGuinda);
        cenefa.position.y = 1.44;
        grupo.add(cenefa);

        var atrio = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 2.02), matVidrio);
        atrio.position.y = 0.6;
        grupo.add(atrio);

        var pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), matGuinda);
        pin.position.y = 2.18;
        grupo.add(pin);

        scene.add(grupo);

        var rotY = 0.5;
        var rotX = 0.15;
        var arrastrando = false;
        var prev = { x: 0, y: 0 };

        lienzo.addEventListener('pointerdown', function (e) {
          arrastrando = true;
          prev = { x: e.clientX, y: e.clientY };
        });
        lienzo.addEventListener('pointermove', function (e) {
          if (!arrastrando) return;
          rotY += (e.clientX - prev.x) * 0.012;
          rotX = Math.min(Math.max(rotX + (e.clientY - prev.y) * 0.008, -0.35), 0.75);
          prev = { x: e.clientX, y: e.clientY };
        });
        window.addEventListener('pointerup', function () { arrastrando = false; });

        document.getElementById('fallback').classList.add('oculto');

        function loop() {
          requestAnimationFrame(loop);
          if (!arrastrando) rotY += 0.006;
          grupo.rotation.y = rotY;
          grupo.rotation.x = rotX;
          pin.position.y = 2.18 + Math.sin(Date.now() * 0.003) * 0.09;
          renderer.render(scene, camera);
        }
        window.addEventListener('resize', function () {
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        });
        loop();
      }
      iniciar();
    })();
  </script>
</body>
</html>`;
}
