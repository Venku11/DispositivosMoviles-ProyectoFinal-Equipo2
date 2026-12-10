// Barra de pestañas flotante: reemplazo VISUAL de la barra que vivía dentro de
// `(tabs)/_layout.tsx`. Mismo comportamiento: cada pestaña navega con `router.navigate`
// a su ruta (solo si no está ya seleccionada), usa el título de las opciones y el mismo
// ícono, y un indicador animado con resorte la sigue. Se conecta con
// `tabBar={(props) => <BarraPestanasFlotante {...props} />}`.
//
// Es una píldora de cristal de 64 dp, margen horizontal de 20 dp y `bottom = inferiorBarra`.
// En la pestaña `escanear` pasa a cristal oscuro para formar una sola familia con el panel
// de código (ver "One Glass Layer Rule").
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, type LayoutChangeEvent } from 'react-native';

import { useApariencia } from '../../contexto/Apariencia';
import { useMovimientoReducido } from '../animaciones/useMovimientoReducido';
import { useEspacioBarra } from '../hooks/useEspacioBarra';
import { colores } from '../tokens/colores';
import { zIndex } from '../tokens/capas';
import { ALTURA_BARRA, radios } from '../tokens/espaciado';
import { resorte } from '../tokens/movimiento';
import { arcilla } from '../tokens/sombras';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import { Cristal, type TonoCristal } from './Cristal';
import type { NombreIcono } from './tipos';

const MARGEN_HORIZONTAL = 20;
const RELLENO = 6;
// Borde de 1 dp del cristal: el ancho útil de las pestañas lo descuenta.
const BORDE_CRISTAL = 1;

type ConfiguracionPestana = {
  titulo: string;
  icono: NombreIcono;
  ruta: string;
};

// Mismas pestañas, íconos y rutas que la barra original.
const pestanas: Record<string, ConfiguracionPestana> = {
  index: { titulo: 'Catálogo', icono: 'view-grid', ruta: '/(app)/(tabs)' },
  mapa: { titulo: 'Mapa', icono: 'map', ruta: '/(app)/(tabs)/mapa' },
  escanear: { titulo: 'Escanear', icono: 'qrcode-scan', ruta: '/(app)/(tabs)/escanear' },
  perfil: { titulo: 'Perfil', icono: 'account', ruta: '/(app)/(tabs)/perfil' },
};

const RUTA_OSCURA = 'escanear';

// Subconjunto de las props de `tabBar` que se necesita (las demás se ignoran).
export type BarraPestanasFlotanteProps = {
  state: {
    index: number;
    routes: ReadonlyArray<{ key: string; name: string }>;
  };
  descriptors: Record<string, { options: { title?: string } }>;
  // Fuerza el tono. Por omisión, oscuro solo en la pestaña `escanear`.
  tono?: TonoCristal;
};

