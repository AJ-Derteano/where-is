import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { listarHijosUbicacion } from '../db/queries';
import { Ubicacion } from '../types';
import { colores, radios } from '../theme';
import { Boton } from './ui';

interface Props {
  visible: boolean;
  /** Texto del botón de selección nula: p. ej. "Todas las ubicaciones" o "Sin ubicación" */
  etiquetaNulo: string;
  onSelect: (id: number | null, ruta: string | null) => void;
  onCerrar: () => void;
}

/**
 * Navegación tipo drill-down por el árbol de ubicaciones:
 * tocar una fila entra a sus sub-ubicaciones; "Elegir" selecciona ese nivel.
 */
export function SelectorUbicacion({ visible, etiquetaNulo, onSelect, onCerrar }: Props) {
  const db = useSQLiteContext();
  const [pila, setPila] = useState<Ubicacion[]>([]);
  const [hijos, setHijos] = useState<Ubicacion[]>([]);

  const actual = pila[pila.length - 1] ?? null;

  const cargar = useCallback(async () => {
    setHijos(await listarHijosUbicacion(db, actual?.id ?? null));
  }, [db, actual?.id]);

  useEffect(() => {
    if (visible) cargar();
  }, [visible, cargar]);

  useEffect(() => {
    if (visible) setPila([]);
  }, [visible]);

  const rutaActual = pila.map((u) => u.nombre).join(' › ');

  const elegir = (u: Ubicacion) => {
    const ruta = [...pila.map((p) => p.nombre), u.nombre].join(' › ');
    onSelect(u.id, ruta);
    onCerrar();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <View style={estilos.fondo}>
        <View style={estilos.hoja}>
          <View style={estilos.cabecera}>
            {pila.length > 0 ? (
              <Pressable onPress={() => setPila(pila.slice(0, -1))} hitSlop={10}>
                <Ionicons name="chevron-back" size={24} color={colores.acento} />
              </Pressable>
            ) : (
              <View style={{ width: 24 }} />
            )}
            <Text style={estilos.titulo} numberOfLines={1}>
              {rutaActual || 'Ubicaciones'}
            </Text>
            <Pressable onPress={onCerrar} hitSlop={10}>
              <Ionicons name="close" size={24} color={colores.textoTenue} />
            </Pressable>
          </View>

          <Pressable
            style={estilos.filaNulo}
            onPress={() => {
              onSelect(null, null);
              onCerrar();
            }}
          >
            <Ionicons name="earth-outline" size={18} color={colores.textoTenue} />
            <Text style={estilos.textoNulo}>{etiquetaNulo}</Text>
          </Pressable>

          {actual && (
            <Boton
              titulo={`Elegir "${actual.nombre}"`}
              onPress={() => {
                onSelect(actual.id, rutaActual);
                onCerrar();
              }}
              estilo={{ marginHorizontal: 16, marginBottom: 10 }}
            />
          )}

          <FlatList
            data={hijos}
            keyExtractor={(u) => String(u.id)}
            ListEmptyComponent={
              <Text style={estilos.vacio}>
                No hay sub-ubicaciones aquí. Créalas desde la pantalla "Ubicaciones".
              </Text>
            }
            renderItem={({ item }) => (
              <View style={estilos.fila}>
                <Pressable
                  style={estilos.filaNombre}
                  onPress={() => setPila([...pila, item])}
                >
                  <Ionicons name="folder-open-outline" size={18} color={colores.acento} />
                  <Text style={estilos.nombre}>{item.nombre}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colores.textoTenue} />
                </Pressable>
                <Pressable style={estilos.botonElegir} onPress={() => elegir(item)} hitSlop={6}>
                  <Text style={estilos.textoElegir}>Elegir</Text>
                </Pressable>
              </View>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(4,8,16,0.75)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: colores.fondo,
    borderTopLeftRadius: radios.l,
    borderTopRightRadius: radios.l,
    borderWidth: 1,
    borderColor: colores.borde,
    maxHeight: '80%',
    minHeight: '55%',
    paddingBottom: 24,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  titulo: { color: colores.texto, fontSize: 16, fontWeight: '700', flex: 1, textAlign: 'center' },
  filaNulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textoNulo: { color: colores.textoTenue, fontSize: 15 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  filaNombre: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  nombre: { color: colores.texto, fontSize: 15, flex: 1 },
  botonElegir: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderLeftWidth: 1,
    borderLeftColor: colores.borde,
  },
  textoElegir: { color: colores.acento, fontWeight: '600' },
  vacio: { color: colores.textoTenue, textAlign: 'center', padding: 24, fontSize: 14 },
});
