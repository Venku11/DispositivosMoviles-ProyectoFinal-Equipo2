// Perfil. Provisional: muestra al usuario y permite cerrar sesión.
// Aquí se agregan después favoritos, historial y eventos próximos.
import { NOMBRE_ROL } from '@guia/compartido';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Boton } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { useSesion } from '@/contexto/Sesion';
import { desactivarNotificaciones } from '@/lib/notificaciones';
import { api } from '@/lib/supabase';

export default function Perfil() {
  const { perfil } = useSesion();
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    await desactivarNotificaciones();
    await api.auth.cerrarSesion().catch(() => {});
    setSaliendo(false);
  }

  return (
    <View style={s.pantalla}>
      <View style={s.tarjeta}>
        <Text style={s.saludo}>
          {perfil?.nombre_completo ?? perfil?.nombre_usuario ?? '…'}
        </Text>
        {perfil && (
          <Text style={s.rol}>
            {NOMBRE_ROL[perfil.rol]} · @{perfil.nombre_usuario}
          </Text>
        )}
      </View>

      <Boton titulo="Cerrar sesión" variante="texto" onPress={salir} cargando={saliendo} />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo, padding: espacio.m, gap: espacio.m },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radio, padding: espacio.m },
  saludo: { fontSize: 20, fontWeight: '700', color: colores.texto },
  rol: { marginTop: espacio.xs, color: colores.textoSuave },
});