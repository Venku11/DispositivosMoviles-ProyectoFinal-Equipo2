// Campo de búsqueda plano de 52 dp, sin etiqueta visible (el ícono de lupa y el texto de
// ayuda la sustituyen; el lector de pantalla lee `accessibilityLabel`). Borde de campo
// (3:1), foco con borde de 2 dp índigo y anillo, y botón de borrar de 48 dp. Solo vista:
// el texto vive en la pantalla (`valor` / `onCambio`).
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../tokens/colores';
import { ALTURA_TACTIL, alturas, espacio, radios } from '../tokens/espaciado';
import { escalaFuenteMax, tipografia } from '../tokens/tipografia';

export type CampoBusquedaProps = {
  valor: string;
  onCambio: (texto: string) => void;
  // Texto de ayuda dentro del campo. También es la etiqueta para lectores de pantalla.
  placeholder?: string;
  // Márgenes y posición del campo en su pantalla.
  style?: StyleProp<ViewStyle>;
};

const GROSOR_REPOSO = 1.5;
const GROSOR_FOCO = 2;

export function CampoBusqueda({
  valor,
  onCambio,
  placeholder = 'Buscar lugares',
  style,
}: CampoBusquedaProps) {
  const [enfocado, setEnfocado] = useState(false);
  const grosor = enfocado ? GROSOR_FOCO : GROSOR_REPOSO;

  return (
    <View
      style={[
        estilos.buscador,
        {
          borderWidth: grosor,
          borderColor: enfocado ? colores.primario : colores.bordeCampo,
          // El borde crece 0.5 dp al enfocar: el relleno lo compensa para que el texto no salte.
          paddingLeft: espacio.m - (grosor - GROSOR_REPOSO),
        },
        enfocado && estilos.enfocado,
        style,
      ]}
    >
      <MaterialCommunityIcons name="magnify" size={22} color={colores.textoSuave} />
      <TextInput
        style={[tipografia.cuerpo, estilos.entrada]}
        value={valor}
        onChangeText={onCambio}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        placeholder={placeholder}
        placeholderTextColor={colores.textoSuave}
        selectionColor={colores.primario}
        cursorColor={colores.primario}
        accessibilityLabel={placeholder}
        maxFontSizeMultiplier={escalaFuenteMax.control}
        returnKeyType="search"
        autoCorrect={false}
      />
      {valor !== '' && (
        <Pressable
          onPress={() => onCambio('')}
          accessibilityRole="button"
          accessibilityLabel="Borrar búsqueda"
          android_ripple={{ color: colores.ondaToque, borderless: true, radius: 24 }}
          style={estilos.borrar}
        >
          <MaterialCommunityIcons name="close-circle" size={20} color={colores.textoSuave} />
        </Pressable>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  buscador: {
    minHeight: alturas.campo,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    backgroundColor: colores.superficie,
    borderRadius: radios.campo,
  },
  enfocado: {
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
  entrada: {
    flex: 1,
    alignSelf: 'stretch',
    color: colores.texto,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  borrar: {
    width: ALTURA_TACTIL,
    height: ALTURA_TACTIL,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
