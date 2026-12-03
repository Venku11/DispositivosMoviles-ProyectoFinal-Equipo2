// Cliente de Supabase y API para toda la app. Importa `api` desde aquí.
import 'expo-sqlite/localStorage/install';
import { AppState, type AppStateStatus } from 'react-native';
import { crearApi, crearClienteGuia } from '@guia/compartido';

export const supabase = crearClienteGuia(
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  { almacenamiento: localStorage, detectarSesionEnUrl: false },
);

export const api = crearApi(supabase);

// Renueva el token solo mientras la app está en primer plano (recomendación de Supabase).
AppState.addEventListener('change', (estado: AppStateStatus) => {
  if (estado === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
