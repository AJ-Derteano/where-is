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
  crearUbicacion,
  eliminarUbicacion,
  listarHijosUbicacion,
  renombrarUbicacion,
} from '../src/db/queries';
import { Ubicacion } from '../src/types';
import { colores, radios } from '../src/theme';
import { ModalNombre, Vacio, estiloInput } from '../src/components/ui';

export default function PantallaUbicaciones() {
  const db = useSQLiteContext();
  const [pila, setPila] = useState<Ubicacion[]>([]);
  const [hijos, setHijos] = useState<Ubicacion[]>([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [editando, setEditando] = useState<Ubicacion | null>(null);

  const actual = pila[pila.length - 1] ?? null;

  const cargar = useCallback(async () => {
    setHijos(await listarHijosUbicacion(db, actual?.id ?? null));
  }, [db, actual?.id]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const agregar = async () => {
    const nombre = nuevoNombre.trim();
    if (!nombre) return;
    await crearUbicacion(db, nombre, actual?.id ?? null);
    setNuevoNombre('');
    cargar();
  };

  const confirmarEliminar = (u: Ubicacion) => {
    Alert.alert(
      'Eliminar ubicación',
      `¿Eliminar "${u.nombre}" y todas sus sub-ubicaciones? Los objetos guardados ahí quedarán "sin ubicación".`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await eliminarUbicacion(db, u.id);
            cargar();
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      {/* Migas de pan */}
      <View style={estilos.migas}>
        <Pressable onPress={() => setPila([])} hitSlop={8}>
          <Ionicons name="home-outline" size={17} color={pila.length ? colores.acento : colores.texto} />
        </Pressable>
        {pila.map((u, i) => (
          <Pressable key={u.id} onPress={() => setPila(pila.slice(0, i + 1))} hitSlop={4}>
            <Text style={[estilos.miga, i === pila.length - 1 && estilos.migaActual]}>
              {' › '}{u.nombre}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Agregar en el nivel actual */}
      <View style={estilos.filaAgregar}>
        <TextInput
          value={nuevoNombre}
          onChangeText={setNuevoNombre}
          style={[estiloInput, { flex: 1 }]}
          placeholder={actual ? `Nueva sub-ubicación en "${actual.nombre}"` : 'Nuevo cuarto o espacio'}
          placeholderTextColor={colores.textoTenue}
          onSubmitEditing={agregar}
          returnKeyType="done"
        />
        <Pressable style={estilos.botonAgregar} onPress={agregar}>
          <Ionicons name="add" size={24} color="#1A1408" />
        </Pressable>
      </View>

      <FlatList
        data={hijos}
        keyExtractor={(u) => String(u.id)}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={
          <Vacio
            titulo={actual ? 'Sin sub-ubicaciones' : 'Aún no tienes ubicaciones'}
            detalle='Crea la jerarquía de tu casa: "Dormitorio", dentro "Cómoda", dentro "Cajón 2".'
          />
        }
        renderItem={({ item }) => (
          <View style={estilos.fila}>
            <Pressable style={estilos.filaNombre} onPress={() => setPila([...pila, item])}>
              <Ionicons name="folder-open-outline" size={19} color={colores.acento} />
              <Text style={estilos.nombre}>{item.nombre}</Text>
              <Ionicons name="chevron-forward" size={16} color={colores.textoTenue} />
            </Pressable>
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
        titulo="Renombrar ubicación"
        valorInicial={editando?.nombre ?? ''}
        onCerrar={() => setEditando(null)}
        onGuardar={async (nombre) => {
          if (editando) {
            await renombrarUbicacion(db, editando.id, nombre);
            setEditando(null);
            cargar();
          }
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  migas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 14,
  },
  miga: { color: colores.acento, fontSize: 14 },
  migaActual: { color: colores.texto, fontWeight: '700' },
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
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
    marginBottom: 8,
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
  accion: { paddingHorizontal: 12, paddingVertical: 13 },
});
