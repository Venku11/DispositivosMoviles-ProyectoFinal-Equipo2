// Lógica de la "ficha viva" (Sprint 4): al apuntar la cámara a un QR de la guía aparece una ficha
// con los datos del lugar, encima del código (modo anclado) o en la parte inferior (modo fijo).
//
// La cámara avisa muchas veces por segundo, así que todo lo que cambia por lectura (posición,
// temporizadores, caché) vive en refs o en valores Animated; el estado de React solo cambia
// cuando cambia lo que se dibuja (lugar, fijada, aviso...).
import type { EventoConLugar, LugarDetalle } from '@guia/compartido';
import type { BarcodeScanningResult } from 'expo-camera';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Alert, Animated, Platform, type LayoutChangeEvent } from 'react-native';
import { api } from '@/lib/supabase';

/**
 * Cambia entre los dos modos sin reescribir nada:
 * - true: la ficha se coloca encima del QR y lo sigue, con un marco sobre el código.
 * - false: la ficha queda fija en la parte inferior de la cámara mientras el QR está a la vista
 *   (plan B, no depende de las coordenadas de la cámara); en este modo no se dibuja el marco.
 * En la web siempre se usa el modo fijo.
 */
export const MODO_ANCLADO = true;
const ANCLAJE_ACTIVO = MODO_ANCLADO && Platform.OS !== 'web';

const MS_SIN_LECTURA = 1200; // sin leer el código visible durante este tiempo, la ficha se desvanece
const MS_ENTRE_ACTUALIZACIONES = 80; // ~12 actualizaciones de posición por segundo
const MS_ANIMACION = 100;
const MS_AVISO = 2500;
const MS_REPETIR_AVISO = 3000;
const MS_REINTENTO_ERROR = 4000;
const MS_DEBOUNCE_TIEMPO_REAL = 400;
const MARGEN = 12;
const SEPARACION = 12; // espacio entre la ficha y el QR
const RELLENO_MARCO = 8;
const ANCHO_MAXIMO_FICHA = 340;
const ALTO_ESTIMADO_FICHA = 190;
// Animated con driver nativo no existe en la web.
const NATIVO = Platform.OS !== 'web';

type Medidas = { ancho: number; alto: number };
// Rectángulo del QR en coordenadas de la vista de la cámara.
type Geometria = { cx: number; izq: number; arr: number; ancho: number; alto: number };
type Lectura = { clave: string; resultado: BarcodeScanningResult | null; tiempo: number };

export type FichaViva = ReturnType<typeof useFichaViva>;

export function calcularAnchoFicha(anchoZona: number): number {
  return Math.max(0, Math.min(ANCHO_MAXIMO_FICHA, anchoZona - 2 * MARGEN));
}

function normalizar(texto: string): string {
  return texto.trim().toUpperCase();
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return maximo < minimo ? minimo : Math.min(Math.max(valor, minimo), maximo);
}

function cancelar(temporizador: MutableRefObject<ReturnType<typeof setTimeout> | null>) {
  if (temporizador.current) {
    clearTimeout(temporizador.current);
    temporizador.current = null;
  }
}

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// "Ahora: <título>" o "Próximo: <título> · <fecha>" o null.
// Limitación aceptada: api.eventos.proximos() (sin incluirPasados) deja fuera los eventos sin `fin`
// en cuanto empiezan, así que un evento sin hora de término nunca aparece como "Ahora".
function calcularLineaEvento(eventos: EventoConLugar[], lugarId: string | undefined): string | null {
  if (!lugarId) return null;
  const ahora = Date.now();
  const delLugar = eventos.filter((e) => e.publicado && e.lugar?.id === lugarId);

  const enCurso = delLugar.find(
    (e) => e.fin && Date.parse(e.inicio) <= ahora && Date.parse(e.fin) >= ahora,
  );
  if (enCurso) return `Ahora: ${enCurso.titulo}`;

  let siguiente: EventoConLugar | null = null;
  for (const e of delLugar) {
    const inicio = Date.parse(e.inicio);
    if (Number.isNaN(inicio) || inicio <= ahora) continue;
    if (!siguiente || inicio < Date.parse(siguiente.inicio)) siguiente = e;
  }
  if (!siguiente) return null;
  const cuando = formatearFechaHora(siguiente.inicio);
  return cuando ? `Próximo: ${siguiente.titulo} · ${cuando}` : `Próximo: ${siguiente.titulo}`;
}

