// Fondo de pantalla (`fondo`), barra de estado y relleno inferior de la barra flotante.
// No sustituye a `Pantalla` de Formulario.tsx (que además hace scroll y evita el teclado).
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { useEspacioBarra } from '../hooks/useEspacioBarra';
import { colores } from '../tokens/colores';

export type EstatusLienzo = 'oscuro' | 'claro';

export type LienzoProps = {
  // Color de los íconos de la barra de estado: `oscuro` sobre fondo claro (lo normal),
  // `claro` sobre la cámara o el visor.
  estatus?: EstatusLienzo;
  // Reserva abajo el espacio de la barra de pestañas flotante.
  conBarra?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Lienzo({ estatus = 'oscuro', conBarra = false, children, style }: LienzoProps) {
  const { rellenoContenido } = useEspacioBarra();

  return (
    <View style={[estilos.base, conBarra && { paddingBottom: rellenoContenido }, style]}>
      <StatusBar style={estatus === 'claro' ? 'light' : 'dark'} />
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { flex: 1, backgroundColor: colores.fondo },
});
