// Ficha viva (Sprint 4): la tarjeta con los datos del lugar y la capa que la dibuja sobre la cámara.
// Toda la lógica está en useFichaViva.ts; aquí solo se dibuja.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { LugarDetalle } from '@guia/compartido';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { calcularAnchoFicha, type FichaViva } from '@/componentes/useFichaViva';
import { usePopCorazon, useMovimientoReducido } from '@/ui/animaciones';
import { AvisoFlotante, BotonIcono, Boton, Cristal } from '@/ui/componentes';
import type { NombreIcono } from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import {
  colorCategoriaSeguro,
  colores,
  curva,
  duracion,
  espacio,
  radios,
  tipografia,
} from '@/ui/tokens';

const ICONO_POR_DEFECTO: NombreIcono = 'map-marker';

// Mosaico de categoría de la cabecera.
const LADO_MOSAICO = 40;
const ESCALA_ENTRADA = 0.94;
const OPACIDAD_ENTRADA = 0.5;

// `categoria.icono` es un texto libre: solo se usa si existe en la fuente de íconos.
function iconoDeCategoria(nombre: string | null | undefined): NombreIcono {
  if (nombre && nombre in MaterialCommunityIcons.glyphMap) return nombre as NombreIcono;
  return ICONO_POR_DEFECTO;
}