// Según los tipos de expo-camera (Camera.types.d.ts), `bounds` y `cornerPoints` vienen en el
// espacio de coordenadas de la vista de la cámara ("adjusted to the dimensions of the view").
// `cornerPoints` puede venir vacío y `bounds` puede ser un rectángulo vacío o no cubrir todo el
// código; además el orden de las esquinas cambia por plataforma, por eso solo se usan el promedio
// y los extremos. Si los datos no sirven o el centro cae fuera de la zona (coordenadas en otro
// sistema), se devuelve null y esa lectura usa el modo fijo.
function calcularGeometria(r: BarcodeScanningResult, zona: Medidas): Geometria | null {
  if (zona.ancho <= 0 || zona.alto <= 0) return null;
  const puntos = (r.cornerPoints ?? []).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  let geo: Geometria;
  if (puntos.length >= 3) {
    const xs = puntos.map((p) => p.x);
    const ys = puntos.map((p) => p.y);
    const izq = Math.min(...xs);
    const arr = Math.min(...ys);
    geo = {
      cx: xs.reduce((a, b) => a + b, 0) / xs.length,
      izq,
      arr,
      ancho: Math.max(...xs) - izq,
      alto: Math.max(...ys) - arr,
    };
  } else {
    const { origin, size } = r.bounds ?? {};
    if (!origin || !size || !(size.width > 0) || !(size.height > 0)) return null;
    geo = { cx: origin.x + size.width / 2, izq: origin.x, arr: origin.y, ancho: size.width, alto: size.height };
  }
  const cy = geo.arr + geo.alto / 2;
  const valores = [geo.cx, cy, geo.izq, geo.arr, geo.ancho, geo.alto];
  if (valores.some((v) => !Number.isFinite(v))) return null;
  const tolX = zona.ancho * 0.1;
  const tolY = zona.alto * 0.1;
  if (geo.cx < -tolX || geo.cx > zona.ancho + tolX || cy < -tolY || cy > zona.alto + tolY) return null;
  return geo;
}

