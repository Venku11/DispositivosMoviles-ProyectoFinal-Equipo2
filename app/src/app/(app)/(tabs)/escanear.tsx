// Escáner de códigos QR (Sprint 3) con ficha viva en realidad aumentada (Sprint 4).
// - Cámara: al apuntar a un QR de la guía aparece encima del código una ficha con los datos del
//   lugar (useFichaViva + CapaAR). La cámara registra la visita con origen 'ar' y ya no abre
//   el detalle sola; desde la ficha se puede fijar, marcar favorito o abrir el detalle.
// - Código escrito a mano: se busca con api.lugares.porCodigoQR y abre el detalle con origen 'qr'.
//   El detalle (lugar/[id].tsx) registra la visita con api.visitas.registrar(id, 'qr').
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CapaAR } from '@/componentes/FichaAR';
import { Boton, MensajeError } from '@/componentes/Formulario';
import { colores, espacio, radio } from '@/componentes/tema';
import { useFichaViva } from '@/componentes/useFichaViva';
import { api } from '@/lib/supabase';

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

  // Evita buscar (y abrir el detalle) dos veces el código escrito a mano.
  const ocupado = useRef(false);
  // Ficha viva: toda la lógica de la cámara (caché, posición, eventos, favoritos, tiempo real).
  const ar = useFichaViva(enFoco);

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
  let camara: ReactNode;
  if (!permiso) {
    camara = (
      <View style={s.centro}>
        <ActivityIndicator color={colores.primarioTexto} />
      </View>
    );
  } else if (!permiso.granted) {
    const puedePreguntar = permiso.canAskAgain;
    camara = (
      <View style={s.centro}>
        <MaterialCommunityIcons name="camera-off-outline" size={48} color={colores.primarioTexto} />
        <Text style={s.avisoTitulo}>Necesitamos la cámara</Text>
        <Text style={s.avisoTexto}>
          {puedePreguntar
            ? 'Para leer los códigos QR de los lugares del recorrido, permite el acceso a la cámara.'
            : 'El permiso de cámara está bloqueado. Actívalo en la configuración del celular o escribe el código abajo.'}
        </Text>
        {puedePreguntar ? (
          <Pressable style={s.botonClaro} onPress={() => void pedirPermiso()} accessibilityRole="button">
            <Text style={s.botonClaroTexto}>Permitir cámara</Text>
          </Pressable>
        ) : Platform.OS !== 'web' ? (
          <Pressable style={s.botonClaro} onPress={() => void Linking.openSettings()} accessibilityRole="button">
            <Text style={s.botonClaroTexto}>Abrir configuración</Text>
          </Pressable>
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
            <View style={s.marco} />
            <Text style={s.instruccion}>Apunta al código QR del lugar</Text>
          </View>
        )}
        {enFoco && <CapaAR ficha={ar} />}
      </>
    );
  }

  return (
    <KeyboardAvoidingView
     style={s.pantalla}
     behavior="padding"
     keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    > 
      <View style={s.zonaCamara}>
        {camara}

        {(estado === 'buscando' || estado === 'abriendo') && (
          <View style={s.capa}>
            <ActivityIndicator size="large" color={colores.primarioTexto} />
            <Text style={s.capaTexto}>
              {estado === 'buscando' ? 'Buscando el lugar…' : 'Abriendo…'}
            </Text>
          </View>
        )}

        {estado === 'no-encontrado' && (
          <View style={s.capa}>
            <View style={s.tarjeta}>
              <MaterialCommunityIcons name="qrcode-remove" size={36} color={colores.error} />
              <Text style={s.tarjetaTitulo}>Código no reconocido</Text>
              <Text style={s.tarjetaTexto}>
                El código «{codigoLeido}» no corresponde a ningún lugar disponible del recorrido.
              </Text>
              <Boton titulo="Escanear otro" onPress={escanearOtro} />
            </View>
          </View>
        )}

        {estado === 'error' && (
          <View style={s.capa}>
            <View style={s.tarjeta}>
              <MensajeError mensaje={mensaje} />
              <Boton titulo="Intentar de nuevo" onPress={escanearOtro} />
            </View>
          </View>
        )}
      </View>

      {/* Alternativa sin cámara: útil en emuladores, en la web o si el QR está dañado. */}
      <View style={s.manual}>
        <Text style={s.manualTitulo}>¿No puedes escanear? Escribe el código</Text>
        <View style={s.manualFila}>
          <TextInput
            style={s.entrada}
            value={codigoManual}
            onChangeText={setCodigoManual}
            placeholder="UPIIT-3F9A1C2B"
            placeholderTextColor={colores.textoSuave}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => void buscar(codigoManual)}
            accessibilityLabel="Código del lugar"
          />
          <Pressable
            style={[s.botonBuscar, !codigoManual.trim() && s.deshabilitado]}
            onPress={() => void buscar(codigoManual)}
            disabled={!codigoManual.trim()}
            accessibilityRole="button"
            accessibilityLabel="Buscar código"
          >
            <MaterialCommunityIcons name="magnify" size={22} color={colores.primarioTexto} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const LADO_MARCO = 230;

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  zonaCamara: { flex: 1, backgroundColor: '#000000', overflow: 'hidden' },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  avisoTitulo: { color: colores.primarioTexto, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  avisoTexto: { color: '#E8E2E5', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  botonClaro: {
    backgroundColor: colores.primarioTexto,
    borderRadius: radio,
    paddingVertical: 12,
    paddingHorizontal: espacio.l,
  },
  botonClaroTexto: { color: colores.primario, fontWeight: '700', fontSize: 16 },
  marcoContenedor: {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.m,
  },
  marco: {
    width: LADO_MARCO,
    height: LADO_MARCO,
    borderWidth: 3,
    borderColor: colores.primarioTexto,
    borderRadius: radio * 2,
  },
  instruccion: {
    color: colores.primarioTexto,
    fontSize: 15,
    fontWeight: '600',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.xs + 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  capa: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacio.l,
    gap: espacio.m,
  },
  capaTexto: { color: colores.primarioTexto, fontSize: 16, fontWeight: '600' },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio,
    padding: espacio.l,
    gap: espacio.s,
    alignItems: 'stretch',
    width: '100%',
    maxWidth: 360,
  },
  tarjetaTitulo: { fontSize: 18, fontWeight: '700', color: colores.texto, textAlign: 'center' },
  tarjetaTexto: { fontSize: 15, color: colores.textoSuave, textAlign: 'center', lineHeight: 21 },
  manual: {
    backgroundColor: colores.superficie,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    padding: espacio.m,
    // La barra de pestañas flotante tapa el borde inferior: el campo y el botón quedan arriba de ella.
    paddingBottom: 112,
    gap: espacio.s,
  },
  manualTitulo: { fontSize: 14, fontWeight: '600', color: colores.texto },
  manualFila: { flexDirection: 'row', gap: espacio.s },
  entrada: {
    flex: 1,
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radio,
    paddingHorizontal: espacio.m,
    paddingVertical: 10,
    fontSize: 16,
    color: colores.texto,
  },
  botonBuscar: {
    backgroundColor: colores.primario,
    borderRadius: radio,
    paddingHorizontal: espacio.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deshabilitado: { opacity: 0.5 },
});
