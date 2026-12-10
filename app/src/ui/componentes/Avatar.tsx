// Avatar circular de arcilla índigo con la inicial del nombre; con foto, la foto va
// dentro del círculo. El envoltorio lleva la sombra y el interior recorta.
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { arcilla } from '../tokens/sombras';
import { tipografia } from '../tokens/tipografia';

export type AvatarProps = {
  uri?: string | null;
  inicial: string;
  tamano?: number;
  // Texto para lectores de pantalla (por ejemplo, el nombre). Sin él es decorativo.
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Avatar({ uri, inicial, tamano = 56, accessibilityLabel, style }: AvatarProps) {
  const [fallo, setFallo] = useState(false);
  const letra = inicial.trim().charAt(0).toUpperCase() || '?';
  const conFoto = Boolean(uri) && !fallo;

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
      <View style={[estilos.interior, { borderRadius: tamano / 2 }]}>
        {conFoto ? (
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
