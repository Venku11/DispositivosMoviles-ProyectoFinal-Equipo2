// Botón de píldora. Primario y AR llevan arcilla (el primario se "hunde" al presionar);
// el secundario es tonal; "claro" es para cristal oscuro; "texto" y "peligro" son planos
// con onda de Android. Todos miden al menos 48 dp.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ActivityIndicator, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { colores } from '../tokens/colores';
import { ALTURA_TACTIL, alturas, espacio, radios } from '../tokens/espaciado';
import { arcilla } from '../tokens/sombras';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import type { NombreIcono } from './tipos';

export type VarianteBoton = 'primario' | 'ar' | 'secundario' | 'claro' | 'texto' | 'peligro';

export type BotonProps = {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBoton;
  // Ícono de 20 dp a la izquierda. La variante `ar` usa `cube-scan` por omisión.
  icono?: NombreIcono;
  cargando?: boolean;
  deshabilitado?: boolean;
  // 48 dp en lugar de 52. Por omisión solo la variante `claro` es compacta.
  compacto?: boolean;
  estrecho?: boolean;
  anchoCompleto?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

type Aspecto = {
  material: ViewStyle;
  // Material al presionar (se suma encima del reposo).
  presionado?: ViewStyle;
  texto: string;
  onda: boolean;
};

const ASPECTOS: Record<VarianteBoton, Aspecto> = {
  primario: {
    material: arcilla.botonPrimario,
    presionado: {
      ...arcilla.hundido,
      backgroundColor: colores.primarioPresionado,
      backgroundImage: undefined,
    },
    texto: colores.primarioTexto,
    onda: false,
  },
  ar: {
    material: arcilla.botonAR,
    presionado: arcilla.hundido,
    texto: colores.acentoTexto,
    onda: false,
  },
  secundario: {
    material: { backgroundColor: colores.primarioClaro, ...arcilla.suave },
    texto: colores.primario,
    onda: false,
  },
  claro: {
    material: { backgroundColor: colores.superficie },
    texto: colores.primario,
    onda: false,
  },
  texto: {
    material: { backgroundColor: colores.transparente },
    texto: colores.primario,
    onda: true,
  },
  peligro: {
    material: { backgroundColor: colores.errorClaro },
    texto: colores.error,
    onda: true,
  },
};

const OPACIDAD_DESHABILITADO = 0.45;

// Sin sombra ni degradado de relieve cuando el botón está deshabilitado.
const SIN_SOMBRA: ViewStyle = { boxShadow: undefined, elevation: 0, shadowColor: undefined };

export function Boton({
  titulo,
  onPress,
  variante = 'primario',
  icono,
  cargando = false,
  deshabilitado = false,
  compacto,
  estrecho = false,
  anchoCompleto = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: BotonProps) {
  const aspecto = ASPECTOS[variante];
  const esTexto = variante === 'texto';
  const esCompacto = compacto ?? variante === 'claro';
  const alto = esTexto || esCompacto ? alturas.controlCompacto : alturas.control;
  const inactivo = deshabilitado || cargando;
  const iconoFinal = icono ?? (variante === 'ar' ? 'cube-scan' : undefined);

  return (
    <Presionable
      onPress={onPress}
      disabled={inactivo}
      conOnda={aspecto.onda}
      opacidad={deshabilitado ? OPACIDAD_DESHABILITADO : 1}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? titulo}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        { borderRadius: radios.pill },
        anchoCompleto && { alignSelf: 'stretch' },
        aspecto.material,
        pressed && !inactivo ? aspecto.presionado : null,
        deshabilitado && SIN_SOMBRA,
        style,
      ]}
      estiloInterior={{
        minHeight: Math.max(alto, ALTURA_TACTIL),
        borderRadius: radios.pill,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: estrecho ? espacio.xs : espacio.s,
        paddingHorizontal: estrecho ? espacio.sm : esTexto ? espacio.m : espacio.l,
      }}
    >
      {cargando ? (
        <ActivityIndicator color={aspecto.texto} accessibilityElementsHidden />
      ) : (
        <>
          {iconoFinal ? (
            <MaterialCommunityIcons name={iconoFinal} size={20} color={aspecto.texto} />
          ) : null}
          <Text
            style={[tipografia.boton, { color: aspecto.texto, textAlign: 'center', flexShrink: 1 }]}
            maxFontSizeMultiplier={escalaFuenteMax.control}
            // Una sola línea: si el título no cabe, la letra se achica un poco en lugar de partirse.
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {titulo}
          </Text>
        </>
      )}
    </Presionable>
  );
}