// Panel de cristal oscuro sobre la cámara que se pliega a una píldora de 48 dp.
// Colapsado (por omisión): píldora centrada. Abierto: panel de radio 24 con título, botón
// de plegar y el contenido. Ambos se anclan solos a `anclaSobreBarra` y entran con
// `translateY` 24 a 0 + `opacity` en 220 ms (solo entrada; la salida es inmediata).
// `abierto` es solo estado de vista: la pantalla decide cuándo plegar.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { useMovimientoReducido } from '../animaciones/useMovimientoReducido';
import { useEspacioBarra } from '../hooks/useEspacioBarra';
import { colores } from '../tokens/colores';
import { ALTURA_TACTIL, espacio, MARGEN_PANTALLA, radios } from '../tokens/espaciado';
import { curva, duracion } from '../tokens/movimiento';
import { zIndex } from '../tokens/capas';
import { cristal } from '../tokens/sombras';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import { BotonIcono } from './BotonIcono';
import type { NombreIcono } from './tipos';

export type PanelCristalPlegableProps = {
  abierto: boolean;
  onAlternar: () => void;
  // Texto de la píldora colapsada ("Escribir código").
  tituloPildora: string;
  icono: NombreIcono;
  // Título del panel abierto. Por omisión, el de la píldora.
  tituloPanel?: string;
  // Oculta la píldora (por ejemplo, mientras hay una ficha a la vista).
  ocultarPildora?: boolean;
  // Distancia al borde inferior. Por omisión, justo sobre la barra de pestañas.
  anclaInferior?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const RADIO_PANEL = 24;
const DESPLAZAMIENTO_ENTRADA = 24;

// Entrada: se ejecuta al montarse (cada cambio de píldora a panel monta uno nuevo).
function Entrada({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reducido = useMovimientoReducido();
  const opacidad = useRef(new Animated.Value(0)).current;
  const desplazamiento = useRef(
    new Animated.Value(reducido ? 0 : DESPLAZAMIENTO_ENTRADA),
  ).current;

  useEffect(() => {
    const animacion = reducido
      ? Animated.timing(opacidad, {
          toValue: 1,
          duration: duracion.reducida,
          useNativeDriver: true,
        })
      : Animated.parallel([
          Animated.timing(opacidad, {
            toValue: 1,
            duration: duracion.normal,
            easing: curva.entrada,
            useNativeDriver: true,
          }),
          Animated.timing(desplazamiento, {
            toValue: 0,
            duration: duracion.normal,
            easing: curva.entrada,
            useNativeDriver: true,
          }),
        ]);
    animacion.start();
    return () => animacion.stop();
  }, [reducido, opacidad, desplazamiento]);

  return (
    <Animated.View style={[style, { opacity: opacidad, transform: [{ translateY: desplazamiento }] }]}>
      {children}
    </Animated.View>
  );
}

export function PanelCristalPlegable({
  abierto,
  onAlternar,
  tituloPildora,
  icono,
  tituloPanel,
  ocultarPildora = false,
  anclaInferior,
  children,
  style,
}: PanelCristalPlegableProps) {
  const { anclaSobreBarra } = useEspacioBarra();
  const inferior = anclaInferior ?? anclaSobreBarra;

  return (
    <View pointerEvents="box-none" style={[estilos.ancla, { bottom: inferior }, style]}>
      {abierto ? (
        <Entrada key="panel" style={estilos.panelEntrada}>
          <View style={[cristal.oscuro, estilos.panel]}>
            <View style={estilos.cabecera}>
              <Text
                accessibilityRole="header"
                style={[tipografia.subtitulo, estilos.tituloPanel]}
                maxFontSizeMultiplier={escalaFuenteMax.control}
              >
                {tituloPanel ?? tituloPildora}
              </Text>
              <BotonIcono
                icono="chevron-down"
                etiqueta="Plegar panel"
                variante="planoOscuro"
                onPress={onAlternar}
              />
            </View>
            {children}
          </View>
        </Entrada>
      ) : ocultarPildora ? null : (
        <Entrada key="pildora">
          <Presionable
            onPress={onAlternar}
            accessibilityRole="button"
            accessibilityLabel={tituloPildora}
            accessibilityState={{ expanded: false }}
            style={[cristal.oscuro, estilos.pildora]}
            estiloInterior={estilos.pildoraInterior}
          >
            <MaterialCommunityIcons name={icono} size={20} color={colores.textoSobreOscuro} />
            <Text
              style={[tipografia.etiqueta, { color: colores.textoSobreOscuro }]}
              maxFontSizeMultiplier={escalaFuenteMax.control}
            >
              {tituloPildora}
            </Text>
          </Presionable>
        </Entrada>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  ancla: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: zIndex.panel,
  },
  pildora: { borderRadius: radios.pill },
  pildoraInterior: {
    minHeight: ALTURA_TACTIL,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    paddingHorizontal: espacio.ml,
    borderRadius: radios.pill,
  },
  panelEntrada: { alignSelf: 'stretch', marginHorizontal: MARGEN_PANTALLA },
  panel: { borderRadius: RADIO_PANEL, padding: espacio.m, gap: espacio.sm },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio.s },
  tituloPanel: { flex: 1, color: colores.textoSobreOscuro },
});