export function BarraPestanasFlotante({ state, descriptors, tono }: BarraPestanasFlotanteProps) {
  const { inferiorBarra } = useEspacioBarra();
  const router = useRouter();
  const reducido = useMovimientoReducido();
  const { barraTransparente } = useApariencia();

  const [anchoBarra, setAnchoBarra] = useState(0);
  const posicion = useRef(new Animated.Value(state.index)).current;

  // Indicador: resorte nativo; con "reducir movimiento", salto directo.
  useEffect(() => {
    if (reducido) {
      posicion.setValue(state.index);
      return undefined;
    }
    const animacion = Animated.spring(posicion, {
      toValue: state.index,
      useNativeDriver: true,
      stiffness: resorte.indicador.stiffness,
      damping: resorte.indicador.damping,
      mass: resorte.indicador.mass,
    });
    animacion.start();
    return () => animacion.stop();
  }, [state.index, reducido, posicion]);

  const cantidad = state.routes.length;
  const anchoPestana = Math.max(
    (anchoBarra - 2 * (RELLENO + BORDE_CRISTAL)) / Math.max(cantidad, 1),
    0,
  );

  // El rango de entrada se genera a partir de la cantidad real de pestañas.
  const desplazamiento =
    cantidad >= 2
      ? posicion.interpolate({
          inputRange: state.routes.map((_, i) => i),
          outputRange: state.routes.map((_, i) => i * anchoPestana),
        })
      : 0;

  const rutaActual = state.routes[state.index]?.name;
  const tonoFinal: TonoCristal = tono ?? (rutaActual === RUTA_OSCURA ? 'oscuro' : 'claro');
  const oscuro = tonoFinal === 'oscuro';

  const alMedir = (evento: LayoutChangeEvent) => {
    setAnchoBarra(evento.nativeEvent.layout.width);
  };

  return (
    <Cristal
      tono={tonoFinal}
      radio={radios.pill}
      onLayout={alMedir}
      accessibilityRole="tablist"
      style={[
        estilos.barra,
        barraTransparente && (oscuro ? estilos.transparenteOscuro : estilos.transparenteClaro),
        { bottom: inferiorBarra, padding: RELLENO },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          estilos.indicador,
          oscuro ? estilos.indicadorOscuro : estilos.indicadorClaro,
          { width: anchoPestana, transform: [{ translateX: desplazamiento }] },
        ]}
      />

      {state.routes.map((ruta, indice) => {
        const configuracion = pestanas[ruta.name];
        if (!configuracion) return null;

        const seleccionada = state.index === indice;
        const opciones = descriptors[ruta.key]?.options;
        const titulo = typeof opciones?.title === 'string' ? opciones.title : configuracion.titulo;
        const colorContenido = seleccionada
          ? colores.textoSobreOscuro
          : oscuro
            ? colores.textoSuaveSobreOscuro
            : barraTransparente
              ? colores.texto // sobre el cristal translúcido el gris suave se pierde
              : colores.textoSuave;

        const presionar = () => {
          if (!seleccionada) {
            router.navigate(configuracion.ruta as Href);
          }
        };

        return (
          <Pressable
            key={ruta.key}
            onPress={presionar}
            accessibilityRole="tab"
            accessibilityState={{ selected: seleccionada }}
            accessibilityLabel={titulo}
            style={estilos.pestana}
          >
            <MaterialCommunityIcons name={configuracion.icono} size={24} color={colorContenido} />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={escalaFuenteMax.barra}
              style={[tipografia.etiquetaChica, { color: colorContenido }]}
            >
              {titulo}
            </Text>
          </Pressable>
        );
      })}
    </Cristal>
  );
}

const estilos = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: MARGEN_HORIZONTAL,
    right: MARGEN_HORIZONTAL,
    height: ALTURA_BARRA,
    flexDirection: 'row',
    alignItems: 'stretch',
    zIndex: zIndex.barra,
  },
  // Opción "cristal líquido" del Perfil. Sin desenfoque real (decisión de diseño del kit):
  // el efecto sale de capas: poco relleno de color, brillo de luz arriba que se desvanece,
  // borde casi blanco, luz interior en los bordes y una sombra suave de contacto.
  transparenteClaro: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    backgroundImage:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.7) 0%, rgba(255, 255, 255, 0.14) 48%, rgba(255, 255, 255, 0.3) 100%)',
    borderColor: 'rgba(255, 255, 255, 0.95)',
    boxShadow: [
      { offsetX: 0, offsetY: 10, blurRadius: 28, spreadDistance: -8, color: 'rgba(20, 26, 51, 0.25)' },
      { offsetX: 0, offsetY: 2, blurRadius: 1, color: 'rgba(255, 255, 255, 1)', inset: true },
      { offsetX: 0, offsetY: -8, blurRadius: 14, color: 'rgba(255, 255, 255, 0.45)', inset: true },
      { offsetX: 0, offsetY: -1, blurRadius: 0, color: 'rgba(20, 26, 51, 0.1)', inset: true },
    ],
  },
  transparenteOscuro: {
    backgroundColor: 'rgba(20, 26, 51, 0.3)',
    backgroundImage:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 50%, rgba(255, 255, 255, 0.1) 100%)',
    borderColor: 'rgba(255, 255, 255, 0.45)',
    boxShadow: [
      { offsetX: 0, offsetY: 10, blurRadius: 28, spreadDistance: -8, color: 'rgba(5, 8, 25, 0.5)' },
      { offsetX: 0, offsetY: 2, blurRadius: 1, color: 'rgba(255, 255, 255, 0.55)', inset: true },
      { offsetX: 0, offsetY: -8, blurRadius: 14, color: 'rgba(255, 255, 255, 0.12)', inset: true },
    ],
  },
  // Las posiciones absolutas se miden desde el borde interior del cristal: coinciden con
  // el área de las pestañas, que empieza tras el relleno.
  indicador: {
    position: 'absolute',
    left: RELLENO,
    top: RELLENO,
    bottom: RELLENO,
    borderRadius: radios.pill,
  },
  indicadorClaro: {
    ...arcilla.suave,
    backgroundColor: colores.primario,
    backgroundImage: `linear-gradient(180deg, ${colores.primarioBrillo} 0%, ${colores.primario} 100%)`,
  },
  indicadorOscuro: { backgroundColor: colores.indicadorSobreOscuro },
  pestana: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.pill,
    paddingHorizontal: 2,
  },
});