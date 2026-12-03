// =====================================================================
// Crea (o actualiza) tres cuentas de demostración, una por rol.
//
// Uso, desde la carpeta raíz del repositorio:
//   node --env-file=.env scripts/crear-usuarios-demo.mjs
//
// Necesita en .env:
//   SUPABASE_URL=https://xxxx.supabase.co
//   SUPABASE_SECRET_KEY=sb_secret_...   (o la service_role key antigua)
//
// La SECRET KEY nunca se sube a GitHub ni se pone en la app o en la web.
// =====================================================================
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const claveSecreta = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
const contrasena = process.env.DEMO_PASSWORD ?? 'GuiaCampus2026!';

if (!url || !claveSecreta) {
  console.error('Falta SUPABASE_URL o SUPABASE_SECRET_KEY en el archivo .env');
  process.exit(1);
}

const admin = createClient(url, claveSecreta, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cuentas = [
  { correo: 'admin@guia-campus.demo',     nombre_usuario: 'admin_demo',     nombre_completo: 'Administrador Demo', rol: 'admin' },
  { correo: 'guia@guia-campus.demo',      nombre_usuario: 'guia_demo',      nombre_completo: 'Guía Demo',          rol: 'guia' },
  { correo: 'visitante@guia-campus.demo', nombre_usuario: 'visitante_demo', nombre_completo: 'Visitante Demo',     rol: 'visitante' },
];

async function buscarPorCorreo(correo) {
  for (let pagina = 1; pagina < 50; pagina++) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw error;
    const encontrado = data.users.find((u) => u.email === correo);
    if (encontrado) return encontrado;
    if (data.users.length < 200) return null;
  }
  return null;
}

for (const c of cuentas) {
  let usuario = await buscarPorCorreo(c.correo);

  if (!usuario) {
    const { data, error } = await admin.auth.admin.createUser({
      email: c.correo,
      password: contrasena,
      email_confirm: true,
      user_metadata: { nombre_usuario: c.nombre_usuario, nombre_completo: c.nombre_completo },
    });
    if (error) {
      console.error(`No se pudo crear ${c.correo}: ${error.message}`);
      continue;
    }
    usuario = data.user;
    console.log(`Creado ${c.correo}`);
  } else {
    await admin.auth.admin.updateUserById(usuario.id, { password: contrasena });
    console.log(`Ya existía ${c.correo} (contraseña restablecida)`);
  }

  const { error: errorRol } = await admin
    .from('perfiles')
    .update({ rol: c.rol })
    .eq('id', usuario.id);
  if (errorRol) console.error(`  No se pudo asignar el rol ${c.rol}: ${errorRol.message}`);
  else console.log(`  Rol: ${c.rol}`);
}

console.log(`\nContraseña de las tres cuentas: ${contrasena}`);
