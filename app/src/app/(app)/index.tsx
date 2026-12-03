// Pantalla de inicio provisional del Sprint 1: comprueba que la sesión, el perfil,
// el rol y la conexión a la base de datos funcionan. El Sprint 2 la reemplaza por el catálogo.
import { NOMBRE_ROL, type Lugar } from '@guia/compartido';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { useSesion } from '@/contexto/Sesion';
import { activarNotificaciones, desactivarNotificaciones } from '@/lib/notificaciones';
import { api } from '@/lib/supabase';

export default function Inicio() {
  const { perfil } = useSesion();
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    api.lugares.listar().then(setLugares).catch((e: Error) => setError(e.message));
    void activarNotificaciones();
    // Lo que el admin publique o edite en el panel aparece aquí sin recargar.
    return api.lugares.suscribirse(() => {
      api.lugares.listar().then(setLugares).catch(() => {});
    });
  }, []);

  async function salir() {
    setSaliendo(true);
    await desactivarNotificaciones();
    await api.auth.cerrarSesion().catch(() => {});
    setSaliendo(false);
  }

  return (
    <View style={s.pantalla}>
      <View style={s.tarjeta}>
        <Text style={s.saludo}>Hola, {perfil?.nombre_completo ?? perfil?.nombre_usuario ?? '…'}</Text>
        {perfil && <Text style={s.rol}>{NOMBRE_ROL[perfil.rol]} · @{perfil.nombre_usuario}</Text>}
      </View>

      <Text style={s.seccion}>Lugares del recorrido</Text>
      <MensajeError mensaje={error} />
      {!lugares && !error ? (
        <ActivityIndicator color={colores.primario} />
      ) : (
        <FlatList
          data={lugares ?? []}
          keyExtractor={(l) => l.id}
          ListEmptyComponent={<Text style={s.vacio}>Todavía no hay lugares publicados.</Text>}
          renderItem={({ item }) => (
            <View style={s.fila}>
              <Text style={s.nombre}>{item.nombre}</Text>
              {!item.publicado && <Text style={s.borrador}>Borrador</Text>}
            </View>
          )}
        />
      )}

      <Boton titulo="Cerrar sesión" variante="texto" onPress={salir} cargando={saliendo} />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo, padding: espacio.m, gap: espacio.m },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radio, padding: espacio.m },
  saludo: { fontSize: 20, fontWeight: '700', color: colores.texto },
  rol: { marginTop: espacio.xs, color: colores.textoSuave },
  seccion: { fontSize: 16, fontWeight: '700', color: colores.texto },
  fila: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.m,
    marginBottom: espacio.s,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nombre: { fontSize: 16, color: colores.texto },
  borrador: { color: colores.textoSuave, fontStyle: 'italic' },
  vacio: { color: colores.textoSuave, textAlign: 'center', marginTop: espacio.l },
});
