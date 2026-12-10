// Catálogo de lugares: búsqueda, filtro por categoría, favoritos y actualización en tiempo real.
import type { Categoria, Lugar } from '@guia/compartido';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { MensajeError } from '@/componentes/Formulario';
import { esPantallaCompacta } from '@/componentes/tema';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Aparecer } from '@/ui/animaciones';
import {
  BotonCorazon,
  BotonIcono,
  CampoBusqueda,
  Chip,
  EsqueletoTarjeta,
  EstadoError,
  EstadoVacio,
  ImagenConFondo,
  Insignia,
  Lienzo,
  Tarjeta,
  Teselado,
} from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import {
  colores,
  ESCALONADO_MAX,
  espacio,
  MARGEN_PANTALLA,
  radios,
  tipografia,
} from '@/ui/tokens';
import { api } from '@/lib/supabase';

// A partir de este ancho (tableta, plegable) la lista pasa a dos columnas.
const ANCHO_DOS_COLUMNAS = 600;
const ALTO_FOTO = 144;

export default function Catalogo() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const compacta = esPantallaCompacta(width, height);
  const anchoUtil = width - left - right;
  const margen = compacta ? espacio.sm : MARGEN_PANTALLA;
  const { rellenoContenido } = useEspacioBarra();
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

  function abrirAR(id: string) {
    router.push({ pathname: '/(app)/ar/[id]', params: { id, origen: 'catalogo', desde: 'catalogo' } });
  }

  const hayFiltros = busqueda.trim() !== '' || categoriaId !== null;

  // Solo presentación: nombre y color de la categoría de cada tarjeta, y columnas.
  const categoriaPorId = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias]);
  const columnas = anchoUtil >= ANCHO_DOS_COLUMNAS ? 2 : 1;
  const anchoColumna =
    columnas === 2 ? (anchoUtil - margen * 2 - espacio.ml) / 2 : undefined;
  const margenLista = { paddingHorizontal: margen };

  return (
    <Lienzo style={{ paddingLeft: left, paddingRight: right }}>
      <CampoBusqueda valor={busqueda} onCambio={setBusqueda} style={[s.buscador, { marginHorizontal: margen }]} />

      {/* Categorías horizontales: chips de 40 dp con 4 dp de margen para su zona táctil. */}
      <FlatList
        horizontal
        data={categorias}
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        style={s.categorias}
        contentContainerStyle={[s.categoriasContenido, margenLista]}
        ListHeaderComponent={
          <Chip
            texto="Todas"
            compacto={compacta}
            activo={categoriaId === null}
            onPress={() => setCategoriaId(null)}
          />
        }
        renderItem={({ item }) => (
          <Chip
            texto={item.nombre}
            compacto={compacta}
            colorCategoria={item.color ?? null}
            activo={categoriaId === item.id}
            onPress={() => setCategoriaId(categoriaId === item.id ? null : item.id)}
          />
        )}
      />

      {error && lugares ? <MensajeError mensaje={error} /> : null}

      {!lugares && !error ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Cargando lugares"
          style={[s.lista, margenLista, s.esqueletos]}
        >
          {Array.from({ length: columnas === 2 ? 4 : 3 }, (_, i) => (
            <EsqueletoTarjeta key={i} style={{ width: anchoColumna ?? '100%' }} />
          ))}
        </View>
      ) : !lugares ? (
        <EstadoError mensaje={error ?? ''} onReintentar={() => void cargarLugares()} />
      ) : (
        <FlatList
          key={`columnas-${columnas}`}
          data={lugares}
          keyExtractor={(l) => l.id}
          numColumns={columnas}
          columnWrapperStyle={columnas === 2 ? s.columnas : undefined}
          contentContainerStyle={[s.lista, margenLista, { paddingBottom: rellenoContenido }]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={() => void refrescar()}
              tintColor={colores.primario}
              colors={[colores.primario]}
              progressBackgroundColor={colores.superficie}
            />
          }
          ListEmptyComponent={
            <EstadoVacio
              titulo={
                hayFiltros
                  ? 'No hay lugares que coincidan con tu búsqueda.'
                  : 'Todavía no hay lugares publicados.'
              }
              style={s.vacio}
            />
          }
          renderItem={({ item, index }) => (
            <Aparecer
              id={item.id}
              indice={index}
              animar={index <= ESCALONADO_MAX}
              style={{ width: anchoColumna }}
            >
              <TarjetaLugar
                lugar={item}
                compacta={compacta}
                categoria={item.categoria_id != null ? categoriaPorId.get(item.categoria_id) : undefined}
                esFavorito={favoritos.has(item.id)}
                onAbrir={() => abrirLugar(item.id)}
                onAbrirAR={() => abrirAR(item.id)}
                onAlternarFavorito={() => void alternarFavorito(item.id)}
              />
            </Aparecer>
          )}
        />
      )}
    </Lienzo>
  );
}

