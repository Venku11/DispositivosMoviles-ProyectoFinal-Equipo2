// Las pantallas de detalle (lugar, evento, visor) no tienen barra de pestañas: su propia
// barra de acciones se ancla a esta distancia del borde físico.
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MARGEN_BARRA } from '../tokens/espaciado';

export function useEspacioDock(): number {
  const { bottom } = useSafeAreaInsets();
  return bottom + MARGEN_BARRA;
}
