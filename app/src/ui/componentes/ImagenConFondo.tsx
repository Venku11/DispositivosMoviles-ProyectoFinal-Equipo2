// Imagen con fondo `superficieSuave` mientras carga (o si falla) y fundido de 200 ms al
// terminar de cargar. Sin dependencias nuevas: usa `Image` de React Native.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  View,
  type ImageResizeMode,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colores } from '../tokens/colores';
import type { NombreIcono } from './tipos';

const DURACION_FUNDIDO = 200;

export type ImagenConFondoProps = {
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  radio?: number;
  // Ícono que se muestra sin imagen o si no cargó.
  iconoVacio?: NombreIcono;
  resizeMode?: ImageResizeMode;
  // Texto alternativo. Sin él, la imagen se trata como decorativa.
  accessibilityLabel?: string;
};

export function ImagenConFondo({
  uri,
  style,
  radio = 0,
  iconoVacio = 'image-outline',
  resizeMode = 'cover',
  accessibilityLabel,
}: ImagenConFondoProps) {
  const [fallo, setFallo] = useState(false);
  const opacidad = useRef(new Animated.Value(0)).current;
  const hayImagen = Boolean(uri) && !fallo;

  // Una imagen nueva vuelve a empezar desde el fondo.
  useEffect(() => {
    setFallo(false);
    opacidad.setValue(0);
  }, [uri, opacidad]);

  const alCargar = () => {
    Animated.timing(opacidad, {
      toValue: 1,
      duration: DURACION_FUNDIDO,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View
      style={[estilos.base, { borderRadius: radio }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      {!hayImagen ? (
        <MaterialCommunityIcons name={iconoVacio} size={28} color={colores.bordeCampo} />
      ) : null}
      {hayImagen ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacidad }]}>
          <Image
            source={{ uri: uri as string }}
            style={StyleSheet.absoluteFill}
            resizeMode={resizeMode}
            onLoad={alCargar}
            onError={() => setFallo(true)}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: {
    backgroundColor: colores.superficieSuave,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
