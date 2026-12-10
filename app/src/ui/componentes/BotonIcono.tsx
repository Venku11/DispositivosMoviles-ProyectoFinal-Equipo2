// Botón circular de ícono: regresar, cerrar, corazón, ubicación, satelital.
// `etiqueta` es obligatoria (lectores de pantalla). Mide al menos 48 dp.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { StyleProp, ViewStyle } from 'react-native';

import { Presionable } from '../animaciones/Presionable';
import { colores } from '../tokens/colores';
import { ALTURA_TACTIL } from '../tokens/espaciado';
import { arcilla, cristal } from '../tokens/sombras';
import type { NombreIcono } from './tipos';

// `planoOscuro` (ícono blanco sin fondo) es para botones dentro de un panel de cristal
// oscuro, donde otra capa de cristal apilaría dos vidrios.
export type VarianteBotonIcono = 'cristalClaro' | 'cristalOscuro' | 'clay' | 'plano' | 'planoOscuro';

export type BotonIconoProps = {
  icono: NombreIcono;
  etiqueta: string;
  onPress: () => void;
  variante?: VarianteBotonIcono;
  // Estado "encendido" (favorito lleno, capa satelital activa).
  activo?: boolean;
  tamano?: number;
  deshabilitado?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const MATERIAL: Record<VarianteBotonIcono, ViewStyle> = {
  cristalClaro: cristal.claro,
  cristalOscuro: cristal.oscuro,
  clay: arcilla.tarjeta,
  plano: { backgroundColor: colores.transparente },
  planoOscuro: { backgroundColor: colores.transparente },
};

function colorIcono(variante: VarianteBotonIcono, activo: boolean): string {
  if (variante === 'cristalOscuro' || variante === 'planoOscuro') {
    return activo ? colores.favoritoSobreOscuro : colores.textoSobreOscuro;
  }
  return activo ? colores.secundario : colores.primario;
}

export function BotonIcono({
  icono,
  etiqueta,
  onPress,
  variante = 'plano',
  activo,
  tamano = ALTURA_TACTIL,
  deshabilitado = false,
  accessibilityHint,
  style,
}: BotonIconoProps) {
  const lado = Math.max(tamano, ALTURA_TACTIL);

  return (
    <Presionable
      onPress={onPress}
      disabled={deshabilitado}
      conOnda={variante === 'plano' || variante === 'planoOscuro'}
      opacidad={deshabilitado ? 0.45 : 1}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: deshabilitado, selected: activo }}
      style={[MATERIAL[variante], { width: lado, height: lado, borderRadius: lado / 2 }, style]}
      estiloInterior={{
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: lado / 2,
      }}
    >
      <MaterialCommunityIcons
        name={icono}
        size={24}
        color={colorIcono(variante, activo === true)}
      />
    </Presionable>
  );
}
