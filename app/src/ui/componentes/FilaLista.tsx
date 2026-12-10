// Fila plana de 64 dp para agrupar dentro de una `Tarjeta variante="plana"` (varias filas
// con divisores hairline, no una tarjeta por fila). Con foto (miniatura de 52 dp) o con
// un mosaico de ícono de 40 dp; con `onPress` muestra el chevron y la onda de Android.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { alturas, espacio, radios } from '../tokens/espaciado';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import { ImagenConFondo } from './ImagenConFondo';
import type { NombreIcono } from './tipos';

export type TintaIcono = 'primario' | 'secundario';

export type FilaListaProps = {
  titulo: string;
  detalle?: string;
  foto?: string | null;
  // Con `foto` definida (aunque sea null) la fila usa miniatura en lugar de mosaico.
  icono?: NombreIcono;
  tintaIcono?: TintaIcono;
  onPress?: () => void;
  // Línea hairline inferior (todas las filas menos la última del grupo).
  divisor?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const TINTAS: Record<TintaIcono, { fondo: string; icono: string }> = {
  primario: { fondo: colores.primarioClaro, icono: colores.primario },
  secundario: { fondo: colores.secundarioClaro, icono: colores.secundario },
};

const LADO_MOSAICO = 40;
const LADO_FOTO = 52;

export function FilaLista({
  titulo,
  detalle,
  foto,
  icono,
  tintaIcono = 'primario',
  onPress,
  divisor = false,
  accessibilityHint,
  style,
}: FilaListaProps) {
  const tinta = TINTAS[tintaIcono];
  const conMiniatura = foto !== undefined;
  const margenIzquierdoDivisor = espacio.m + (conMiniatura ? LADO_FOTO : LADO_MOSAICO) + espacio.sm;

  const contenido = (
    <>
      {conMiniatura ? (
        <ImagenConFondo
          uri={foto}
          radio={radios.m}
          iconoVacio={icono}
          style={estilos.foto}
        />
      ) : icono ? (
        <View style={[estilos.mosaico, { backgroundColor: tinta.fondo }]}>
          <MaterialCommunityIcons name={icono} size={22} color={tinta.icono} />
        </View>
      ) : null}

      <View style={estilos.textos}>
        <Text
          numberOfLines={1}
          style={[tipografia.cuerpo, estilos.titulo]}
          maxFontSizeMultiplier={escalaFuenteMax.control}
        >
          {titulo}
        </Text>
        {detalle ? (
          <Text
            numberOfLines={2}
            style={[tipografia.cuerpoChico, { color: colores.textoSuave }]}
            maxFontSizeMultiplier={escalaFuenteMax.control}
          >
            {detalle}
          </Text>
        ) : null}
      </View>

      {onPress ? (
        <MaterialCommunityIcons name="chevron-right" size={24} color={colores.textoSuave} />
      ) : null}
    </>
  );

  return (
    <View style={style}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={detalle ? `${titulo}. ${detalle}` : titulo}
          accessibilityHint={accessibilityHint}
          android_ripple={{ color: colores.ondaToque }}
          style={estilos.fila}
        >
          {contenido}
        </Pressable>
      ) : (
        <View style={estilos.fila}>{contenido}</View>
      )}
      {divisor ? <View style={[estilos.divisor, { marginLeft: margenIzquierdoDivisor }]} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    minHeight: alturas.fila,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
  },
  foto: { width: LADO_FOTO, height: LADO_FOTO },
  mosaico: {
    width: LADO_MOSAICO,
    height: LADO_MOSAICO,
    borderRadius: radios.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1, minWidth: 0 },
  titulo: { color: colores.texto, fontWeight: '500' },
  divisor: { height: StyleSheet.hairlineWidth, backgroundColor: colores.borde },
});