export function useFichaViva(enFoco: boolean) {
  const router = useRouter();

  // ---- Estado que se dibuja (cambia pocas veces) ----
  const [lugar, setLugar] = useState<LugarDetalle | null>(null);
  const [fijada, setFijada] = useState(false);
  const [anclaValida, setAnclaValida] = useState(false);
  const [eventos, setEventos] = useState<EventoConLugar[]>([]);
  const [favoritos, setFavoritos] = useState<Set<string>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [zona, setZona] = useState<Medidas>({ ancho: 0, alto: 0 });

  // ---- Valores animados (no pasan por el estado de React) ----
  const [opacidad] = useState(() => new Animated.Value(0));
  const [posFicha] = useState(() => new Animated.ValueXY()); // esquina superior izquierda de la ficha
  const [marcoPos] = useState(() => new Animated.ValueXY()); // esquina superior izquierda del marco
  const [marcoTam] = useState(() => new Animated.ValueXY()); // x = ancho, y = alto del marco

  // ---- Refs de lógica ----
  const montado = useRef(false);
  const enFocoRef = useRef(enFoco);
  const cache = useRef(new Map<string, LugarDetalle | null>());
  const pendientes = useRef(new Set<string>());
  const erroresHasta = useRef(new Map<string, number>());
  const avisosAjenos = useRef(new Map<string, number>());
  const visitados = useRef(new Set<string>());
  const version = useRef(0); // sube cuando se vacía la caché, para no guardar respuestas viejas
  const lugarRef = useRef<LugarDetalle | null>(null);
  const fijadaRef = useRef(false);
  const anclaRef = useRef(false);
  const opacidadObjetivo = useRef(0);
  const ultimaPosicion = useRef(0);
  const ultimaLectura = useRef<Lectura>({ clave: '', resultado: null, tiempo: 0 });
  const ultimaGeo = useRef<Geometria | null>(null);
  const zonaRef = useRef<Medidas>({ ancho: 0, alto: 0 });
  const tamFicha = useRef<Medidas>({ ancho: 0, alto: ALTO_ESTIMADO_FICHA });
  const favoritosRef = useRef<Set<string>>(new Set());
  const guardandoFavorito = useRef(new Set<string>());
  const tOcultar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tAviso = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tEventos = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tLugares = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  useEffect(() => {
    enFocoRef.current = enFoco;
  }, [enFoco]);

  const mostrarAviso = useCallback((texto: string) => {
    setAviso(texto);
    cancelar(tAviso);
    tAviso.current = setTimeout(() => {
      tAviso.current = null;
      if (montado.current) setAviso(null);
    }, MS_AVISO);
  }, []);

  const avisarAjeno = useCallback(
    (clave: string) => {
      const ahora = Date.now();
      if (ahora - (avisosAjenos.current.get(clave) ?? 0) < MS_REPETIR_AVISO) return;
      avisosAjenos.current.set(clave, ahora);
      mostrarAviso('Este código no pertenece a la guía');
    },
    [mostrarAviso],
  );

  // Oculta la ficha sin animar y la deja sin lugar.
  const ocultarAhora = useCallback(() => {
    cancelar(tOcultar);
    opacidad.stopAnimation();
    opacidad.setValue(0);
    opacidadObjetivo.current = 0;
    lugarRef.current = null;
    anclaRef.current = false;
    setLugar(null);
    setAnclaValida(false);
  }, [opacidad]);

  // Se llama cuando pasa MS_SIN_LECTURA sin leer el código visible.
  const desvanecer = useCallback(() => {
    tOcultar.current = null;
    if (fijadaRef.current) return;
    opacidadObjetivo.current = 0;
    Animated.timing(opacidad, { toValue: 0, duration: 250, useNativeDriver: NATIVO }).start(({ finished }) => {
      // Si llegó otra lectura durante el desvanecido, la animación se interrumpe y no se oculta.
      if (!finished || !montado.current || fijadaRef.current) return;
      lugarRef.current = null;
      anclaRef.current = false;
      setLugar(null);
      setAnclaValida(false);
    });
  }, [opacidad]);

  // Coloca la ficha (y el marco) a partir del rectángulo del QR. Sin geometría, usa el modo fijo.
  const colocar = useCallback(
    (geo: Geometria | null, animar: boolean) => {
      const valida = geo !== null;
      if (anclaRef.current !== valida) {
        anclaRef.current = valida;
        setAnclaValida(valida);
      }
      if (!geo) return;

      const z = zonaRef.current;
      const f = tamFicha.current;
      const x = limitar(geo.cx - f.ancho / 2, MARGEN, z.ancho - f.ancho - MARGEN);
      let y = geo.arr - f.alto - SEPARACION; // encima del QR
      if (y < MARGEN) y = geo.arr + geo.alto + SEPARACION; // si no cabe, debajo
      y = limitar(y, MARGEN, z.alto - f.alto - MARGEN);

      const marcoAncho = Math.max(geo.ancho + 2 * RELLENO_MARCO, 48);
      const marcoAlto = Math.max(geo.alto + 2 * RELLENO_MARCO, 48);
      const marcoX = geo.izq - (marcoAncho - geo.ancho) / 2;
      const marcoY = geo.arr - (marcoAlto - geo.alto) / 2;

      if (animar) {
        Animated.timing(posFicha, { toValue: { x, y }, duration: MS_ANIMACION, useNativeDriver: NATIVO }).start();
        Animated.parallel([
          Animated.timing(marcoPos, { toValue: { x: marcoX, y: marcoY }, duration: MS_ANIMACION, useNativeDriver: false }),
          Animated.timing(marcoTam, { toValue: { x: marcoAncho, y: marcoAlto }, duration: MS_ANIMACION, useNativeDriver: false }),
        ]).start();
      } else {
        posFicha.setValue({ x, y });
        marcoPos.setValue({ x: marcoX, y: marcoY });
        marcoTam.setValue({ x: marcoAncho, y: marcoAlto });
      }
    },
    [posFicha, marcoPos, marcoTam],
  );

  // Muestra (o mantiene) la ficha de un lugar con la lectura más reciente de su QR.
  const mostrar = useCallback(
    (nuevo: LugarDetalle, r: BarcodeScanningResult) => {
      const ahora = Date.now();

      // Reinicia el temporizador de desaparición.
      cancelar(tOcultar);
      tOcultar.current = setTimeout(desvanecer, MS_SIN_LECTURA);

      const cambioDeLugar = lugarRef.current?.id !== nuevo.id;
      const estabaVisible = lugarRef.current !== null && opacidadObjetivo.current === 1;

      if (lugarRef.current !== nuevo) {
        lugarRef.current = nuevo;
        setLugar(nuevo);
      }
      if (opacidadObjetivo.current !== 1) {
        opacidadObjetivo.current = 1;
        opacidad.stopAnimation();
        Animated.timing(opacidad, { toValue: 1, duration: 150, useNativeDriver: NATIVO }).start();
      }

      // Una visita 'ar' por lugar mientras la pantalla esté montada (el servidor también deduplica).
      if (!visitados.current.has(nuevo.id)) {
        visitados.current.add(nuevo.id);
        void api.visitas.registrar(nuevo.id, 'ar').catch(() => {});
      }

      if (!ANCLAJE_ACTIVO) return;
      // Limita las actualizaciones de posición, salvo al aparecer o al cambiar de lugar.
      if (!cambioDeLugar && estabaVisible && ahora - ultimaPosicion.current < MS_ENTRE_ACTUALIZACIONES) return;
      ultimaPosicion.current = ahora;
      const geo = calcularGeometria(r, zonaRef.current);
      ultimaGeo.current = geo;
      colocar(geo, estabaVisible && !cambioDeLugar && anclaRef.current);
    },
    [desvanecer, opacidad, colocar],
  );

  // Consulta un código que no está en la caché (una sola vez a la vez por código).
  const consultar = useCallback(
    (clave: string, texto: string) => {
      if (pendientes.current.has(clave)) return;
      if ((erroresHasta.current.get(clave) ?? 0) > Date.now()) return;
      pendientes.current.add(clave);
      const versionInicial = version.current;

      api.lugares
        .porCodigoQR(texto)
        .then(
          (encontrado) => {
            if (!montado.current) return;
            if (version.current === versionInicial) cache.current.set(clave, encontrado);
            // Solo se muestra si sigue apuntando a ese código.
            const ultima = ultimaLectura.current;
            if (ultima.clave !== clave || !ultima.resultado) return;
            if (Date.now() - ultima.tiempo > MS_SIN_LECTURA || !enFocoRef.current || fijadaRef.current) return;
            if (encontrado) mostrar(encontrado, ultima.resultado);
            else avisarAjeno(clave);
          },
          (e: unknown) => {
            // El error no se guarda en la caché: se reintenta pasados unos segundos.
            erroresHasta.current.set(clave, Date.now() + MS_REINTENTO_ERROR);
            if (montado.current && enFocoRef.current) {
              mostrarAviso(e instanceof Error ? e.message : 'No se pudo consultar el código.');
            }
          },
        )
        .finally(() => {
          pendientes.current.delete(clave);
        });
    },
    [mostrar, avisarAjeno, mostrarAviso],
  );

  /** Se pasa a onBarcodeScanned de la cámara: se llama varias veces por segundo. */
  const alDetectar = useCallback(
    (resultado: BarcodeScanningResult) => {
      if (!enFocoRef.current || fijadaRef.current) return;
      const clave = normalizar(resultado.data ?? '');
      if (!clave) return;
      ultimaLectura.current = { clave, resultado, tiempo: Date.now() };

      if (!cache.current.has(clave)) {
        consultar(clave, resultado.data);
        return;
      }
      const encontrado = cache.current.get(clave) ?? null;
      if (encontrado) mostrar(encontrado, resultado);
      else avisarAjeno(clave);
    },
    [consultar, mostrar, avisarAjeno],
  );

  // ---- Medidas ----
  const alMedirZona = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    zonaRef.current = { ancho: width, alto: height };
    tamFicha.current = { ...tamFicha.current, ancho: calcularAnchoFicha(width) };
    setZona((previa) => (previa.ancho === width && previa.alto === height ? previa : { ancho: width, alto: height }));
  }, []);

  const alMedirFicha = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      tamFicha.current = { ancho: width, alto: height };
      // Con el tamaño real de la ficha se vuelve a calcular la posición.
      if (anclaRef.current && ultimaGeo.current) colocar(ultimaGeo.current, false);
    },
    [colocar],
  );

  // ---- Fijar / soltar ----
  const fijar = useCallback(() => {
    if (!lugarRef.current || fijadaRef.current) return;
    fijadaRef.current = true;
    setFijada(true);
    cancelar(tOcultar);
    opacidadObjetivo.current = 1;
    opacidad.stopAnimation();
    opacidad.setValue(1);
  }, [opacidad]);

  const soltar = useCallback(() => {
    fijadaRef.current = false;
    setFijada(false);
    ocultarAhora();
  }, [ocultarAhora]);

  // ---- Datos: eventos, favoritos y refresco de la ficha fijada ----
  const cargarEventos = useCallback(async () => {
    try {
      const lista = await api.eventos.proximos({ limite: 100 });
      if (montado.current) setEventos(lista);
    } catch {
      // La línea de evento es opcional: si falla, simplemente no se muestra.
    }
  }, []);

  const cargarFavoritos = useCallback(async () => {
    try {
      const ids = await api.favoritos.ids();
      favoritosRef.current = ids;
      if (montado.current) setFavoritos(ids);
    } catch {
      // Sin favoritos cargados el corazón aparece vacío; no estorba a la ficha.
    }
  }, []);

  // Vuelve a pedir el lugar fijado para reflejar cambios hechos en el panel.
  const refrescarFijada = useCallback(async () => {
    const actual = lugarRef.current;
    if (!actual || !fijadaRef.current) return;
    try {
      const nuevo = await api.lugares.porCodigoQR(actual.codigo_qr);
      if (!montado.current || !fijadaRef.current) return;
      if (nuevo) {
        lugarRef.current = nuevo;
        setLugar(nuevo);
      } else {
        // El lugar se borró o dejó de estar publicado.
        fijadaRef.current = false;
        setFijada(false);
        ocultarAhora();
      }
    } catch {
      // Se queda con la ficha que ya tiene.
    }
  }, [ocultarAhora]);

  // Tiempo real y carga: solo mientras la pestaña está enfocada.
  useFocusEffect(
    useCallback(() => {
      version.current += 1;
      cache.current.clear();
      // Una ficha en vivo no sobrevive al cambio de pestaña; una fijada se queda y se refresca.
      if (!fijadaRef.current) ocultarAhora();
      else void refrescarFijada();
      void cargarEventos();
      void cargarFavoritos();

      const dejarEventos = api.eventos.suscribirse(() => {
        cancelar(tEventos);
        tEventos.current = setTimeout(() => void cargarEventos(), MS_DEBOUNCE_TIEMPO_REAL);
      });
      const dejarLugares = api.lugares.suscribirse(() => {
        // Los datos en caché ya no sirven: la siguiente lectura vuelve a consultar.
        version.current += 1;
        cache.current.clear();
        if (fijadaRef.current) {
          cancelar(tLugares);
          tLugares.current = setTimeout(() => void refrescarFijada(), MS_DEBOUNCE_TIEMPO_REAL);
        }
      });

      return () => {
        dejarEventos();
        dejarLugares();
        cancelar(tOcultar);
        cancelar(tAviso);
        cancelar(tEventos);
        cancelar(tLugares);
        opacidad.stopAnimation();
        setAviso(null);
      };
    }, [ocultarAhora, refrescarFijada, cargarEventos, cargarFavoritos, opacidad]),
  );

  // ---- Acciones de la ficha ----
  const ponerFavorito = useCallback((id: string, valor: boolean) => {
    const nuevo = new Set(favoritosRef.current);
    if (valor) nuevo.add(id);
    else nuevo.delete(id);
    favoritosRef.current = nuevo;
    setFavoritos(nuevo);
  }, []);

  const alternarFavorito = useCallback(
    async (id: string) => {
      if (guardandoFavorito.current.has(id)) return;
      guardandoFavorito.current.add(id);
      const eraFavorito = favoritosRef.current.has(id);
      ponerFavorito(id, !eraFavorito); // cambia al instante; si falla, se regresa
      try {
        const nuevoEstado = await api.favoritos.alternar(id, eraFavorito);
        if (montado.current) ponerFavorito(id, nuevoEstado);
      } catch (e) {
        if (montado.current) ponerFavorito(id, eraFavorito);
        Alert.alert('No se pudo actualizar el favorito', e instanceof Error ? e.message : 'Intenta de nuevo.');
      } finally {
        guardandoFavorito.current.delete(id);
      }
    },
    [ponerFavorito],
  );

  const verDetalle = useCallback(
    (id: string) => {
      router.push({ pathname: '/lugar/[id]', params: { id, origen: 'ar' } });
    },
    [router],
  );

  const verAR = useCallback(
    (id: string) => {
      router.push({ pathname: '/(app)/ar/[id]', params: { id, origen: 'ar', desde: 'escanear' } });
    },
    [router],
  );

  const lineaEvento = useMemo(() => calcularLineaEvento(eventos, lugar?.id), [eventos, lugar?.id]);

  return {
    lugar,
    fijada,
    anclada: ANCLAJE_ACTIVO && !fijada && anclaValida,
    aviso,
    zona,
    lineaEvento,
    esFavorito: lugar ? favoritos.has(lugar.id) : false,
    opacidad,
    posFicha,
    marcoPos,
    marcoTam,
    alDetectar,
    alMedirZona,
    alMedirFicha,
    fijar,
    soltar,
    alternarFavorito,
    verDetalle,
    verAR,
  };
}
