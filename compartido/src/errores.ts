// Convierte los errores de Supabase en mensajes en español para mostrar al usuario.

export class ErrorGuia extends Error {
  /** Código original (de Postgres, PostgREST o Auth), útil para depurar. */
  codigo?: string;
  /** Error original de Supabase. */
  original?: unknown;

  constructor(mensaje: string, codigo?: string, original?: unknown) {
    super(mensaje);
    this.name = 'ErrorGuia';
    this.codigo = codigo;
    this.original = original;
  }
}

type ErrorSupabase = { message?: string; code?: string; status?: number } | null | undefined;

const POR_CODIGO: Record<string, string> = {
  // Supabase Auth
  invalid_credentials: 'Correo o contraseña incorrectos',
  email_not_confirmed: 'Confirma tu correo antes de iniciar sesión',
  user_already_exists: 'Ya existe una cuenta con ese correo',
  email_exists: 'Ya existe una cuenta con ese correo',
  weak_password: 'La contraseña es muy débil: usa al menos 8 caracteres',
  over_email_send_rate_limit: 'Demasiados intentos. Espera un momento y vuelve a intentar',
  over_request_rate_limit: 'Demasiados intentos. Espera un momento y vuelve a intentar',
  validation_failed: 'Revisa que el correo esté bien escrito',
  session_not_found: 'Tu sesión expiró. Vuelve a iniciar sesión',
  // Postgres
  '23505': 'Ya existe un registro con ese valor',
  '23503': 'El registro está relacionado con otro que no existe o que no se puede borrar',
  '23514': 'Algún dato no tiene el formato correcto',
  '22P02': 'Algún dato no tiene el formato correcto',
  PGRST116: 'No se encontró el registro',
};

export function traducirError(error: ErrorSupabase): string {
  if (!error) return 'Ocurrió un error inesperado';
  const mensaje = error.message ?? '';
  const codigo = error.code ?? '';

  // Mensajes propios de nuestras funciones y triggers (ya vienen en español)
  if (codigo === '42501' || codigo === 'P0002' || codigo === '22023') {
    if (/row-level security|permission denied/i.test(mensaje)) {
      return 'No tienes permiso para hacer esto';
    }
    return mensaje;
  }

  if (POR_CODIGO[codigo]) return POR_CODIGO[codigo];

  if (/invalid login credentials/i.test(mensaje)) return POR_CODIGO.invalid_credentials;
  if (/email not confirmed/i.test(mensaje)) return POR_CODIGO.email_not_confirmed;
  if (/already registered/i.test(mensaje)) return POR_CODIGO.user_already_exists;
  if (/password should be at least/i.test(mensaje)) {
    return 'La contraseña debe tener al menos 6 caracteres';
  }
  if (/failed to fetch|network request failed|fetch failed/i.test(mensaje)) {
    return 'No hay conexión con el servidor. Revisa tu internet';
  }
  if (/payload too large|exceeded the maximum allowed size/i.test(mensaje)) {
    return 'El archivo es demasiado grande';
  }
  if (/mime type .* is not supported|invalid mime/i.test(mensaje)) {
    return 'Ese tipo de archivo no está permitido';
  }

  return mensaje || 'Ocurrió un error inesperado';
}

/** Lanza un ErrorGuia si la respuesta de Supabase trae error; si no, devuelve los datos. */
export function revisar<T>(respuesta: { data: T | null; error: ErrorSupabase }): T {
  if (respuesta.error) {
    throw new ErrorGuia(traducirError(respuesta.error), respuesta.error.code, respuesta.error);
  }
  return respuesta.data as T;
}

/** Igual que revisar(), pero para consultas que pueden no encontrar nada (maybeSingle). */
export function revisarOpcional<T>(respuesta: { data: T | null; error: ErrorSupabase }): T | null {
  if (respuesta.error) {
    throw new ErrorGuia(traducirError(respuesta.error), respuesta.error.code, respuesta.error);
  }
  return respuesta.data ?? null;
}
