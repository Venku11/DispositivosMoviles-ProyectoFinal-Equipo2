// Escáner de códigos QR (Sprint 3) con ficha viva en realidad aumentada (Sprint 4).
// - Cámara: al apuntar a un QR de la guía aparece encima del código una ficha con los datos del
//   lugar (useFichaViva + CapaAR). La cámara registra la visita con origen 'ar' y ya no abre
//   el detalle sola; desde la ficha se puede fijar, marcar favorito o abrir el detalle.
// - Código escrito a mano: se busca con api.lugares.porCodigoQR y abre el detalle con origen 'qr'.
//   El detalle (lugar/[id].tsx) registra la visita con api.visitas.registrar(id, 'qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CapaAR } from '@/componentes/FichaAR';
import { useFichaViva } from '@/componentes/useFichaViva';
import { api } from '@/lib/supabase';
import {
  AvisoFlotante,
  Boton,
  BotonIcono,
  EstadoError,
  MarcoEscaner,
  PanelCristalPlegable,
  Tarjeta,
  Teselado,
} from '@/ui/componentes';
import { useEspacioBarra } from '@/ui/hooks';
import { alturas, colores, espacio, radios, tipografia, zIndex } from '@/ui/tokens';

// listo: la cámara busca códigos. buscando: consultando Supabase.
// no-encontrado / error: (solo código manual) se pausa la cámara hasta que la persona pulse "Escanear otro".
// abriendo: ya se encontró el lugar y se está abriendo su detalle.
type Estado = 'listo' | 'buscando' | 'no-encontrado' | 'error' | 'abriendo';

