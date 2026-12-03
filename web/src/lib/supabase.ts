// Cliente de Supabase y API para todo el panel. Importa `api` desde aquí.
import { crearApi, crearClienteGuia } from '@guia/compartido';

export const supabase = crearClienteGuia(
  import.meta.env.VITE_SUPABASE_URL ?? '',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '',
  { detectarSesionEnUrl: true }, // necesario para el enlace de "restablecer contraseña"
);

export const api = crearApi(supabase);
