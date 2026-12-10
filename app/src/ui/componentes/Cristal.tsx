// Fuente única de la receta de cristal. Solo se usa donde detrás hay contenido vivo
// (cámara, mapa, listas con scroll, fotos, modelo 3D) y máximo una capa por región.
// Nunca lleva `elevation` ni `overflow: 'hidden'` (lleva sombra); si hay que recortar
// hijos, se pone un interior que recorte.
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { radios } from '../tokens/espaciado';
import { cristal } from '../tokens/sombras';

export type TonoCristal = 'claro' | 'oscuro';

export type CristalProps = Omit<ViewProps, 'style' | 'children'> & {
  tono?: TonoCristal;
  radio?: number;
  // Reservado: el desenfoque real no está implementado (decisión de diseño) y debe
  // quedar apagado.
  desenfoque?: false;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function estiloCristal(tono: TonoCristal, radio: number): ViewStyle {
  return { ...cristal[tono], borderRadius: radio };
}

export function Cristal({
  tono = 'claro',
  radio = radios.l,
  desenfoque: _desenfoque,
  style,
  children,
  ...resto
}: CristalProps) {
  return (
    <View {...resto} style={[estiloCristal(tono, radio), style]}>
      {children}
    </View>
  );
}