export default function Escanear() {
  const router = useRouter();
  const enFoco = useIsFocused();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [estado, setEstado] = useState<Estado>('listo');
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [codigoLeido, setCodigoLeido] = useState('');
  const [codigoManual, setCodigoManual] = useState('');
  // Solo de vista: panel del código escrito a mano plegado (píldora) o abierto, y teclado visible.
  const [abierto, setAbierto] = useState(false);
  const [campoEnfocado, setCampoEnfocado] = useState(false);
  const [tecladoVisible, setTecladoVisible] = useState(false);
  const { anclaSobreBarra } = useEspacioBarra();

  // Evita buscar (y abrir el detalle) dos veces el código escrito a mano.
  const ocupado = useRef(false);
  // Ficha viva: toda la lógica de la cámara (caché, posición, eventos, favoritos, tiempo real).
  const ar = useFichaViva(enFoco);

  // Con el teclado abierto, el panel se pega al teclado en lugar de dejar el hueco de la barra.
  useEffect(() => {
    const mostrar = Keyboard.addListener('keyboardDidShow', () => setTecladoVisible(true));
    const ocultar = Keyboard.addListener('keyboardDidHide', () => setTecladoVisible(false));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);

  // Cada vez que se vuelve a esta pestaña, el escáner queda listo otra vez.
  useFocusEffect(
    useCallback(() => {
      ocupado.current = false;
      setEstado('listo');
      setMensaje(null);
    }, []),
  );

  async function buscar(texto: string) {
    const limpio = texto.trim();
    if (!limpio || ocupado.current) return;
    ocupado.current = true;
    setCodigoLeido(limpio);
    setMensaje(null);
    setEstado('buscando');

    try {
      const lugar = await api.lugares.porCodigoQR(limpio);
      if (!lugar) {
        // La cámara queda en pausa (estado distinto de 'listo'), pero se puede escribir otro código.
        ocupado.current = false;
        setEstado('no-encontrado');
        return;
      }
      setEstado('abriendo');
      setCodigoManual('');
      // ocupado se queda en true: se libera al regresar a esta pestaña (useFocusEffect).
      router.push({ pathname: '/lugar/[id]', params: { id: lugar.id, origen: 'qr' } });
    } catch (e) {
      ocupado.current = false;
      setMensaje(e instanceof Error ? e.message : 'No se pudo buscar el código.');
      setEstado('error');
    }
  }

  function escanearOtro() {
    ocupado.current = false;
    setMensaje(null);
    setEstado('listo');
  }

  // ---------------------------------------------------------------------
  // Vista de la cámara (o el aviso de permisos)
  // ---------------------------------------------------------------------
  // Mientras hay una ficha a la vista, la píldora se oculta y el panel queda plegado.
  const fichaVisible = ar.lugar !== null;

  let camara: ReactNode;
  if (!permiso) {
    camara = (
      <View style={s.centro}>
        <ActivityIndicator color={colores.textoSobreOscuro} />
      </View>
    );
  } else if (!permiso.granted) {
    const puedePreguntar = permiso.canAskAgain;
    camara = (
      <View style={s.centro}>
        <MaterialCommunityIcons
          name="camera-off-outline"
          size={48}
          color={colores.textoSuaveSobreOscuro}
        />
        <Text style={[tipografia.encabezado, s.avisoTitulo]}>Necesitamos la cámara</Text>
        <Text style={[tipografia.cuerpo, s.avisoTexto]}>
          {puedePreguntar
            ? 'Para leer los códigos QR de los lugares del recorrido, permite el acceso a la cámara.'
            : 'El permiso de cámara está bloqueado. Actívalo en la configuración del celular o escribe el código abajo.'}
        </Text>
        {puedePreguntar ? (
          <Boton titulo="Permitir cámara" variante="claro" onPress={() => void pedirPermiso()} />
        ) : Platform.OS !== 'web' ? (
          <Boton
            titulo="Abrir configuración"
            variante="claro"
            onPress={() => void Linking.openSettings()}
          />
        ) : null}
      </View>
    );
  } else {
    camara = (
      <>
        {/* Solo una cámara puede estar activa: se desmonta al cambiar de pestaña. */}
        {enFoco && (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={estado === 'listo' ? ar.alDetectar : undefined}
          />
        )}
        {/* La guía se oculta mientras hay una ficha a la vista. */}
        {!ar.lugar && (
          <View style={s.marcoContenedor}>
            <MarcoEscaner lado={LADO_MARCO} pulso={enFoco} />
            <AvisoFlotante texto="Apunta al código QR del lugar" />
          </View>
        )}
        {enFoco && <CapaAR ficha={ar} />}
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={s.pantalla} behavior="padding">
      {/* Íconos claros de la barra de estado solo mientras esta pestaña está a la vista. */}
      {enFoco && <StatusBar style="light" />}

      <View style={s.zonaCamara}>
        {camara}

        {(estado === 'buscando' || estado === 'abriendo') && (
          <View style={s.velo} accessibilityLiveRegion="polite">
            <Teselado tamano={28} color={colores.acentoSobreOscuro} animado />
            <Text style={[tipografia.cuerpo, s.veloTexto]}>
              {estado === 'buscando' ? 'Buscando el lugar…' : 'Abriendo…'}
            </Text>
          </View>
        )}

        {estado === 'no-encontrado' && (
          <View style={s.velo} accessibilityLiveRegion="polite">
            <Tarjeta variante="clay" padding={espacio.l} style={s.tarjeta}>
              <MaterialCommunityIcons
                name="qrcode-remove"
                size={36}
                color={colores.error}
                style={s.tarjetaIcono}
              />
              <Text style={[tipografia.subtitulo, s.tarjetaTitulo]}>Código no reconocido</Text>
              <Text style={[tipografia.cuerpoChico, s.tarjetaTexto]}>
                El código «{codigoLeido}» no corresponde a ningún lugar disponible del recorrido.
              </Text>
              <Boton titulo="Escanear otro" onPress={escanearOtro} />
            </Tarjeta>
          </View>
        )}

        {estado === 'error' && (
          <View style={s.velo} accessibilityLiveRegion="polite">
            <Tarjeta variante="clay" padding={espacio.l} style={s.tarjeta}>
              <EstadoError
                compacto
                mensaje={mensaje ?? 'No se pudo buscar el código.'}
              />
              <Boton titulo="Intentar de nuevo" onPress={escanearOtro} />
            </Tarjeta>
          </View>
        )}

        {/* Alternativa sin cámara: útil en emuladores, en la web o si el QR está dañado.
            Va por encima del velo para poder escribir otro código tras un error. */}
        <PanelCristalPlegable
          abierto={abierto && !fichaVisible}
          onAlternar={() => setAbierto((v) => !v)}
          tituloPildora="Escribir código"
          tituloPanel="Escribir el código del lugar"
          icono="keyboard-outline"
          ocultarPildora={fichaVisible}
          anclaInferior={abierto && tecladoVisible ? espacio.m : anclaSobreBarra}
          style={s.panel}
        >
          <View style={s.manualFila}>
            <TextInput
              style={[s.entrada, campoEnfocado && s.entradaEnfocada]}
              value={codigoManual}
              onChangeText={setCodigoManual}
              onFocus={() => setCampoEnfocado(true)}
              onBlur={() => setCampoEnfocado(false)}
              placeholder="UPIIT-3F9A1C2B"
              placeholderTextColor={colores.textoSuave}
              selectionColor={colores.primario}
              cursorColor={colores.primario}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => void buscar(codigoManual)}
              maxFontSizeMultiplier={1.3}
              accessibilityLabel="Código del lugar"
            />
            <BotonIcono
              icono="magnify"
              etiqueta="Buscar código"
              variante="clay"
              tamano={alturas.campo}
              deshabilitado={!codigoManual.trim()}
              onPress={() => void buscar(codigoManual)}
            />
          </View>
        </PanelCristalPlegable>
      </View>
    </KeyboardAvoidingView>
  );
}

const LADO_MARCO = 240;

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.texto },
  zonaCamara: { flex: 1, backgroundColor: colores.texto, overflow: 'hidden' },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  avisoTitulo: { color: colores.textoSobreOscuro, textAlign: 'center' },
  avisoTexto: { color: colores.textoSuaveSobreOscuro, textAlign: 'center', maxWidth: 360 },
  // Marco un poco por encima del centro: el relleno inferior lo sube la mitad de su valor.
  marcoContenedor: {
    pointerEvents: 'none',
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.m,
    paddingBottom: espacio.xxl,
  },
  velo: {
    ...StyleSheet.absoluteFill,
    zIndex: zIndex.velo,
    backgroundColor: colores.velo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  veloTexto: { color: colores.textoSobreOscuro, fontWeight: '500' },
  tarjeta: { width: '100%', maxWidth: 360, gap: espacio.sm },
  tarjetaIcono: { alignSelf: 'center' },
  tarjetaTitulo: { color: colores.texto, textAlign: 'center' },
  tarjetaTexto: { color: colores.textoSuave, textAlign: 'center' },
  // Por encima del velo: el panel sigue usable en "no encontrado" y "error".
  panel: { zIndex: zIndex.aviso },
  manualFila: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  entrada: {
    flex: 1,
    height: alturas.campo,
    fontSize: tipografia.cuerpo.fontSize,
    backgroundColor: colores.superficie,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    borderRadius: radios.campo,
    paddingHorizontal: espacio.m,
    color: colores.texto,
  },
  entradaEnfocada: { borderWidth: 2, borderColor: colores.primario },
});