export function FichaAR({
  lugar,
  lineaEvento,
  esFavorito,
  fijada,
  ancho,
  onFijar,
  onSoltar,
  onFavorito,
  onVerDetalle,
  onVerAR,
}: {
  lugar: LugarDetalle;
  lineaEvento: string | null;
  esFavorito: boolean;
  fijada: boolean;
  ancho: number;
  onFijar: () => void;
  onSoltar: () => void;
  onFavorito: () => void;
  onVerDetalle: () => void;
  onVerAR: () => void;
}) {
  const reducido = useMovimientoReducido();
  const popCorazon = usePopCorazon(esFavorito);
  const colorCategoria = colorCategoriaSeguro(lugar.categoria?.color);
  const ubicacion = [lugar.edificio?.trim(), lugar.piso?.trim()].filter(Boolean).join(' · ');
  const descripcion = lugar.descripcion?.trim();
  const categoria = lugar.categoria?.nombre
    ? `${lugar.categoria.nombre}${!lugar.publicado ? ' · Borrador' : ''}`
    : !lugar.publicado
      ? 'Borrador'
      : null;

  // Aparición propia de la ficha (valor propio: no toca `ficha.opacidad` ni `posFicha`).
  // Solo `opacity` y `transform`, con el driver nativo. Sin movimiento: solo fundido corto.
  const entrada = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animacion = Animated.timing(entrada, {
      toValue: 1,
      duration: reducido ? duracion.reducida : duracion.normal,
      easing: curva.entrada,
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [entrada, reducido]);

  const estiloEntrada = useMemo(
    () => ({
      opacity: entrada.interpolate({ inputRange: [0, 1], outputRange: [OPACIDAD_ENTRADA, 1] }),
      transform: reducido
        ? []
        : [{ scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [ESCALA_ENTRADA, 1] }) }],
    }),
    [entrada, reducido],
  );

  // Texto que lee el lector de pantalla al llegar a la tarjeta (las acciones se leen aparte).
  const resumen = [lugar.nombre, categoria, ubicacion, lineaEvento].filter(Boolean).join('. ');

  return (
    <Animated.View style={estiloEntrada}>
      <Cristal tono="oscuro" radio={radios.l} style={{ width: ancho }}>
        {/* Tocar la ficha la fija abajo; ya fijada, el toque no hace nada (se suelta con la ✕). */}
        <Pressable
          onPress={fijada ? undefined : onFijar}
          // Solo en Android: en iOS una tarjeta accesible ocultaría los botones hijos.
          accessible={Platform.OS === 'android'}
          accessibilityRole={fijada ? undefined : 'button'}
          accessibilityLabel={resumen}
          accessibilityHint={fijada ? undefined : 'Fija la ficha en la parte inferior'}
          style={s.tarjeta}
        >
          <View style={s.encabezado}>
            <View style={[s.mosaico, { backgroundColor: colorCategoria }]}>
              <MaterialCommunityIcons
                name={iconoDeCategoria(lugar.categoria?.icono)}
                size={22}
                color={colores.textoSobreOscuro}
              />
            </View>
            <View style={s.titulos}>
              <Text style={[tipografia.subtitulo, s.nombre]} numberOfLines={2}>
                {lugar.nombre}
              </Text>
              {categoria ? (
                <Text style={[tipografia.cuerpoChico, s.categoria]} numberOfLines={1}>
                  {categoria}
                </Text>
              ) : null}
            </View>
            <Animated.View style={popCorazon}>
              <BotonIcono
                icono={esFavorito ? 'heart' : 'heart-outline'}
                etiqueta={esFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
                variante="planoOscuro"
                activo={esFavorito}
                onPress={onFavorito}
              />
            </Animated.View>
            {fijada && (
              <BotonIcono
                icono="close"
                etiqueta="Soltar la ficha"
                variante="planoOscuro"
                onPress={onSoltar}
              />
            )}
          </View>

          {ubicacion || descripcion || lineaEvento ? (
            <View style={s.cuerpo}>
              {ubicacion ? (
                <View style={s.fila}>
                  <MaterialCommunityIcons
                    name="map-marker-outline"
                    size={16}
                    color={colores.textoSuaveSobreOscuro}
                  />
                  <Text style={[tipografia.cuerpoChico, s.textoSuave]} numberOfLines={1}>
                    {ubicacion}
                  </Text>
                </View>
              ) : null}

              {descripcion ? (
                <Text style={[tipografia.cuerpoChico, s.descripcion]} numberOfLines={2}>
                  {descripcion}
                </Text>
              ) : null}

              {lineaEvento ? (
                <View style={s.fila}>
                  <MaterialCommunityIcons
                    name="calendar-clock"
                    size={16}
                    color={colores.acentoSobreOscuro}
                  />
                  <Text style={[tipografia.etiqueta, s.evento]} numberOfLines={2}>
                    {lineaEvento}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={s.acciones}>
            <Boton
              titulo="Ver detalle"
              variante="claro"
              onPress={onVerDetalle}
              style={s.accion}
            />
            {lugar.modelo_url ? (
              <Boton
                titulo="Ver en AR"
                variante="ar"
                compacto
                onPress={onVerAR}
                style={s.accion}
              />
            ) : null}
          </View>
        </Pressable>
      </Cristal>
    </Animated.View>
  );
}

/**
 * Capa que se dibuja encima de la cámara: aviso temporal, marco sobre el QR y ficha.
 * Debe ir dentro de la zona de la cámara; ocupa toda esa zona y deja pasar los toques.
 */
export function CapaAR({ ficha }: { ficha: FichaViva }) {
  const { lugar, fijada, anclada, aviso, zona } = ficha;
  const ancho = calcularAnchoFicha(zona.ancho);
  const { top } = useSafeAreaInsets();
  const { anclaSobreBarra } = useEspacioBarra();

  const tarjeta = lugar ? (
    <FichaAR
      lugar={lugar}
      lineaEvento={ficha.lineaEvento}
      esFavorito={ficha.esFavorito}
      fijada={fijada}
      ancho={ancho}
      onFijar={ficha.fijar}
      onSoltar={ficha.soltar}
      onFavorito={() => void ficha.alternarFavorito(lugar.id)}
      onVerDetalle={() => ficha.verDetalle(lugar.id)}
      onVerAR={() => ficha.verAR(lugar.id)}
    />
  ) : null;

  return (
    <View style={s.capa} onLayout={ficha.alMedirZona}>
      {aviso ? (
        <View style={[s.avisoContenedor, { top: top + espacio.sm }]}>
          <AvisoFlotante texto={aviso} icono="qrcode-remove" />
        </View>
      ) : null}

      {lugar && ancho > 0 ? (
        <Animated.View style={[s.capa, { opacity: ficha.opacidad }]}>
          {anclada ? (
            <>
              {/* Doble anillo sobre el QR: halo oscuro por fuera, turquesa por dentro. Las
                  medidas se animan con el driver de JS (no llevan driver nativo). */}
              <Animated.View
                style={[
                  s.marcoHalo,
                  {
                    left: ficha.marcoPos.x,
                    top: ficha.marcoPos.y,
                    width: ficha.marcoTam.x,
                    height: ficha.marcoTam.y,
                  },
                ]}
              >
                <View style={s.marco} />
              </Animated.View>
              <Animated.View
                onLayout={ficha.alMedirFicha}
                style={[s.anclada, { width: ancho, transform: ficha.posFicha.getTranslateTransform() }]}
              >
                {tarjeta}
              </Animated.View>
            </>
          ) : (
            <View style={[s.abajo, { bottom: anclaSobreBarra }]}>{tarjeta}</View>
          )}
        </Animated.View>
      ) : null}
    </View>
  );
}

const GROSOR_ANILLO = 3;
const GROSOR_HALO = 2;

const s = StyleSheet.create({
  // Ocupa toda la zona de la cámara y deja pasar los toques a lo que haya debajo.
  capa: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'box-none' },
  avisoContenedor: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  marcoHalo: {
    position: 'absolute',
    borderWidth: GROSOR_HALO,
    borderColor: colores.haloMarco,
    borderRadius: radios.m + GROSOR_HALO,
    pointerEvents: 'none',
  },
  marco: {
    ...StyleSheet.absoluteFill,
    borderWidth: GROSOR_ANILLO,
    borderColor: colores.acentoSobreOscuro,
    borderRadius: radios.m,
  },
  anclada: { position: 'absolute', left: 0, top: 0 },
  abajo: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  tarjeta: { padding: espacio.m, gap: espacio.sm },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  mosaico: {
    width: LADO_MOSAICO,
    height: LADO_MOSAICO,
    borderRadius: radios.m,
    borderWidth: 1.5,
    borderColor: colores.textoSobreOscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulos: { flex: 1 },
  nombre: { color: colores.textoSobreOscuro },
  categoria: { color: colores.textoSuaveSobreOscuro },
  cuerpo: { gap: espacio.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  textoSuave: { flex: 1, color: colores.textoSuaveSobreOscuro },
  descripcion: { color: colores.textoSobreOscuro },
  evento: { flex: 1, color: colores.textoSobreOscuro },
  acciones: { flexDirection: 'row', gap: espacio.s },
  accion: { flex: 1 },
});
