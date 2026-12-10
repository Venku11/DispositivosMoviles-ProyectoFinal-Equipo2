import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

// Un solo set de íconos en toda la app: MaterialCommunityIcons.
export type NombreIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];
