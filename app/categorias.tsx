import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import {
  crearCategoria,
  eliminarCategoria,
  listarCategorias,
  renombrarCategoria,
} from '../src/db/queries';
import { Categoria } from '../src/types';
import { colores, radios } from '../src/theme';
import { ModalNombre, Vacio, estiloInput } from '../src/components/ui';

export default function PantallaCategorias() {
  const db = useSQLiteContext();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [editando, setEditando] = useState<Categoria | null>(null);

  const cargar = useCallback(async () => {
    setCategorias(await listarCategorias(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const agregar = async () => {
    const nombre = nuevoNombre.trim();
    if (!nombre) return;
    try {
      await crearCategoria(db, nombre);
      setNuevoNombre('');
      cargar();
    } catch {
      Alert.alert('Duplicada', 'Ya existe una categoría con ese nombre.');
    }
  };

  const confirmarEliminar = (c: Categoria) => {
    Alert.alert(
      'Eliminar categoría',
      `¿Eliminar "${c.nombre}"? Los objetos de esta categoría quedarán "sin categoría".`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await eliminarCategoria(db, c.id);
            cargar();
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={estilos.filaAgregar}>
        <TextInput
          value={nuevoNombre}
          onChangeText={setNuevoNombre}
          style={[estiloInput, { flex: 1 }]}
          placeholder="Nueva categoría"
          placeholderTextColor={colores.textoTenue}
          onSubmitEditing={agregar}
          returnKeyType="done"
        />
        <Pressable style={estilos.botonAgregar} onPress={agregar}>
          <Ionicons name="add" size={24} color="#1A1408" />
        </Pressable>
      </View>

      <FlatList
        data={categorias}
        keyExtractor={(c) => String(c.id)}
        ListEmptyComponent={<Vacio titulo="No hay categorías" />}
        renderItem={({ item }) => (
          <View style={estilos.fila}>
            <Ionicons name="pricetag-outline" size={18} color={colores.acento} />
            <Text style={estilos.nombre}>{item.nombre}</Text>
            <Pressable style={estilos.accion} onPress={() => setEditando(item)} hitSlop={6}>
              <Ionicons name="pencil-outline" size={18} color={colores.textoTenue} />
            </Pressable>
            <Pressable style={estilos.accion} onPress={() => confirmarEliminar(item)} hitSlop={6}>
              <Ionicons name="trash-outline" size={18} color={colores.peligro} />
            </Pressable>
          </View>
        )}
      />

      <ModalNombre
        visible={editando !== null}
        titulo="Renombrar categoría"
        valorInicial={editando?.nombre ?? ''}
        onCerrar={() => setEditando(null)}
        onGuardar={async (nombre) => {
          if (editando) {
            try {
              await renombrarCategoria(db, editando.id, nombre);
            } catch {
              Alert.alert('Duplicada', 'Ya existe una categoría con ese nombre.');
            }
            setEditando(null);
            cargar();
          }
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  filaAgregar: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  botonAgregar: {
    backgroundColor: colores.acento,
    borderRadius: radios.m,
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
    marginBottom: 8,
  },
  nombre: { color: colores.texto, fontSize: 15, flex: 1, paddingVertical: 13 },
  accion: { paddingHorizontal: 12, paddingVertical: 13 },
});
