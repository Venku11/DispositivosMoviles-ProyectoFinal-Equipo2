// Este código se ejecuta dentro del documento del WebView. Recibe el motor que
// ya carga el recorrido y genera localmente todas las texturas y el mobiliario.
export const CODIGO_MAQUETA_VOXELES = String.raw`
function crearMaquetaVoxeles(THREE, escena, niveles, interactivos) {
  function textura(colores, cuadricula, divisiones) {
    var lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 64;
    var ctx = lienzo.getContext('2d');
    var lado = 64 / divisiones;
    for (var fila = 0; fila < divisiones; fila++) {
      for (var col = 0; col < divisiones; col++) {
        var indice = (fila * 11 + col * 7 + (fila ^ col) * 3) % colores.length;
        ctx.fillStyle = colores[indice];
        ctx.fillRect(col * lado, fila * lado, lado, lado);
      }
    }
    if (cuadricula) {
      ctx.fillStyle = cuadricula;
      for (var i = 0; i < 64; i += lado) {
        ctx.fillRect(i, 0, 1, 64);
        ctx.fillRect(0, i, 64, 1);
      }
    }
    var mapa = new THREE.CanvasTexture(lienzo);
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.magFilter = THREE.NearestFilter;
    mapa.encoding = THREE.sRGBEncoding;
    return mapa;
  }

  var texturas = {
    cesped: textura(['#769752', '#87A45F', '#789B57', '#93AE67', '#6E914B', '#80A15D'], null, 8),
    pavimento: textura(['#9AA9AC', '#A5B1B1', '#A0ACAD', '#92A1A5'], '#7A8B91', 4),
    loseta: textura(['#FAF8EF', '#F2EFE4', '#F8F5EB'], '#DBD9D1', 4),
    sanitario: textura(['#E9F2F1', '#E1EEEB', '#F6FAF9'], '#B7CBC9', 8),
    madera: textura(['#E8CA9E', '#DEBB8C', '#E9CBA5', '#DCB789'], '#C7A77D', 4),
  };

  function material(color, mapa) {
    return new THREE.MeshStandardMaterial({ color: color, map: mapa || null, roughness: 0.92 });
  }

  var materiales = {
    muro: material('#AA8E79'),
    corte: material('#8F7463'),
    fachada: material('#627680'),
    fachadaCorte: material('#526873'),
    marco: material('#567982'),
    ventana: material('#A8D2D8'),
    blanco: material('#F2F3EC'),
    basalto: material('#465A60'),
    madera: material('#B98755'),
    silla: material('#407D80'),
    acento: material('#843D55'),
    amarillo: material('#F1D58A'),
    acero: material('#8DA3A7'),
    pantalla: material('#192E37'),
    pantallaLuz: material('#689DAA'),
    pizarron: material('#325B50'),
    vegetacion: material('#719452'),
    hojas: material('#92B266'),
    caja: material('#C79861'),
    limo: material('#B9B1A1'),
    rampaPeatonal: material('#F6DFAF', texturas.loseta),
    bordePeatonal: material('#475861'),
    huellaPeatonal: material('#F5DBAA'),
    rampaVehicular: material('#8F9EA1', texturas.pavimento),
    gradaClara: material('#D9BA94'),
    gradaOscura: material('#B08C72'),
  };
  materiales.cubierta = new THREE.MeshStandardMaterial({
    color: '#9ACDCB', transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.24,
  });

  var grupos = {};
  Object.keys(niveles).forEach(function (nivel) {
    var altos = new THREE.Group();
    var cortes = new THREE.Group();
    niveles[nivel].add(altos, cortes);
    grupos[nivel] = { altos: altos, cortes: cortes };
  });

  var conectores = [];
  var lotes = new Map();
  var cubo = new THREE.BoxGeometry(1, 1, 1);
  function bloque(grupo, material, zona, x, y, z, w, h, d) {
    if (!lotes.has(grupo)) lotes.set(grupo, new Map());
    var porMaterial = lotes.get(grupo);
    if (!porMaterial.has(material)) porMaterial.set(material, []);
    porMaterial.get(material).push({ zona: zona, x: x, y: y, z: z, w: w, h: h, d: d });
  }

  function construirBloques() {
    // Una llamada de dibujo por material y grupo. El índice permite identificar
    // la habitación propietaria de cada mueble o módulo tocado.
    var matriz = new THREE.Matrix4();
    lotes.forEach(function (porMaterial, grupo) {
      porMaterial.forEach(function (piezas, material) {
        var malla = new THREE.InstancedMesh(cubo, material, piezas.length);
        malla.frustumCulled = false;
        malla.castShadow = !material.transparent;
        malla.receiveShadow = true;
        var zonas = piezas.map(function (pieza, indice) {
          matriz.makeScale(pieza.w, pieza.h, pieza.d);
          matriz.setPosition(pieza.x, pieza.y, pieza.z);
          malla.setMatrixAt(indice, matriz);
          return pieza.zona;
        });
        malla.instanceMatrix.needsUpdate = true;
        var primeraZona = zonas.find(Boolean);
        if (primeraZona) {
          malla.userData.zonasPorInstancia = zonas;
          malla.userData.nivel = primeraZona.nivel;
          interactivos.push(malla);
        }
        grupo.add(malla);
      });
    });
    lotes.clear();
  }

  function losa(grupo, x, y, z, w, d, grosor, tipo, color, celdasPorMetro, caraCompartida) {
    var geometria = new THREE.BoxGeometry(w, grosor, d);
    var uv = geometria.attributes.uv;
    var normal = geometria.attributes.normal;
    // La cara superior conserva el mismo tamaño de loseta en todos los espacios.
    for (var i = 0; i < uv.count; i++) {
      if (normal.getY(i) > 0.5) {
        uv.setXY(i, uv.getX(i) * w * celdasPorMetro, uv.getY(i) * d * celdasPorMetro);
      }
    }
    // Separa la cara superior y une las otras cinco en un solo grupo de dibujo.
    var superior = geometria.groups[2];
    var indices = geometria.index.array;
    var caraSuperior = indices.slice(superior.start, superior.start + superior.count);
    indices.copyWithin(superior.start, superior.start + superior.count);
    indices.set(caraSuperior, indices.length - superior.count);
    geometria.clearGroups();
    geometria.addGroup(0, indices.length - superior.count, 0);
    geometria.addGroup(indices.length - superior.count, superior.count, 1);
    var cara = caraCompartida || material(color, texturas[tipo]);
    var piso = new THREE.Mesh(geometria, [materiales.limo, cara]);
    piso.position.set(x, y - grosor / 2, z);
    piso.receiveShadow = true;
    grupo.add(piso);
    return piso;
  }

  function plataforma(bordeSur) {
    var bordeNorte = -28;
    var centro = (bordeNorte + bordeSur) / 2;
    var fondo = bordeSur - bordeNorte;
    losa(escena, 0, -3.34, centro, 62, fondo, 0.55, 'pavimento', '#8E9B86', 0.25);
    bloque(escena, materiales.basalto, null, 0, -3.99, centro, 62.5, 0.23, fondo + 0.5);
  }

  function fachadaPrincipal(puertas) {
    var gruposPiso = grupos.p1;
    var muroBase = -0.45;
    var cima = 2.8;

    function panel(orientacion, fijo, desde, hasta, base, altura, acabado, grupo) {
      if (hasta <= desde) return;
      var medio = (desde + hasta) / 2;
      var horizontal = orientacion === 'x';
      bloque(grupo, acabado, null, horizontal ? medio : fijo, base + altura / 2, horizontal ? fijo : medio,
        horizontal ? hasta - desde : 0.22, altura, horizontal ? 0.22 : hasta - desde);
    }

    function muro(orientacion, fijo, desde, hasta) {
      panel(orientacion, fijo, desde, hasta, muroBase, cima - muroBase, materiales.fachada, gruposPiso.altos);
      panel(orientacion, fijo, desde, hasta, muroBase, 0.93, materiales.fachadaCorte, gruposPiso.cortes);
    }

    function frente(z, desde, hasta, accesos) {
      var cursor = desde;
      accesos.forEach(function (acceso) {
        var izquierda = acceso.x - acceso.ancho / 2;
        var derecha = acceso.x + acceso.ancho / 2;
        muro('x', z, cursor, izquierda);
        panel('x', z, izquierda, derecha, acceso.piso + 2.09, cima - acceso.piso - 2.09,
          materiales.fachada, gruposPiso.altos);
        panel('x', z, izquierda - 0.06, derecha + 0.06, acceso.piso + 2.01, 0.10,
          materiales.huellaPeatonal, gruposPiso.altos);
        cursor = derecha;
      });
      muro('x', z, cursor, hasta);
    }

    frente(puertas.banos.z, -12.5, 12.5, [puertas.aulas, puertas.banos]);
    frente(puertas.lobby.z, -12.5, 6.68, [puertas.lobby]);
    muro('z', -12.5, puertas.banos.z, puertas.lobby.z);
    muro('z', 12.5, puertas.banos.z, 10.29);
    // El volumen sureste contiene la galería interior y el caracol del Auditorio.
    muro('x', 10.29, 12.5, 13.42);
    muro('z', 13.42, 10.29, 14.8);
    muro('x', 14.8, 6.68, 13.42);
    muro('z', 6.68, puertas.lobby.z, 14.8);
  }

  function conectar(desde, hasta) {
    var tramo = new THREE.Group();
    escena.add(tramo);
    conectores.push({ tramo: tramo, desde: desde, hasta: hasta });
    return tramo;
  }

  function rampa(nivel, puntos, ancho, vehicular) {
    var acumulado = 0;
    var secciones = puntos.map(function (punto, i) {
      var anterior = puntos[Math.max(0, i - 1)];
      var siguiente = puntos[Math.min(puntos.length - 1, i + 1)];
      var entrada = new THREE.Vector2(anterior[2] - punto[2], punto[0] - anterior[0]);
      var salida = new THREE.Vector2(punto[2] - siguiente[2], siguiente[0] - punto[0]);
      acumulado += entrada.length();
      if (i === 0) entrada.copy(salida);
      if (i === puntos.length - 1) salida.copy(entrada);
      entrada.normalize();
      salida.normalize();
      var normal = entrada.add(salida).normalize();
      var factor = ancho / 2 / Math.max(0.5, normal.dot(salida));
      return { punto: punto, x: normal.x * factor, z: normal.y * factor, metros: acumulado };
    });

    function cinta(ladoA, ladoB, subida, material) {
      var posiciones = [];
      var uv = [];
      var caras = [];
      secciones.forEach(function (seccion, i) {
        [ladoA, ladoB].forEach(function (lado, ladoIndex) {
          var punto = seccion.punto;
          posiciones.push(punto[0] + lado * seccion.x, punto[1] + subida, punto[2] + lado * seccion.z);
          uv.push(ladoIndex * ancho / 3, seccion.metros / 3);
        });
        if (i > 0) {
          var base = (i - 1) * 2;
          caras.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      });
      var geometria = new THREE.BufferGeometry();
      geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
      geometria.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometria.setIndex(caras);
      geometria.computeVertexNormals();
      var malla = new THREE.Mesh(geometria, material);
      malla.receiveShadow = true;
      niveles[nivel].add(malla);
    }

    cinta(1, -1, 0, vehicular ? materiales.rampaVehicular : materiales.rampaPeatonal);
    var borde = vehicular ? materiales.muro : materiales.bordePeatonal;
    cinta(1, 0.9, 0.018, borde);
    cinta(-0.9, -1, 0.018, borde);
    if (vehicular) cinta(0.022, -0.022, 0.022, materiales.amarillo);
  }

  function descanso(desde, hasta, x, y, z, ancho, fondo) {
    bloque(conectar(desde, hasta), materiales.acero, null, x, y - 0.08, z, ancho, 0.16, fondo);
  }

  function escalera(desde, hasta, x1, y1, z1, x2, y2, z2, ancho, pasos, pasamanos, accesoPeatonal) {
    var tramo = conectar(desde, hasta);
    var dx = (x2 - x1) / pasos;
    var dz = (z2 - z1) / pasos;
    var subida = (y2 - y1) / pasos;
    var porX = Math.abs(dx) > Math.abs(dz);
    var fondo = Math.abs(porX ? dx : dz) + 0.015;
    for (var i = 0; i < pasos; i++) {
      var x = x1 + dx * (i + 0.5);
      var z = z1 + dz * (i + 0.5);
      var y = y1 + subida * (i + 1);
      bloque(tramo, materiales.basalto, null, x, y - subida / 2, z,
        porX ? fondo : ancho, subida + 0.02, porX ? ancho : fondo);
      bloque(tramo, accesoPeatonal ? materiales.huellaPeatonal : materiales.acero, null, x, y + 0.015, z,
        porX ? fondo : ancho, 0.05, porX ? ancho : fondo);
    }
    if (pasamanos) {
      var eje = new THREE.Vector3(1, 0, 0);
      var sentido = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1);
      var longitud = sentido.length();
      [-1, 1].forEach(function (lado) {
        var lateralX = porX ? 0 : lado * ancho * 0.49;
        var lateralZ = porX ? lado * ancho * 0.49 : 0;
        var barra = new THREE.Mesh(new THREE.BoxGeometry(longitud, 0.08, 0.09), materiales.marco);
        barra.quaternion.setFromUnitVectors(eje, sentido.clone().normalize());
        barra.position.set((x1 + x2) / 2 + lateralX, (y1 + y2) / 2 + 0.78, (z1 + z2) / 2 + lateralZ);
        barra.castShadow = true;
        tramo.add(barra);
        for (var i = 0; i <= 4; i++) {
          var t = i / 4;
          bloque(tramo, materiales.marco, null, x1 + (x2 - x1) * t + lateralX,
            y1 + (y2 - y1) * t + 0.39, z1 + (z2 - z1) * t + lateralZ, 0.08, 0.8, 0.08);
        }
      });
    }
  }

  function barandal(x1, z1, x2, z2, nivel, cota) {
    var aLoAncho = z1 === z2;
    var distancia = Math.hypot(x2 - x1, z2 - z1);
    var piso = niveles[nivel || 'p2'];
    var suelo = cota === undefined ? 3.8 : cota;
    [suelo + 0.39, suelo + 0.94].forEach(function (y) {
      bloque(piso, materiales.marco, null, (x1 + x2) / 2, y, (z1 + z2) / 2,
        aLoAncho ? distancia : 0.09, 0.08, aLoAncho ? 0.09 : distancia);
    });
    var tramos = Math.ceil(distancia / 0.94);
    for (var i = 0; i <= tramos; i++) {
      var t = i / tramos;
      bloque(piso, materiales.marco, null, x1 + (x2 - x1) * t, suelo + 0.47, z1 + (z2 - z1) * t, 0.11, 0.96, 0.11);
    }
  }

  function cupulaDomo(alturaTecho) {
    var geometria = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2);
    geometria.scale(3.85, 1.52, 3.55);
    var vidrio = new THREE.Mesh(geometria, materiales.cubierta);
    vidrio.position.set(-5.54, alturaTecho, 4.48);
    var marcos = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometria, 10),
      new THREE.LineBasicMaterial({ color: '#43747A', transparent: true, opacity: 0.75 })
    );
    marcos.position.copy(vidrio.position);
    grupos.p2.altos.add(vidrio, marcos);
    var altoSoporte = alturaTecho - 3.8;
    [[-9.37, 4.48], [-1.71, 4.48], [-5.54, 0.95], [-5.54, 8.01]].forEach(function (punto) {
      bloque(grupos.p2.altos, materiales.marco, null, punto[0], 3.8 + altoSoporte / 2, punto[1],
        0.13, altoSoporte, 0.13);
    });
  }

  function cambiarVista(nivel, interior) {
    Object.keys(grupos).forEach(function (id) {
      grupos[id].altos.visible = !interior;
      grupos[id].cortes.visible = interior;
    });
    conectores.forEach(function (conexion) {
      conexion.tramo.visible = nivel === 'completo'
        || conexion.desde === nivel || conexion.hasta === nivel;
    });
  }

  function construirZona(zona) {
    if (zona.cuartosOficina) {
      var g = zona.geometria;
      var fondo = g.d / zona.cuartosOficina;
      var cuarto;
      for (var i = 0; i < zona.cuartosOficina; i++) {
        var geometriaCuarto = Object.assign({}, g, { d: fondo, z: g.z - g.d / 2 + fondo * (i + 0.5) });
        cuarto = construirRecinto(zona, geometriaCuarto, zona.ladoAcceso, cuarto && cuarto.material);
      }
      return cuarto;
    }
    if (!zona.bloquesAulas) return construirRecinto(zona, zona.geometria, zona.ladoAcceso);
    var acabado;
    zona.bloquesAulas.forEach(function (bloque) {
      var geometria = Object.assign({}, zona.geometria, bloque);
      acabado = construirRecinto(zona, geometria, bloque.ladoAcceso, acabado && acabado.material);
    });
    return acabado;
  }

  function construirAnexo(anexo) {
    return construirRecinto({ acabado: anexo.acabado, nivel: anexo.nivel }, anexo.geometria, anexo.ladoAcceso);
  }

  function construirAgora(zona, g, suelo, grupo) {
    var radio = Math.min(g.w, g.d) * 0.5;
    var materialPiso = material('#E5D5BF');
    // La media luna se abre hacia el este. Cada anillo es una grada continua.
    function sector(interior, exterior, y, altura, acabado) {
      var inicio = Math.PI / 2;
      var fin = inicio + Math.PI;
      var planta = new THREE.Shape();
      planta.moveTo(0, exterior);
      planta.absarc(0, 0, exterior, inicio, fin, false);
      if (interior > 0) planta.absarc(0, 0, interior, fin, inicio, true);
      else planta.lineTo(0, 0);
      planta.closePath();
      var geometria = new THREE.ExtrudeGeometry(planta, { depth: altura, bevelEnabled: false, curveSegments: 24 });
      var grada = new THREE.Mesh(geometria, acabado);
      grada.rotation.x = -Math.PI / 2;
      grada.position.set(g.x, y, g.z);
      grada.castShadow = grada.receiveShadow = true;
      grada.userData.zonaId = zona.id;
      grada.userData.nivel = zona.nivel;
      grupo.add(grada);
      interactivos.push(grada);
    }
    sector(0, radio, suelo - 0.16, 0.16, materialPiso);
    sector(0, radio * 0.29, suelo, 0.12, materiales.madera);
    for (var fila = 0; fila < 4; fila++) {
      var interior = radio * 0.43 + fila * radio * 0.133;
      sector(interior, interior + radio * 0.13, suelo, 0.22 + fila * 0.22,
        fila % 2 ? materiales.gradaOscura : materiales.gradaClara);
    }
    bloque(grupo, materiales.acento, zona, g.x - 0.61, suelo + 0.65, g.z, 0.38, 1.06, 0.37);
    bloque(grupo, materiales.blanco, zona, g.x - 0.61, suelo + 1.21, g.z, 0.51, 0.08, 0.47);
    return { material: materialPiso, yEtiqueta: suelo + 1.28, suelo: suelo };
  }

  function construirRecinto(zona, g, ladoAcceso, materialCompartido) {
    var tipo = zona.acabado;
    var grupo = niveles[zona.nivel];
    var muros = grupos[zona.nivel];
    var exterior = ['jardin', 'estacionamiento', 'patio', 'acceso', 'agora', 'domo', 'lobby'].includes(tipo);
    var yPiso = exterior || tipo === 'auditorio' ? g.y - g.h / 2 : Math.max(
      g.y - g.h / 2, zona.nivel === 'p2' ? 3.82 : zona.nivel === 'pb' ? -2.98 : -0.59
    );
    if (tipo === 'jardin' || tipo === 'patio' || tipo === 'acceso') yPiso = g.y + g.h / 2;
    if (tipo === 'estacionamiento') yPiso = -2.97;
    if (tipo === 'agora') return construirAgora(zona, g, yPiso, grupo);
    var tipoSuelo = ({
      jardin: 'cesped', estacionamiento: 'pavimento', patio: 'pavimento',
      acceso: 'pavimento', bano: 'sanitario',
      aula: 'madera', direccion: 'madera', psicologia: 'madera', auditorio: 'madera',
    })[tipo] || 'loseta';
    var base = new THREE.Color(g.color).lerp(new THREE.Color('#FFFFFF'), 0.82);
    if (tipoSuelo === 'cesped' || tipoSuelo === 'pavimento') base.set('#FFFFFF');
    var piso = losa(grupo, g.x, yPiso, g.z, g.w, g.d, 0.13, tipoSuelo, base,
      tipo === 'jardin' ? 0.55 : 0.34, materialCompartido);
    if (zona.id) {
      piso.userData.zonaId = zona.id;
      piso.userData.nivel = zona.nivel;
      interactivos.push(piso);
    }

    function pieza(m, x, y, z, w, h, d, contenedor) {
      bloque(contenedor || grupo, materiales[m], zona.id ? zona : null, g.x + x, yPiso + y, g.z + z, w, h, d);
    }

    function muro(seccion, fijo, inicio, largo, alzado, base, mat, contenedor) {
      var grosor = mat === 'ventana' ? 0.16 : 0.14;
      if (seccion === 'x') pieza(mat, inicio + largo / 2, base + alzado / 2, fijo, largo, alzado, grosor, contenedor);
      else pieza(mat, fijo, base + alzado / 2, inicio + largo / 2, grosor, alzado, largo, contenedor);
    }

    function paneles(seccion, fijo, inicio, largo, aberturas) {
      var modulos = Math.max(1, Math.round(largo / 1.65));
      var tramo = largo / modulos;
      muro(seccion, fijo, inicio, largo, 0.52, 0, 'corte', muros.cortes);
      for (var i = 0; i < modulos; i++) {
        var borde = inicio + tramo * i;
        if (aberturas && tramo > 0.7) {
          muro(seccion, fijo, borde, tramo, 0.59, 0, 'muro', muros.altos);
          muro(seccion, fijo, borde, tramo, 0.36, 1.8, 'muro', muros.altos);
          muro(seccion, fijo, borde, 0.19, 1.21, 0.59, 'muro', muros.altos);
          muro(seccion, fijo, borde + 0.19, tramo - 0.19, 1.21, 0.59, 'marco', muros.altos);
          muro(seccion, fijo, borde + 0.25, tramo - 0.3, 0.99, 0.70, 'ventana', muros.altos);
        } else {
          muro(seccion, fijo, borde, tramo - 0.017, 2.16, 0, 'muro', muros.altos);
        }
      }
    }

    function paredConAcceso(seccion, fijo, mitad, centro, ancho, ventanas) {
      var inicio = centro - ancho / 2;
      var fin = centro + ancho / 2;
      if (inicio > -mitad) paneles(seccion, fijo, -mitad, mitad + inicio, ventanas);
      if (fin < mitad) paneles(seccion, fijo, fin, mitad - fin, ventanas);
      muro(seccion, fijo, inicio, ancho, 0.26, 1.9, 'marco', muros.altos);
    }

    if (!exterior) {
      var xMuro = g.w / 2 - 0.09;
      var zMuro = g.d / 2 - 0.09;
      var acceso = ladoAcceso || 'sur';
      var ventanas = tipo !== 'bano' && tipo !== 'auditorio' && tipo !== 'archivo';
      [
        ['norte', 'x', -zMuro, xMuro], ['sur', 'x', zMuro, xMuro],
        ['oeste', 'z', -xMuro, zMuro], ['este', 'z', xMuro, zMuro],
      ].forEach(function (lado) {
        if (tipo === 'servicios' && lado[0] === 'este') {
          // El pasillo está al este. Los huecos de atención se mantienen abiertos.
          muro('z', xMuro, -zMuro, 0.42, 2.16, 0, 'muro', muros.altos);
          muro('z', xMuro, zMuro - 0.42, 0.42, 2.16, 0, 'muro', muros.altos);
          muro('z', xMuro, -zMuro, zMuro * 2, 0.34, 1.82, 'muro', muros.altos);
        } else if (lado[0] === acceso) {
          paredConAcceso(lado[1], lado[2], lado[3], 0, 1.12, ventanas);
        } else {
          paneles(lado[1], lado[2], -lado[3], lado[3] * 2, ventanas);
        }
      });
    }

    function banco(x, z, ancho, color, sentido) {
      pieza(color || 'silla', x, 0.46, z, ancho, 0.18, 0.43);
      pieza(color || 'silla', x, 0.76, z + 0.18 * (sentido || 1), ancho, 0.44, 0.12);
      pieza('basalto', x, 0.19, z, ancho * 0.66, 0.38, 0.27);
    }

    function mesa(x, z, ancho, fondo, color) {
      pieza(color || 'madera', x, 0.8, z, ancho, 0.14, fondo);
      pieza('marco', x - ancho * 0.35, 0.38, z, 0.13, 0.76, fondo * 0.72);
      pieza('marco', x + ancho * 0.35, 0.38, z, 0.13, 0.76, fondo * 0.72);
    }

    function monitor(x, z, color) {
      pieza('pantalla', x, 1.12, z, 0.48, 0.35, 0.10);
      pieza(color || 'pantallaLuz', x, 1.13, z + 0.056, 0.39, 0.23, 0.02);
      pieza('basalto', x, 0.93, z, 0.16, 0.15, 0.17);
    }

    function estante(x, z, ancho, fondo) {
      pieza('acero', x, 0.94, z, ancho, 1.88, fondo * 0.77);
      [0.34, 0.9, 1.46].forEach(function (altura, i) {
        pieza('madera', x, altura, z + 0.07, ancho + 0.03, 0.09, fondo);
        pieza(i % 2 ? 'blanco' : 'caja', x - ancho * 0.2, altura + 0.18, z + 0.16, ancho * 0.34, 0.28, fondo * 0.53);
        pieza(i % 2 ? 'caja' : 'silla', x + ancho * 0.21, altura + 0.18, z + 0.16, ancho * 0.32, 0.28, fondo * 0.58);
      });
    }

    function pupitres(xCentro, zFrente, ancho, fondo, columnas, filas, sentido) {
      pieza('marco', xCentro, 1.53, zFrente, ancho * 0.62, 0.81, 0.12);
      pieza('pizarron', xCentro, 1.53, zFrente + sentido * 0.075, ancho * 0.56, 0.68, 0.06);
      for (var fila = 0; fila < filas; fila++) {
        var z = zFrente + sentido * fondo * (0.32 + fila * 0.56 / filas);
        for (var col = 0; col < columnas; col++) {
          var x = xCentro + ancho * ((col + 0.5) / columnas - 0.5) * 0.8;
          mesa(x, z, Math.min(0.95, ancho * 0.65 / columnas), 0.42);
          banco(x, z + sentido * 0.47, 0.43, undefined, sentido);
        }
      }
    }

    function aula() {
      var sentido = ladoAcceso === 'norte' ? -1 : 1;
      pupitres(0, -sentido * g.d * 0.4, g.w, g.d * 0.80, g.w > 6 ? 4 : 2, g.d > 2.8 ? 2 : 1, sentido);
    }

    function laboratorio() {
      [-0.22, 0.22].forEach(function (fila) {
        var z = fila * g.d;
        var ancho = g.w * 0.66;
        mesa(0, z - 0.23, ancho, 0.59, 'blanco');
        [-0.27, 0, 0.27].forEach(function (col, i) {
          var x = col * g.w;
          banco(x, z + 0.42, 0.42);
          if (tipo === 'computo' || tipo === 'electronica') {
            monitor(x, z - 0.38, tipo === 'electronica' ? 'amarillo' : 'pantallaLuz');
            pieza('basalto', x + 0.13, 0.89, z - 0.08, 0.26, 0.05, 0.15);
            return;
          }
          pieza('acero', x, 0.91, z - 0.3, 0.38, 0.12, 0.3);
          if (tipo === 'biotecnologia') {
            pieza('pantalla', x - 0.1, 1.1, z - 0.4, 0.1, 0.34, 0.13);
            pieza('blanco', x, 1.24, z - 0.32, 0.25, 0.1, 0.12);
            pieza('ventana', x + 0.35, 1.01, z - 0.31, 0.1, 0.27, 0.11);
          } else {
            pieza('marco', x, 1.13, z - 0.39, 0.08, 0.48, 0.08);
            pieza(i % 2 ? 'amarillo' : 'acento', x + 0.13, 1.04, z - 0.32, 0.25, 0.13, 0.12);
          }
        });
      });
    }

    function recepcion() {
      if (tipo === 'servicios') {
        [-0.29, 0, 0.29].forEach(function (pos) {
          var x = g.w * 0.39;
          var z = g.d * pos;
          pieza('acento', x, 0.49, z, 0.6, 0.98, 1.15);
          pieza('blanco', x, 1.04, z, 0.75, 0.14, 1.22);
          [-0.59, 0.59].forEach(function (lado) {
            pieza('marco', x + 0.31, 1.48, z + lado, 0.12, 0.89, 0.1);
          });
          pieza('marco', x + 0.31, 1.91, z, 0.12, 0.12, 1.26);
          monitor(x - 0.11, z - 0.18);
          banco(-g.w * 0.23, z, 1.03);
        });
        return;
      }
      // El Lobby es un acceso abierto. Las bancas se quedan en el perímetro.
      banco(-g.w * 0.37, g.d * 0.23, 1.85);
      banco(g.w * 0.36, g.d * 0.23, 1.85);
    }

    function foro() {
      var ancho = g.w * 0.76;
      for (var fila = 0; fila < 4; fila++) {
        var alto = 0.18 + fila * 0.25;
        var z = g.d * (-0.12 + fila * 0.15);
        pieza('basalto', 0, alto / 2, z, ancho, alto, g.d * 0.145);
        [-0.27, -0.09, 0.09, 0.27].forEach(function (col) {
          var x = g.w * col;
          pieza('acento', x, alto + 0.15, z, g.w * 0.15, 0.30, 0.38);
          pieza('acento', x, alto + 0.4, z + 0.16, g.w * 0.15, 0.24, 0.10);
        });
      }
      pieza('madera', 0, 0.2, -g.d * 0.34, ancho * 0.84, 0.4, g.d * 0.24);
      pieza('acento', g.w * 0.19, 0.9, -g.d * 0.34, 0.44, 1.0, 0.39);
      pieza('blanco', g.w * 0.19, 1.43, -g.d * 0.34, 0.55, 0.10, 0.47);
    }

    function sanitarios() {
      [-0.29, 0, 0.29].forEach(function (col) {
        var x = g.w * col;
        pieza('marco', x - g.w * 0.13, 0.65, -g.d * 0.26, 0.09, 1.3, 0.84);
        pieza('blanco', x, 0.24, -g.d * 0.3, 0.37, 0.48, 0.53);
        pieza('blanco', x, 0.45, -g.d * 0.39, 0.40, 0.55, 0.20);
        pieza('pantallaLuz', x, 0.49, -g.d * 0.24, 0.21, 0.035, 0.22);
      });
      [-0.18, 0.18].forEach(function (col) {
        var x = g.w * col;
        pieza('blanco', x, 0.83, g.d * 0.29, 0.52, 0.18, 0.36);
        pieza('pantallaLuz', x, 0.93, g.d * 0.29, 0.3, 0.04, 0.22);
        pieza('acero', x, 1.02, g.d * 0.35, 0.07, 0.18, 0.07);
        pieza('ventana', x, 1.44, g.d * 0.44, 0.51, 0.54, 0.05);
      });
    }

    function oficinas() {
      var ancha = tipo === 'direccion' ? 1.8 : 1.25;
      var escritorios = tipo === 'oficina' || tipo === 'sala-docente' ? [-0.22, 0.22] : [0];
      escritorios.forEach(function (pos) {
        var x = pos * g.w;
        mesa(x, -g.d * 0.19, ancha, 0.66);
        monitor(x, -g.d * 0.22);
        banco(x, -g.d * 0.19 + 0.7, 0.49);
      });
      if (tipo === 'direccion' || tipo === 'sala-docente') {
        mesa(0, g.d * 0.24, Math.min(1.65, g.w * 0.4), 0.6, 'blanco');
        banco(-0.64, g.d * 0.24 + 0.55, 0.52);
        banco(0.64, g.d * 0.24 + 0.55, 0.52);
      }
      estante(-g.w * 0.37, -g.d * 0.39, 0.82, 0.33);
    }

    function consulta() {
      if (tipo === 'enfermeria') {
        var x = g.w * 0.22;
        pieza('marco', x, 0.33, -0.25, 1.57, 0.66, 0.67);
        pieza('blanco', x, 0.74, -0.25, 1.65, 0.17, 0.76);
        pieza('ventana', x + 0.53, 0.89, -0.25, 0.42, 0.12, 0.61);
        estante(-g.w * 0.32, -g.d * 0.28, 0.86, 0.34);
        pieza('acento', -g.w * 0.32, 1.52, -g.d * 0.22, 0.3, 0.08, 0.08);
        pieza('acento', -g.w * 0.32, 1.52, -g.d * 0.22, 0.08, 0.30, 0.09);
        banco(-g.w * 0.22, g.d * 0.23, 0.81);
        return;
      }
      banco(0, g.d * 0.29, g.w * 0.59, 'silla');
      banco(0, -g.d * 0.29, 0.7, 'acento');
      mesa(0, 0.08, 0.79, 0.63, 'blanco');
      estante(-g.w * 0.34, -g.d * 0.36, 0.64, 0.31);
    }

    function exteriores() {
      if (tipo === 'jardin') {
        [-0.35, -0.1, 0.18, 0.38].forEach(function (pos, i) {
          var z = g.d * (i % 2 ? 0.26 : -0.24);
          var x = pos * g.w;
          pieza('madera', x, 0.62, z, 0.33, 1.24, 0.33);
          pieza('vegetacion', x, 1.4, z, 1.25, 0.85, 1.26);
          pieza('hojas', x + 0.17, 1.98, z - 0.09, 0.88, 0.51, 0.94);
        });
        pieza('corte', 0, 0.025, 0, g.w * 0.97, 0.05, 1.05);
        banco(g.w * 0.13, -0.72, 1.12, 'madera');
      } else if (tipo === 'estacionamiento') {
        for (var i = 0; i < 8; i++) {
          var x = g.w * (-0.42 + i * 0.11);
          [-0.21, 0.29].forEach(function (fila, indice) {
            var z = g.d * fila;
            pieza('blanco', x, 0.012, z, 0.065, 0.025, g.d * 0.27);
            if ((i + indice) % 3 === 0) {
              var color = indice ? 'silla' : 'acento';
              pieza('basalto', x + 0.92, 0.19, z, 1.33, 0.38, 2.27);
              pieza(color, x + 0.92, 0.39, z, 1.26, 0.4, 2.2);
              pieza('ventana', x + 0.92, 0.68, z - 0.13, 1.02, 0.37, 1.1);
              pieza(color, x + 0.92, 0.9, z - 0.16, 1.04, 0.12, 0.88);
            }
          });
        }
      } else if (tipo === 'patio') {
        for (var i = 0; i < 6; i++) {
          pieza('amarillo', g.w * (-0.41 + 0.16 * i), 0.015, 0.03, 0.94, 0.03, 0.085);
        }
        [-0.43, 0.43].forEach(function (lado) {
          pieza('corte', lado * g.w, 0.1, 0, 0.19, 0.20, g.d * 0.86);
        });
      } else if (tipo === 'acceso') {
        if (zona.id === 'p1-entrada-patio-maniobras') return;
        var medio = Math.min(1.5, g.w * 0.34);
        var portal = g.d * (zona.id === 'p1-entrada-principal' ? 0.38 : -0.22);
        [-medio, medio].forEach(function (x) {
          pieza('acento', x, 1.04, portal, 0.26, 2.08, 0.34);
        });
        pieza('acento', 0, 2.11, portal, medio * 2 + 0.33, 0.27, 0.43);
        pieza('amarillo', 0, 0.022, g.d * 0.14, medio * 1.65, 0.045, 0.13);
      } else if (tipo === 'domo') {
        [-0.22, 0.22].forEach(function (pos) {
          var x = pos * g.w;
          mesa(x, 0, 1.3, 0.81, 'blanco');
          banco(x, 0.79, 0.92);
          banco(x, -0.79, 0.92);
        });
      }
    }

    switch (tipo) {
      case 'aula': aula(); break;
      case 'computo':
      case 'electronica':
      case 'fisica':
      case 'biotecnologia': laboratorio(); break;
      case 'lobby':
      case 'servicios': recepcion(); break;
      case 'auditorio': foro(); break;
      case 'bano': sanitarios(); break;
      case 'archivo':
        [-0.31, 0, 0.31].forEach(function (pos) { estante(pos * g.w, -g.d * 0.32, 1.29, 0.49); });
        mesa(-g.w * 0.26, g.d * 0.17, 1.6, 0.72);
        pieza('caja', -g.w * 0.26, 1.01, g.d * 0.17, 0.53, 0.3, 0.42);
        break;
      case 'enfermeria':
      case 'psicologia': consulta(); break;
      case 'oficina':
      case 'direccion':
      case 'vigilancia':
      case 'sala-docente': oficinas(); break;
      default: exteriores();
    }

    if (zona.id === 'p2-sala-maestros') {
      pieza('muro', 0, 2.22, 0, g.w, 0.12, g.d, muros.altos);
    }

    return { material: piso.material[1], yEtiqueta: yPiso + (exterior ? 1.32 : 2.65), suelo: yPiso };
  }

  return {
    plataforma: plataforma, fachadaPrincipal: fachadaPrincipal,
    rampa: rampa, escalera: escalera, descanso: descanso,
    barandal: barandal, cupulaDomo: cupulaDomo, construirZona: construirZona, construirAnexo: construirAnexo,
    cambiarVista: cambiarVista, construirBloques: construirBloques,
  };
}
`;
