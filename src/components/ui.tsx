import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { colores, radios } from '../theme';

// ---------- Chip ----------

export function Chip({
  etiqueta,
  activa,
  onPress,
}: {
  etiqueta: string;
  activa?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[estilos.chip, activa && estilos.chipActiva]}
      hitSlop={6}
    >
      <Text style={[estilos.chipTexto, activa && estilos.chipTextoActiva]}>{etiqueta}</Text>
    </Pressable>
  );
}

// ---------- Botón ----------

export function Boton({
  titulo,
  onPress,
  variante = 'primario',
  deshabilitado,
  estilo,
}: {
  titulo: string;
  onPress: () => void;
  variante?: 'primario' | 'secundario' | 'peligro';
  deshabilitado?: boolean;
  estilo?: ViewStyle;
}) {
  const fondo =
    variante === 'primario'
      ? colores.acento
      : variante === 'peligro'
        ? colores.peligro
        : colores.superficieAlta;
  const colorTexto = variante === 'primario' ? '#1A1408' : colores.texto;
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado}
      style={({ pressed }) => [
        estilos.boton,
        { backgroundColor: fondo, opacity: deshabilitado ? 0.5 : pressed ? 0.85 : 1 },
        estilo,
      ]}
    >
      <Text style={[estilos.botonTexto, { color: colorTexto }]}>{titulo}</Text>
    </Pressable>
  );
}

// ---------- Campo con etiqueta ----------

export function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      {children}
    </View>
  );
}

export const estiloInput = {
  backgroundColor: colores.superficie,
  borderColor: colores.borde,
  borderWidth: 1,
  borderRadius: radios.m,
  paddingHorizontal: 14,
  paddingVertical: 10,
  color: colores.texto,
  fontSize: 16,
};

// ---------- Estado vacío ----------

export function Vacio({ titulo, detalle }: { titulo: string; detalle?: string }) {
  return (
    <View style={estilos.vacio}>
      <Text style={estilos.vacioTitulo}>{titulo}</Text>
      {detalle ? <Text style={estilos.vacioDetalle}>{detalle}</Text> : null}
    </View>
  );
}

// ---------- Modal para pedir/editar un nombre ----------

export function ModalNombre({
  visible,
  titulo,
  valorInicial = '',
  onGuardar,
  onCerrar,
}: {
  visible: boolean;
  titulo: string;
  valorInicial?: string;
  onGuardar: (nombre: string) => void;
  onCerrar: () => void;
}) {
  const [valor, setValor] = useState(valorInicial);

  useEffect(() => {
    if (visible) setValor(valorInicial);
  }, [visible, valorInicial]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={estilos.modalFondo}>
        <View style={estilos.modalTarjeta}>
          <Text style={estilos.modalTitulo}>{titulo}</Text>
          <TextInput
            value={valor}
            onChangeText={setValor}
            style={estiloInput}
            placeholder="Nombre"
            placeholderTextColor={colores.textoTenue}
            autoFocus
          />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Boton titulo="Cancelar" variante="secundario" onPress={onCerrar} estilo={{ flex: 1 }} />
            <Boton
              titulo="Guardar"
              onPress={() => {
                if (valor.trim().length > 0) onGuardar(valor.trim());
              }}
              deshabilitado={valor.trim().length === 0}
              estilo={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    marginRight: 8,
  },
  chipActiva: {
    backgroundColor: colores.acentoTenue,
    borderColor: colores.acento,
  },
  chipTexto: { color: colores.textoTenue, fontSize: 14 },
  chipTextoActiva: { color: colores.acento, fontWeight: '600' },
  boton: {
    borderRadius: radios.m,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonTexto: { fontSize: 16, fontWeight: '700' },
  etiqueta: {
    color: colores.textoTenue,
    fontSize: 13,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  vacio: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 30 },
  vacioTitulo: { color: colores.texto, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  vacioDetalle: { color: colores.textoTenue, fontSize: 14, marginTop: 8, textAlign: 'center' },
  modalFondo: {
    flex: 1,
    backgroundColor: 'rgba(4,8,16,0.75)',
    justifyContent: 'center',
    padding: 24,
  },
  modalTarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.l,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 20,
  },
  modalTitulo: { color: colores.texto, fontSize: 17, fontWeight: '700', marginBottom: 14 },
});
