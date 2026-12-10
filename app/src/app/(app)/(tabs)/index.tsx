
// Catálogo de lugares: búsqueda, filtro por categoría, favoritos y actualización en tiempo real.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Categoria, Lugar } from '@guia/compartido';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { api } from '@/lib/supabase';

type NombreIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function Catalogo() {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [lugares, setLugares] = useState<Lugar[] | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [favoritos, setFavoritos] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const numeroPeticion = useRef(0);

  const cargarLugares = useCallback(async () => {
    const miPeticion = ++numeroPeticion.current;
    try {
      const datos = await api.lugares.listar({
        busqueda: busqueda.trim() || undefined,
        categoriaId: categoriaId ?? undefined,
      });
      if (miPeticion !== numeroPeticion.current) return;
      setLugares(datos);
      setError(null);
    } catch (e) {
      if (miPeticion !== numeroPeticion.current) return;
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.');
    }
  }, [busqueda, categoriaId]);

  // Las categorías se cargan una sola vez.
  useEffect(() => {
    api.categorias.listar().then(setCategorias).catch(() => {});
  }, []);

  // Los favoritos se leen de nuevo cada vez que la pantalla vuelve a verse.
  useFocusEffect(
    useCallback(() => {
      api.favoritos.ids().then(setFavoritos).catch(() => {});
    }, []),
  );

  // Recarga la lista al cambiar la búsqueda o la categoría.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      void cargarLugares();
    }, busqueda ? 300 : 0);
    return () => clearTimeout(temporizador);
  }, [cargarLugares, busqueda]);

  // Actualización en tiempo real.
  const recargar = useRef(cargarLugares);
  useEffect(() => {
    recargar.current = cargarLugares;
  }, [cargarLugares]);

  useEffect(
    () =>
      api.lugares.suscribirse(() => {
        void recargar.current();
      }),
    [],
  );

  async function refrescar() {
    setRefrescando(true);
    await Promise.all([
      cargarLugares(),
      api.favoritos.ids().then(setFavoritos).catch(() => {}),
    ]);
    setRefrescando(false);
  }

  async function alternarFavorito(id: string) {
    const eraFavorito = favoritos.has(id);

    setFavoritos((actuales) => {
      const nuevos = new Set(actuales);
      if (eraFavorito) nuevos.delete(id);
      else nuevos.add(id);
      return nuevos;
    });

    try {
      await api.favoritos.alternar(id, eraFavorito);
    } catch (e) {
      setFavoritos((actuales) => {
        const nuevos = new Set(actuales);
        if (eraFavorito) nuevos.add(id);
        else nuevos.delete(id);
        return nuevos;
      });

      Alert.alert(
        'No se pudo actualizar el favorito',
        e instanceof Error ? e.message : 'Intenta de nuevo.',
      );
    }
  }

  function abrirLugar(id: string) {
    router.push({ pathname: '/(app)/lugar/[id]', params: { id, origen: 'catalogo', desde: 'catalogo' } });
  }

  const hayFiltros = busqueda.trim() !== '' || categoriaId !== null;

  return (
    <View style={s.pantalla}>
      <View style={s.buscador}>
        <MaterialCommunityIcons name="magnify" size={20} color={colores.textoSuave} />
        <TextInput
          style={s.entrada}
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar lugares"
          placeholderTextColor={colores.textoSuave}
          returnKeyType="search"
          autoCorrect={false}
        />
        {busqueda !== '' && (
          <Pressable
            onPress={() => setBusqueda('')}
            accessibilityLabel="Borrar búsqueda"
            hitSlop={8}
          >
            <MaterialCommunityIcons name="close-circle" size={20} color={colores.textoSuave} />
          </Pressable>
        )}
      </View>

      {/* Categorías horizontales con altura suficiente para mostrar los chips completos. */}
      <FlatList
        horizontal
        data={categorias}
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        style={s.categorias}
        contentContainerStyle={s.categoriasContenido}
        ListHeaderComponent={
          <Chip
            texto="Todas"
            activo={categoriaId === null}
            onPress={() => setCategoriaId(null)}
          />
        }
        renderItem={({ item }) => (
          <Chip
            texto={item.nombre}
            icono={item.icono ? (item.icono as NombreIcono) : undefined}
            colorIcono={item.color ?? undefined}
            activo={categoriaId === item.id}
            onPress={() => setCategoriaId(categoriaId === item.id ? null : item.id)}
          />
        )}
      />

      {error && <MensajeError mensaje={error} />}

      {!lugares && !error ? (
        <ActivityIndicator color={colores.primario} style={s.cargando} />
      ) : !lugares ? (
        <Boton titulo="Reintentar" variante="texto" onPress={() => void cargarLugares()} />
      ) : (
        <FlatList
          data={lugares}
          keyExtractor={(l) => l.id}
          contentContainerStyle={s.lista}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={() => void refrescar()}
              tintColor={colores.primario}
              colors={[colores.primario]}
            />
          }
          ListEmptyComponent={
            <Text style={s.vacio}>
              {hayFiltros
                ? 'No hay lugares que coincidan con tu búsqueda.'
                : 'Todavía no hay lugares publicados.'}
            </Text>
          }
          renderItem={({ item }) => (
            <TarjetaLugar
              lugar={item}
              esFavorito={favoritos.has(item.id)}
              onAbrir={() => abrirLugar(item.id)}
              onAbrirAR={() => router.push({
                pathname: '/(app)/ar/[id]',
                params: { id: item.id, origen: 'catalogo', desde: 'catalogo' },
              })}
              onAlternarFavorito={() => void alternarFavorito(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

function Chip({
  texto,
  activo,
  onPress,
  icono,
  colorIcono,
}: {
  texto: string;
  activo: boolean;
  onPress: () => void;
  icono?: NombreIcono;
  colorIcono?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, activo && s.chipActivo]}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
    >
      {icono && (
        <MaterialCommunityIcons
          name={icono}
          size={16}
          color={activo ? colores.primarioTexto : (colorIcono ?? colores.textoSuave)}
        />
      )}
      <Text
        style={[s.chipTexto, activo && s.chipTextoActivo]}
        numberOfLines={1}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

function TarjetaLugar({
  lugar,
  esFavorito,
  onAbrir,
  onAbrirAR,
  onAlternarFavorito,
}: {
  lugar: Lugar;
  esFavorito: boolean;
  onAbrir: () => void;
  onAbrirAR: () => void;
  onAlternarFavorito: () => void;
}) {
  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');

  return (
    <View style={s.tarjeta}>
      <Pressable
        onPress={onAbrir}
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${lugar.nombre}`}
      >
        {lugar.foto_portada_url ? (
          <Image source={{ uri: lugar.foto_portada_url }} style={s.foto} resizeMode="cover" />
        ) : (
          <View style={[s.foto, s.sinFoto]}>
            <MaterialCommunityIcons name="image-outline" size={36} color={colores.textoSuave} />
          </View>
        )}

        <View style={s.tarjetaCuerpo}>
          <Text style={s.nombre} numberOfLines={2}>
            {lugar.nombre}
          </Text>
          {ubicacion !== '' && (
            <Text style={s.ubicacion} numberOfLines={1}>
              {ubicacion}
            </Text>
          )}
          {!lugar.publicado && <Text style={s.borrador}>Borrador</Text>}
        </View>
      </Pressable>

      <View style={s.accionesLugar}>
        <Boton titulo="Ver ficha" variante="texto" onPress={onAbrir} />
        <Boton titulo="Ver en AR" variante="texto" onPress={onAbrirAR} />
      </View>

      <Pressable
        style={s.corazon}
        onPress={onAlternarFavorito}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={esFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      >
        <MaterialCommunityIcons
          name={esFavorito ? 'heart' : 'heart-outline'}
          size={24}
          color={esFavorito ? colores.error : colores.textoSuave}
        />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
  },

  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    backgroundColor: colores.superficie,
    borderRadius: radio,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: espacio.m,
    margin: espacio.m,
    marginBottom: espacio.s,
  },

  entrada: {
    flex: 1,
    paddingVertical: espacio.s + 2,
    color: colores.texto,
    fontSize: 16,
  },

  // En web se reserva espacio suficiente para que FlatList no recorte las cápsulas.
  categorias: {
    height: Platform.OS === 'web' ? 76 : 54,
    minHeight: Platform.OS === 'web' ? 76 : 54,
    flexGrow: 0,
    flexShrink: 0,
  },

  categoriasContenido: {
    paddingHorizontal: espacio.m,
    paddingVertical: Platform.OS === 'web' ? 10 : 6,
    gap: espacio.s,
    alignItems: 'center',
  },

  chip: {
    height: Platform.OS === 'web' ? 48 : undefined,
    minHeight: Platform.OS === 'web' ? 48 : 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    backgroundColor: colores.superficie,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'web' ? 0 : 7,
    flexShrink: 0,
  },

  chipActivo: {
    backgroundColor: colores.primario,
    borderColor: colores.primario,
  },

  chipTexto: {
    color: colores.texto,
    fontWeight: '600',
    flexShrink: 0,
  },

  chipTextoActivo: {
    color: colores.primarioTexto,
  },

  cargando: {
    marginTop: espacio.xl,
  },

  // Espacio inferior para que la barra flotante no tape las tarjetas.
  lista: {
    padding: espacio.m,
    paddingBottom: 100,
    gap: espacio.m,
  },

  vacio: {
    color: colores.textoSuave,
    textAlign: 'center',
    marginTop: espacio.xl,
  },

  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    overflow: 'hidden',
  },

  foto: {
    width: '100%',
    height: 150,
  },

  sinFoto: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.borde,
  },

  tarjetaCuerpo: {
    padding: espacio.m,
    gap: espacio.xs,
  },

  accionesLugar: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: espacio.s },

  nombre: {
    fontSize: 17,
    fontWeight: '700',
    color: colores.texto,
  },

  ubicacion: {
    color: colores.textoSuave,
  },

  borrador: {
    color: colores.textoSuave,
    fontStyle: 'italic',
  },

  corazon: {
    position: 'absolute',
    top: espacio.s,
    right: espacio.s,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 999,
    padding: espacio.s - 2,
  },
});
