// Avatar circular de arcilla índigo con la inicial del nombre; con foto, la foto va
// dentro del círculo; con `icono`, un ícono blanco sobre `colorFondo` (avatar elegido en el
// perfil). El envoltorio lleva la sombra y el interior recorta.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { arcilla } from '../tokens/sombras';
import { tipografia } from '../tokens/tipografia';
import type { NombreIcono } from './tipos';

export type AvatarProps = {
  uri?: string | null;
  inicial: string;
  // Ícono en lugar de foto o inicial; `colorFondo` pinta el círculo (por omisión, la arcilla).
  icono?: NombreIcono | null;
  colorFondo?: string;
  tamano?: number;
  // Texto para lectores de pantalla (por ejemplo, el nombre). Sin él es decorativo.
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Avatar({
  uri,
  inicial,
  icono,
  colorFondo,
  tamano = 56,
  accessibilityLabel,
  style,
}: AvatarProps) {
  const [fallo, setFallo] = useState(false);
  const letra = inicial.trim().charAt(0).toUpperCase() || '?';
  const conFoto = !icono && Boolean(uri) && !fallo;

  useEffect(() => {
    setFallo(false);
  }, [uri]);

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[arcilla.botonPrimario, { width: tamano, height: tamano, borderRadius: tamano / 2 }, style]}
    >
      <View
        style={[
          estilos.interior,
          { borderRadius: tamano / 2 },
          colorFondo ? { backgroundColor: colorFondo } : null,
        ]}
      >
        {icono ? (
          <MaterialCommunityIcons
            name={icono}
            size={Math.round(tamano * 0.52)}
            color={colores.primarioTexto}
          />
        ) : conFoto ? (
          <Image
            source={{ uri: uri as string }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setFallo(true)}
          />
        ) : (
          <Text
            style={[
              tipografia.encabezado,
              { color: colores.primarioTexto, fontSize: Math.round(tamano * 0.42), lineHeight: undefined },
            ]}
            maxFontSizeMultiplier={1.2}
          >
            {letra}
          </Text>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  interior: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