function TarjetaLugar({
  lugar,
  compacta,
  categoria,
  esFavorito,
  onAbrir,
  onAbrirAR,
  onAlternarFavorito,
}: {
  lugar: Lugar;
  compacta: boolean;
  categoria?: Categoria;
  esFavorito: boolean;
  onAbrir: () => void;
  onAbrirAR: () => void;
  onAlternarFavorito: () => void;
}) {
  const ubicacion = [lugar.edificio, lugar.piso].filter(Boolean).join(' · ');
  // La tarjeta es un solo botón para el lector de pantalla: su etiqueta lleva también
  // lo que la vista muestra con texto o insignias (categoría, ubicación, AR, borrador).
  const etiqueta = [
    `Abrir ${lugar.nombre}`,
    categoria?.nombre,
    ubicacion,
    lugar.modelo_url ? 'Con realidad aumentada' : null,
    !lugar.publicado ? 'Borrador' : null,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Tarjeta variante="clay" onPress={onAbrir} accessibilityLabel={etiqueta}>
      <View>
        <ImagenConFondo
          uri={lugar.foto_portada_url}
          radio={radios.campo}
          style={[s.foto, compacta && s.fotoCompacta]}
        />

        {lugar.modelo_url ? (
          <Insignia variante="ar" texto="AR" icono="cube-scan" style={s.insigniaAR} />
        ) : null}

        <BotonCorazon esFavorito={esFavorito} onPress={onAlternarFavorito} style={s.corazon} />
      </View>

      <View style={[s.tarjetaCuerpo, compacta && s.tarjetaCuerpoCompacto]}>
        <View style={s.tarjetaTextos}>
          <Text style={[tipografia.subtitulo, s.nombre]} numberOfLines={compacta ? undefined : 2}>
            {lugar.nombre}
          </Text>
          {categoria ? (
            <View style={s.lineaCategoria}>
              <Teselado tamano={14} color={categoria.color} />
              <Text style={[tipografia.cuerpoChico, s.detalle, s.categoriaTexto]} numberOfLines={compacta ? undefined : 1}>
                {categoria.nombre}
              </Text>
            </View>
          ) : null}
          {ubicacion !== '' && (
            <Text style={[tipografia.cuerpoChico, s.detalle]} numberOfLines={compacta ? undefined : 1}>
              {ubicacion}
            </Text>
          )}
          {!lugar.publicado && <Insignia variante="borrador" texto="Borrador" />}
        </View>
        {/* Solo los lugares con modelo 3D: botón de ícono a la derecha del texto (no ocupa una
            fila propia). Abre el visor AR sin pasar por la ficha. */}
        {lugar.modelo_url ? (
          <BotonIcono
            icono="cube-scan"
            etiqueta={`Ver ${lugar.nombre} en realidad aumentada`}
            variante="clay"
            onPress={onAbrirAR}
          />
        ) : null}
      </View>
    </Tarjeta>
  );
}

const s = StyleSheet.create({
  buscador: {
    marginTop: espacio.s,
  },

  // Alto = chip (40) + 4 dp arriba y abajo para su zona táctil de 48 dp.
  categorias: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: espacio.sm,
  },

  categoriasContenido: {
    paddingVertical: espacio.xs,
    gap: espacio.s,
    alignItems: 'center',
  },

  // Separación de 20 dp entre tarjetas: las sombras de arcilla necesitan aire.
  lista: {
    paddingTop: espacio.s,
    gap: espacio.ml,
  },

  esqueletos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  columnas: {
    gap: espacio.ml,
  },

  vacio: {
    flex: 0,
    paddingVertical: espacio.xl,
  },

  foto: {
    width: '100%',
    height: ALTO_FOTO,
  },
  fotoCompacta: { height: 112 },

  insigniaAR: {
    position: 'absolute',
    top: espacio.s,
    left: espacio.s,
  },

  corazon: {
    position: 'absolute',
    top: espacio.xs,
    right: espacio.xs,
  },

  tarjetaCuerpo: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: espacio.s,
    paddingHorizontal: espacio.m,
    paddingTop: espacio.sm,
    paddingBottom: espacio.sm,
  },

  tarjetaTextos: {
    flex: 1,
    minWidth: 0,
    gap: espacio.s,
  },
  tarjetaCuerpoCompacto: { paddingHorizontal: espacio.sm, gap: espacio.xs },

  nombre: {
    color: colores.texto,
  },

  lineaCategoria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
  },

  categoriaTexto: {
    flexShrink: 1,
  },

  detalle: {
    color: colores.textoSuave,
  },
});
