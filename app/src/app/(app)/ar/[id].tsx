// Pantalla oficial de Realidad Aumentada / Visor 3D (Sprint 4):
// - Si el lugar tiene modelo_url (.glb), lo carga con <model-viewer> dentro de react-native-webview
//   e intercepta intent:// para lanzar Scene Viewer en Android con Linking.openURL.
// - Si no tiene modelo_url (o como Plan B), muestra una vista 3D representativa interactiva
//   junto con la ficha flotante del lugar.
// - Registra siempre la visita con api.visitas.registrar(id, 'ar').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { LugarDetalle } from '@guia/compartido';
import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { generarHtmlVisorAR3D } from '@/lib/escena3dHtml';
import { api } from '@/lib/supabase';

export default function PantallaAR() {
  const { id, origen, desde, regreso } = useLocalSearchParams<{
    id: string;
    origen?: string;
    desde?: string;
    regreso?: string;
  }>();
  const router = useRouter();
  const enFoco = useIsFocused();
  const insets = useSafeAreaInsets();

  const [lugar, setLugar] = useState<LugarDetalle | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [fichaVisible, setFichaVisible] = useState(true);
  const [usarRespaldo3D, setUsarRespaldo3D] = useState(false);
  const visitaRegistrada = useRef(false);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const datos = await api.lugares.obtener(id);
      setLugar(datos);
      setUsarRespaldo3D(false);
      if (datos && !visitaRegistrada.current) {
        visitaRegistrada.current = true;
        api.visitas.registrar(id, 'ar').catch(() => {});
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la vista AR.');
    }
  }, [id]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Si se abrió sin historial previo desde recorrido-3d, el botón Atrás vuelve al recorrido.
  useEffect(() => {
    if (!enFoco || desde !== 'recorrido-3d') return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.replace('/(app)/recorrido-3d');
      return true;
    });
    return () => suscripcion.remove();
  }, [enFoco, desde, router]);

  function irACampus3D() {
    if (desde === 'recorrido-3d') {
      if (regreso !== 'lugar' && router.canGoBack()) {
        router.back();
        return;
      }
      router.dismissTo('/(app)/recorrido-3d');
      return;
    }
    router.push('/(app)/recorrido-3d');
  }

  function volverAlLugar() {
    if (regreso === 'lugar' && router.canGoBack()) {
      router.back();
      return;
    }
    router.push({
      pathname: '/lugar/[id]',
      params: {
        id,
        origen: origen ?? 'ar',
        ...(desde ? { desde } : {}),
      },
    });
  }

  const ubicacion = lugar
    ? [lugar.edificio, lugar.piso].filter(Boolean).join(' · ')
    : '';

  const htmlVisor = useMemo(() => {
    if (!lugar) return '';
    return generarHtmlVisorAR3D({
      nombre: lugar.nombre,
      subtitulo: ubicacion || lugar.categoria?.nombre || 'Campus UPIIT',
      modeloUrl: usarRespaldo3D ? null : lugar.modelo_url,
      escala: lugar.modelo_escala,
      colorPrimario: colores.primario,
    });
  }, [lugar, ubicacion, usarRespaldo3D]);

  function manejarNavegacionWebView(request: { url: string }): boolean {
    const { url } = request;
    if (
      url.startsWith('intent://') ||
      url.startsWith('market://') ||
      url.startsWith('https://arvr.google.com')
    ) {
      Linking.openURL(url).catch(() => {
        Alert.alert(
          'Scene Viewer no disponible',
          'Este dispositivo no tiene soporte para abrir el modo AR externo (Servicios de Google Play para RA). Puedes girar el modelo 3D y consultar la ficha flotante.',
        );
      });
      return false;
    }
    return true;
  }

  function alRecibirMensaje(evento: WebViewMessageEvent) {
    try {
      const datos = JSON.parse(evento.nativeEvent.data) as { tipo?: string };
      if (datos.tipo === 'error-modelo') {
        setUsarRespaldo3D(true);
      }
    } catch {
      // Ignorar mensajes desconocidos.
    }
  }

  const tieneModelo = !!lugar?.modelo_url && !usarRespaldo3D;

  return (
    <View style={s.pantalla}>
      <Stack.Screen options={{ title: lugar ? `AR · ${lugar.nombre}` : 'Realidad aumentada' }} />

      {error && lugar === undefined ? (
        <View style={s.centro}>
          <MensajeError mensaje={error} />
          <Boton titulo="Reintentar" variante="texto" onPress={() => void cargar()} />
        </View>
      ) : lugar === undefined ? (
        <View style={s.centro}>
          <ActivityIndicator size="large" color={colores.primario} />
          <Text style={s.textoSuave}>Cargando experiencia 3D y AR…</Text>
        </View>
      ) : lugar === null ? (
        <View style={s.centro}>
          <Text style={s.textoSuave}>Este lugar ya no está disponible.</Text>
        </View>
      ) : (
        <View style={s.contenedor}>
          {Platform.OS === 'web' ? (
            <View style={s.centro}>
              <MaterialCommunityIcons name="augmented-reality" size={56} color={colores.primario} />
              <Text style={s.tituloWeb}>Visor AR disponible en Android / iOS</Text>
              <Text style={s.textoSuave}>
                Abre este lugar desde la app móvil para interactuar con el modelo 3D o lanzarlo en Scene Viewer.
              </Text>
            </View>
          ) : (
            <WebView
              source={{ html: htmlVisor }}
              style={s.webview}
              javaScriptEnabled
              domStorageEnabled
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={manejarNavegacionWebView}
              onMessage={alRecibirMensaje}
            />
          )}

          {/* Controles superiores flotantes */}
          <View style={s.barraSuperior} pointerEvents="box-none">
            <Pressable
              style={s.pildoraBoton}
              onPress={() => setFichaVisible((v) => !v)}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons
                name={fichaVisible ? 'card-text-outline' : 'card-text'}
                size={16}
                color={colores.primario}
              />
              <Text style={s.pildoraTexto}>
                {fichaVisible ? 'Ocultar ficha' : 'Mostrar ficha'}
              </Text>
            </Pressable>

            {lugar.modelo_url && (
              <Pressable
                style={s.pildoraBoton}
                onPress={() => setUsarRespaldo3D((v) => !v)}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="cube-outline" size={16} color={colores.primario} />
                <Text style={s.pildoraTexto}>
                  {usarRespaldo3D ? 'Usar modelo .glb' : 'Plan B 3D'}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Ficha flotante del lugar */}
          {fichaVisible && (
            <View style={[s.ficha, { bottom: Math.max(insets.bottom, espacio.m) }]}>
              <View style={s.fichaEncabezado}>
                <View style={s.fichaTextos}>
                  <Text style={s.nombre} numberOfLines={2}>
                    {lugar.nombre}
                  </Text>
                  {ubicacion !== '' && (
                    <View style={s.filaUbicacion}>
                      <MaterialCommunityIcons
                        name="map-marker-outline"
                        size={15}
                        color={colores.primario}
                      />
                      <Text style={s.ubicacion} numberOfLines={1}>
                        {ubicacion}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={[s.badgeModo, tieneModelo ? s.badgeAR : s.badgePlanB]}>
                  <Text style={[s.badgeTexto, tieneModelo ? s.badgeARTexto : s.badgePlanBTexto]}>
                    {tieneModelo ? 'Modelo 3D / AR' : 'Vista 3D Plan B'}
                  </Text>
                </View>
              </View>

              {lugar.descripcion ? (
                <Text style={s.descripcion} numberOfLines={4}>
                  {lugar.descripcion}
                </Text>
              ) : (
                <Text style={s.descripcion}>
                  Explora este punto del campus UPIIT girando el modelo 3D con un dedo.
                </Text>
              )}

              <View style={s.acciones}>
                <Pressable
                  style={s.botonSecundario}
                  onPress={irACampus3D}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name="cube-scan" size={17} color={colores.primario} />
                  <Text style={s.botonSecundarioTexto}>Campus 3D</Text>
                </Pressable>

                <Pressable
                  style={s.botonPrimario}
                  onPress={volverAlLugar}
                  accessibilityRole="button"
                >
                  <Text style={s.botonPrimarioTexto}>Volver al lugar</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenedor: { flex: 1 },
  webview: { flex: 1, backgroundColor: colores.fondo },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  tituloWeb: { fontSize: 18, fontWeight: '700', color: colores.texto, textAlign: 'center' },
  textoSuave: { color: colores.textoSuave, textAlign: 'center', lineHeight: 20 },

  barraSuperior: {
    position: 'absolute',
    bottom: 204,
    left: espacio.m,
    flexDirection: 'row',
    gap: espacio.s,
  },
  pildoraBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 12,
    paddingVertical: 7,
    elevation: 3,
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  pildoraTexto: { color: colores.primario, fontSize: 12, fontWeight: '700' },

  ficha: {
    position: 'absolute',
    left: espacio.m,
    right: espacio.m,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: radio,
    padding: espacio.m,
    gap: espacio.s + 2,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  fichaEncabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s },
  fichaTextos: { flex: 1, gap: 3 },
  nombre: { fontSize: 18, fontWeight: '700', color: colores.texto },
  filaUbicacion: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ubicacion: { color: colores.textoSuave, fontSize: 13, fontWeight: '600' },

  badgeModo: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeAR: { backgroundColor: '#F3E7EC' },
  badgePlanB: { backgroundColor: '#EFECEE' },
  badgeTexto: { fontSize: 11, fontWeight: '700' },
  badgeARTexto: { color: colores.primario },
  badgePlanBTexto: { color: colores.textoSuave },

  descripcion: { color: colores.texto, fontSize: 14, lineHeight: 20 },
  acciones: { flexDirection: 'row', gap: espacio.s, marginTop: 2 },
  botonSecundario: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colores.primario,
    borderRadius: radio,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  botonSecundarioTexto: { color: colores.primario, fontWeight: '700', fontSize: 14 },
  botonPrimario: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingVertical: 10,
  },
  botonPrimarioTexto: { color: colores.primarioTexto, fontWeight: '700', fontSize: 14 },
});
