import { Stack } from 'expo-router';
import { colores } from '@/ui/tokens';

export const unstable_settings = { initialRouteName: 'iniciar-sesion' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.fondo },
      }}
    />
  );
}
