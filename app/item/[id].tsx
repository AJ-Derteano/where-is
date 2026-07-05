import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { eliminarItem, obtenerItem } from '../../src/db/queries';
import { ItemDetalle } from '../../src/types';
import { rutaFoto } from '../../src/utils/imagenes';
import { colores, radios } from '../../src/theme';
import { Boton } from '../../src/components/ui';

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  if (!valor) return null;
  return (
    <View style={estilos.dato}>
      <Text style={estilos.datoEtiqueta}>{etiqueta}</Text>
      <Text style={estilos.datoValor}>{valor}</Text>
    </View>
  );
}

export default function DetalleItem() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<ItemDetalle | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => setItem(await obtenerItem(db, Number(id))))();
    }, [db, id])
  );

  if (!item) return null;

  const confirmarEliminar = () => {
    Alert.alert(
      'Eliminar objeto',
      `¿Eliminar "${item.nombre}" y sus fotos? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await eliminarItem(db, item.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
      <Stack.Screen options={{ title: item.nombre }} />

      {item.fotos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {item.fotos.map((f) => (
            <Image key={f.id} source={{ uri: rutaFoto(f.ruta) }} style={estilos.foto} />
          ))}
        </ScrollView>
      )}

      <Text style={estilos.nombre}>{item.nombre}</Text>
      {item.descripcion ? <Text style={estilos.descripcion}>{item.descripcion}</Text> : null}

      <View style={estilos.tarjeta}>
        <Dato etiqueta="Categoría" valor={item.categoria ?? 'Sin categoría'} />
        <Dato etiqueta="Ubicación" valor={item.ubicacion ?? 'Sin ubicación'} />
        <Dato etiqueta="Cantidad" valor={`${item.cantidad}`} />
        <Dato etiqueta="Precio" valor={item.precio != null ? `S/ ${item.precio.toFixed(2)}` : null} />
        <Dato etiqueta="Vence" valor={item.fecha_vencimiento} />
        <Dato etiqueta="Registrado" valor={item.creado_en} />
        <Dato etiqueta="Última edición" valor={item.actualizado_en} />
      </View>

      <View style={{ gap: 10, marginTop: 20 }}>
        <Boton
          titulo="Editar"
          onPress={() => router.push({ pathname: '/item/form', params: { id: item.id } })}
        />
        <Boton titulo="Eliminar" variante="peligro" onPress={confirmarEliminar} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  foto: {
    width: 210,
    height: 210,
    borderRadius: radios.l,
    marginRight: 12,
    backgroundColor: colores.superficieAlta,
  },
  nombre: { color: colores.texto, fontSize: 22, fontWeight: '700' },
  descripcion: { color: colores.textoTenue, fontSize: 15, marginTop: 6, lineHeight: 21 },
  tarjeta: {
    marginTop: 18,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 16,
  },
  dato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colores.borde,
    gap: 16,
  },
  datoEtiqueta: { color: colores.textoTenue, fontSize: 14 },
  datoValor: { color: colores.texto, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
