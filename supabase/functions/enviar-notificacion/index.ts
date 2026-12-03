// =====================================================================
// Edge Function: enviar-notificacion
// Envía una notificación push (Expo) a todos los dispositivos registrados
// cuando un administrador publica un evento.
//
// Llamada desde el panel web (solo admin):
//   await supabase.functions.invoke('enviar-notificacion', { body: { evento_id } })
//
// Respuesta: { enviados, fallidos, tokens_eliminados }
// =====================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TAMANO_LOTE = 100; // Expo acepta hasta 100 mensajes por petición

function responder(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

// Lee las claves nuevas (sb_publishable / sb_secret) y, si no existen, las antiguas.
function clave(tipo: 'publica' | 'secreta'): string {
  const nuevas = Deno.env.get(tipo === 'publica' ? 'SUPABASE_PUBLISHABLE_KEYS' : 'SUPABASE_SECRET_KEYS');
  if (nuevas) {
    try {
      const valor = JSON.parse(nuevas)['default'];
      if (valor) return valor;
    } catch { /* usa la antigua */ }
  }
  return Deno.env.get(tipo === 'publica' ? 'SUPABASE_ANON_KEY' : 'SUPABASE_SERVICE_ROLE_KEY')!;
}

function formatearFecha(iso: string) {
  return new Date(iso).toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ error: 'Usa POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const authorization = req.headers.get('Authorization') ?? '';

  // 1. ¿Quién llama? Debe ser un administrador con sesión iniciada.
  const clienteUsuario = createClient(url, clave('publica'), {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data: usuario, error: errorUsuario } = await clienteUsuario.auth.getUser();
  if (errorUsuario || !usuario.user) return responder({ error: 'Inicia sesión' }, 401);

  const { data: esAdmin } = await clienteUsuario.rpc('es_admin');
  if (!esAdmin) return responder({ error: 'Solo un administrador puede enviar notificaciones' }, 403);

  // 2. Evento a notificar
  let eventoId: string | undefined;
  try {
    eventoId = (await req.json())?.evento_id;
  } catch { /* cuerpo vacío */ }
  if (!eventoId) return responder({ error: 'Falta evento_id' }, 400);

  const admin = createClient(url, clave('secreta'), { auth: { persistSession: false } });

  const { data: evento, error: errorEvento } = await admin
    .from('eventos')
    .select('id, titulo, inicio, publicado, lugares(nombre)')
    .eq('id', eventoId)
    .maybeSingle();
  if (errorEvento) return responder({ error: errorEvento.message }, 500);
  if (!evento) return responder({ error: 'El evento no existe' }, 404);
  if (!evento.publicado) return responder({ error: 'Publica el evento antes de notificarlo' }, 400);

  // 3. Dispositivos registrados
  const { data: dispositivos, error: errorDisp } = await admin.from('dispositivos').select('token');
  if (errorDisp) return responder({ error: errorDisp.message }, 500);

  const lugar = (evento as { lugares?: { nombre?: string } | null }).lugares?.nombre;
  const cuerpo = `${formatearFecha(evento.inicio)}${lugar ? ' · ' + lugar : ''}`;
  const tokens = (dispositivos ?? []).map((d) => d.token as string);

  let enviados = 0;
  let fallidos = 0;
  const tokensInvalidos: string[] = [];

  for (let i = 0; i < tokens.length; i += TAMANO_LOTE) {
    const lote = tokens.slice(i, i + TAMANO_LOTE);
    const mensajes = lote.map((to) => ({
      to,
      title: evento.titulo,
      body: cuerpo,
      sound: 'default',
      data: { tipo: 'evento', evento_id: evento.id },
    }));

    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(mensajes),
      });
      const json = await res.json();
      const tickets: Array<{ status: string; details?: { error?: string } }> = json?.data ?? [];
      tickets.forEach((t, idx) => {
        if (t.status === 'ok') {
          enviados++;
        } else {
          fallidos++;
          if (t.details?.error === 'DeviceNotRegistered') tokensInvalidos.push(lote[idx]);
        }
      });
    } catch (_e) {
      fallidos += lote.length;
    }
  }

  // 4. Limpieza de tokens que ya no existen y marca del evento
  if (tokensInvalidos.length > 0) {
    await admin.from('dispositivos').delete().in('token', tokensInvalidos);
  }
  await admin.from('eventos').update({ notificado_en: new Date().toISOString() }).eq('id', evento.id);

  return responder({ enviados, fallidos, tokens_eliminados: tokensInvalidos.length });
});
