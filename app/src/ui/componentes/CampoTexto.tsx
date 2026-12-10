// Campo de texto plano de 52 dp: borde de 1.5 dp `bordeCampo` (3:1), foco con borde de
// 2 dp índigo y anillo de 3 dp, error con ícono y texto (nunca solo color) y ojo de
// 48 dp para mostrar/ocultar contraseñas. `Formulario.Campo` delega aquí.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colores } from '../tokens/colores';
import { ALTURA_TACTIL, alturas, espacio, radios } from '../tokens/espaciado';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';
import type { NombreIcono } from './tipos';

export type CampoTextoProps = Omit<TextInputProps, 'style'> & {
  etiqueta: string;
  error?: string | null;
  ayuda?: string;
  // Contraseña: oculta el texto y muestra el botón de ojo. Equivale a `secureTextEntry`.
  secreto?: boolean;
  // Ícono a la izquierda (por ejemplo `magnify` en el buscador).
  icono?: NombreIcono;
  // Estilo del contenedor completo (etiqueta + campo + mensajes).
  estiloContenedor?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputInstance>;
};

const GROSOR_REPOSO = 1.5;
const GROSOR_FOCO = 2;

export function CampoTexto({
  etiqueta,
  error,
  ayuda,
  secreto,
  secureTextEntry,
  icono,
  estiloContenedor,
  editable = true,
  multiline,
  onFocus,
  onBlur,
  ref,
  ...resto
}: CampoTextoProps) {
  const [enfocado, setEnfocado] = useState(false);
  const [visible, setVisible] = useState(false);

  const esSecreto = secreto ?? secureTextEntry ?? false;
  const hayError = Boolean(error);
  const colorBorde = hayError
    ? colores.error
    : enfocado
      ? colores.primario
      : colores.bordeCampo;
  const grosor = enfocado || hayError ? GROSOR_FOCO : GROSOR_REPOSO;
  // El borde crece 0.5 dp al enfocar: se compensa el relleno para que el texto no salte.
  const rellenoHorizontal = espacio.m - (grosor - GROSOR_REPOSO);

  return (
    <View style={[estilos.contenedor, estiloContenedor]}>
      <Text style={[tipografia.etiqueta, { color: colores.texto }]}>{etiqueta}</Text>

      <View
        style={[
          estilos.campo,
          {
            borderColor: colorBorde,
            borderWidth: grosor,
            paddingLeft: rellenoHorizontal,
            paddingRight: esSecreto ? 0 : rellenoHorizontal,
            backgroundColor: editable ? colores.superficie : colores.superficieSuave,
          },
          multiline && estilos.campoMultilinea,
          // Anillo de foco de 3 dp (el halo de DESIGN.md: sin desenfoque, es un anillo).
          enfocado && {
            boxShadow: [
              {
                offsetX: 0,
                offsetY: 0,
                blurRadius: 0,
                spreadDistance: 3,
                color: colores.anilloFoco,
              },
            ],
          },
        ]}
      >
        {icono ? <MaterialCommunityIcons name={icono} size={20} color={colores.textoSuave} /> : null}

        <TextInput
          {...resto}
          ref={ref}
          editable={editable}
          multiline={multiline}
          secureTextEntry={esSecreto && !visible}
          placeholderTextColor={colores.textoSuave}
          selectionColor={colores.primario}
          cursorColor={colores.primario}
          accessibilityLabel={resto.accessibilityLabel ?? etiqueta}
          accessibilityState={{ disabled: !editable }}
          maxFontSizeMultiplier={escalaFuenteMax.control}
          onFocus={(evento) => {
            setEnfocado(true);
            onFocus?.(evento);
          }}
          onBlur={(evento) => {
            setEnfocado(false);
            onBlur?.(evento);
          }}
          style={[estilos.entrada, tipografia.cuerpo, multiline && estilos.entradaMultilinea]}
        />

        {esSecreto ? (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            android_ripple={{ color: colores.ondaToque, borderless: true, radius: 24 }}
            style={estilos.ojo}
          >
            <MaterialCommunityIcons
              name={visible ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colores.textoSuave}
            />
          </Pressable>
        ) : null}
      </View>

      {hayError ? (
        <View style={estilos.mensaje} accessibilityLiveRegion="polite">
          <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colores.error} />
          <Text style={[tipografia.cuerpoChico, estilos.textoMensaje, { color: colores.error }]}>
            {error}
          </Text>
        </View>
      ) : ayuda ? (
        <Text style={[tipografia.etiquetaChica, { color: colores.textoSuave }]}>{ayuda}</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: espacio.xs },
  campo: {
    minHeight: alturas.campo,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    borderRadius: radios.campo,
  },
  campoMultilinea: { alignItems: 'flex-start', paddingVertical: espacio.sm },
  entrada: {
    flex: 1,
    alignSelf: 'stretch',
    color: colores.texto,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  entradaMultilinea: { textAlignVertical: 'top', minHeight: 96 },
  ojo: {
    width: ALTURA_TACTIL,
    height: ALTURA_TACTIL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mensaje: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.xs },
  textoMensaje: { flex: 1 },
});
