// Ficha viva (Sprint 4): la tarjeta con los datos del lugar y la capa que la dibuja sobre la cámara.
// Toda la lógica está en useFichaViva.ts; aquí solo se dibuja.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { LugarDetalle } from '@guia/compartido';
import type { ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { calcularAnchoFicha, type FichaViva } from '@/componentes/useFichaViva';
import { colores, espacio, radio } from '@/componentes/tema';

type NombreIcono = ComponentProps<typeof MaterialCommunityIcons>['name'];

const ICONO_POR_DEFECTO: NombreIcono = 'map-marker';

// `categoria.icono` es un texto libre: solo se usa si existe en la fuente de íconos.
function iconoDeCategoria(nombre: string | null | undefined): NombreIcono {
  if (nombre && nombre in MaterialCommunityIcons.glyphMap) return nombre as NombreIcono;
  return ICONO_POR_DEFECTO;
}

function colorDeCategoria(color: string | null | undefined): string {
  return color && /^#[0-9A-Fa-f]{6}$/.test(color) ? color : colores.primario;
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
  const color = colorDeCategoria(lugar.categoria?.color);
  const ubicacion = [lugar.edificio?.trim(), lugar.piso?.trim()].filter(Boolean).join(' · ');
  const descripcion = lugar.descripcion?.trim();

  return (
    <View style={[s.sombra, { width: ancho }]}>
      {/* Tocar la ficha la fija abajo; ya fijada, el toque no hace nada (se suelta con la ✕). */}
      <Pressable
        onPress={fijada ? undefined : onFijar}
        accessible={false}
        style={s.tarjeta}
      >
        <View style={[s.franja, { backgroundColor: color }]} />
        <View style={s.contenido}>
          <View style={s.encabezado}>
            <View style={[s.icono, { backgroundColor: color }]}>
              <MaterialCommunityIcons
                name={iconoDeCategoria(lugar.categoria?.icono)}
                size={20}
                color={colores.primarioTexto}
              />
            </View>
            <View style={s.titulos}>
              <Text style={s.nombre} numberOfLines={2}>
                {lugar.nombre}
              </Text>
              {lugar.categoria?.nombre ? (
                <Text style={s.categoria} numberOfLines={1}>
                  {lugar.categoria.nombre}
                  {!lugar.publicado ? ' · Borrador' : ''}
                </Text>
              ) : !lugar.publicado ? (
                <Text style={s.categoria}>Borrador</Text>
              ) : null}
            </View>
            {fijada && (
              <Pressable
                onPress={onSoltar}
                hitSlop={10}
                style={s.cerrar}
                accessibilityRole="button"
                accessibilityLabel="Soltar la ficha"
              >
                <MaterialCommunityIcons name="close" size={20} color={colores.textoSuave} />
              </Pressable>
            )}
          </View>

          {ubicacion ? (
            <View style={s.fila}>
              <MaterialCommunityIcons name="map-marker-outline" size={16} color={colores.textoSuave} />
              <Text style={s.texto} numberOfLines={1}>
                {ubicacion}
              </Text>
            </View>
          ) : null}

          {descripcion ? (
            <Text style={s.descripcion} numberOfLines={3}>
              {descripcion}
            </Text>
          ) : null}

          {lineaEvento ? (
            <View style={s.fila}>
              <MaterialCommunityIcons name="calendar-clock" size={16} color={colores.primario} />
              <Text style={s.evento} numberOfLines={2}>
                {lineaEvento}
              </Text>
            </View>
          ) : null}

          <View style={s.acciones}>
            <Pressable
              onPress={onFavorito}
              hitSlop={8}
              style={s.corazon}
              accessibilityRole="button"
              accessibilityLabel={esFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
            >
              <MaterialCommunityIcons
                name={esFavorito ? 'heart' : 'heart-outline'}
                size={24}
                color={esFavorito ? colores.error : colores.textoSuave}
              />
            </Pressable>
            <View style={s.botonesDerecha}>
              {lugar.modelo_url ? (
                <Pressable
                  onPress={onVerAR}
                  style={({ pressed }) => [s.verAR, pressed && { opacity: 0.8 }]}
                  accessibilityRole="button"
                  accessibilityLabel="Ver en AR"
                >
                  <MaterialCommunityIcons name="cube-scan" size={18} color={colores.primario} />
                  <Text style={s.verARTexto}>Ver en AR</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={onVerDetalle}
                style={({ pressed }) => [s.detalle, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
              >
                <Text style={s.detalleTexto}>Ver detalle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

/**
 * Capa que se dibuja encima de la cámara: aviso temporal, marco sobre el QR y ficha.
 * Debe ir dentro de la zona de la cámara; ocupa toda esa zona y deja pasar los toques.
 */
export function CapaAR({ ficha }: { ficha: FichaViva }) {
  const { lugar, fijada, anclada, aviso, zona } = ficha;
  const ancho = calcularAnchoFicha(zona.ancho);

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
        <View style={s.avisoContenedor}>
          <Text style={s.aviso} accessibilityLiveRegion="polite">
            {aviso}
          </Text>
        </View>
      ) : null}

      {lugar && ancho > 0 ? (
        <Animated.View style={[s.capa, { opacity: ficha.opacidad }]}>
          {anclada ? (
            <>
              <Animated.View
                style={[
                  s.marco,
                  {
                    left: ficha.marcoPos.x,
                    top: ficha.marcoPos.y,
                    width: ficha.marcoTam.x,
                    height: ficha.marcoTam.y,
                  },
                ]}
              />
              <Animated.View
                onLayout={ficha.alMedirFicha}
                style={[s.anclada, { width: ancho, transform: ficha.posFicha.getTranslateTransform() }]}
              >
                {tarjeta}
              </Animated.View>
            </>
          ) : (
            <View style={s.abajo}>{tarjeta}</View>
          )}
        </Animated.View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  // Ocupa toda la zona de la cámara y deja pasar los toques a lo que haya debajo.
  capa: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'box-none' },
  avisoContenedor: {
    position: 'absolute',
    top: espacio.m,
    left: espacio.m,
    right: espacio.m,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  aviso: {
    color: colores.primarioTexto,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.xs + 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  marco: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: colores.primarioTexto,
    borderRadius: radio,
    pointerEvents: 'none',
  },
  anclada: { position: 'absolute', left: 0, top: 0 },
  abajo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: espacio.m,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  sombra: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  tarjeta: { flexDirection: 'row', borderRadius: radio },
  franja: { width: 6, borderTopLeftRadius: radio, borderBottomLeftRadius: radio },
  contenido: { flex: 1, padding: espacio.m - 2, gap: espacio.s - 2 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  icono: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  titulos: { flex: 1 },
  nombre: { fontSize: 17, fontWeight: '700', color: colores.texto },
  categoria: { fontSize: 13, color: colores.textoSuave },
  cerrar: { padding: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacio.xs + 2 },
  texto: { flex: 1, fontSize: 14, color: colores.textoSuave },
  descripcion: { fontSize: 14, lineHeight: 20, color: colores.texto },
  evento: { flex: 1, fontSize: 14, fontWeight: '600', color: colores.primario },
  acciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  corazon: { padding: 4 },
  botonesDerecha: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  verAR: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colores.primario,
    borderRadius: radio,
    paddingVertical: 7,
    paddingHorizontal: espacio.s + 2,
  },
  verARTexto: { color: colores.primario, fontWeight: '700', fontSize: 14 },
  detalle: {
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingVertical: 8,
    paddingHorizontal: espacio.m,
  },
  detalleTexto: { color: colores.primarioTexto, fontWeight: '700', fontSize: 14 },
});
