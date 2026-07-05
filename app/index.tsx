import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, Stack, useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { listarCategorias, listarItems } from '../src/db/queries';
import { Categoria, ItemListado } from '../src/types';
import { rutaFoto } from '../src/utils/imagenes';
import { colores, radios, sombra } from '../src/theme';
import { Chip, Vacio } from '../src/components/ui';
import { SelectorUbicacion } from '../src/components/SelectorUbicacion';

function estadoVencimiento(fecha: string | null): 'vencido' | 'pronto' | null {
  if (!fecha) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limite = new Date(`${fecha}T00:00:00`);
  if (Number.isNaN(limite.getTime())) return null;
  const dias = Math.round((limite.getTime() - hoy.getTime()) / 86400000);
  if (dias < 0) return 'vencido';
  if (dias <= 30) return 'pronto';
  return null;
}

export default function PantallaInicio() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [texto, setTexto] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [ubicacionId, setUbicacionId] = useState<number | null>(null);
  const [rutaUbicacion, setRutaUbicacion] = useState<string | null>(null);
  const [selectorVisible, setSelectorVisible] = useState(false);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [items, setItems] = useState<ItemListado[]>([]);

  const cargar = useCallback(async () => {
    const [cats, lista] = await Promise.all([
      listarCategorias(db),
      listarItems(db, { texto, categoriaId, ubicacionId }),
    ]);
    setCategorias(cats);
    setItems(lista);
  }, [db, texto, categoriaId, ubicacionId]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 18 }}>
              <Link href="/categorias" asChild>
                <Pressable hitSlop={8}>
                  <Ionicons name="pricetags-outline" size={22} color={colores.texto} />
                </Pressable>
              </Link>
              <Link href="/ubicaciones" asChild>
                <Pressable hitSlop={8}>
                  <Ionicons name="file-tray-stacked-outline" size={22} color={colores.texto} />
                </Pressable>
              </Link>
              <Link href="/exportar" asChild>
                <Pressable hitSlop={8}>
                  <Ionicons name="download-outline" size={22} color={colores.acento} />
                </Pressable>
              </Link>
            </View>
          ),
        }}
      />

      {/* Búsqueda */}
      <View style={estilos.buscador}>
        <Ionicons name="search" size={18} color={colores.textoTenue} />
        <TextInput
          value={texto}
          onChangeText={setTexto}
          placeholder="Buscar por nombre o descripción…"
          placeholderTextColor={colores.textoTenue}
          style={estilos.buscadorInput}
          returnKeyType="search"
        />
        {texto.length > 0 && (
          <Pressable onPress={() => setTexto('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colores.textoTenue} />
          </Pressable>
        )}
      </View>

      {/* Filtro por categoría */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 10 }}
      >
        <Chip etiqueta="Todas" activa={categoriaId === null} onPress={() => setCategoriaId(null)} />
        {categorias.map((c) => (
          <Chip
            key={c.id}
            etiqueta={c.nombre}
            activa={categoriaId === c.id}
            onPress={() => setCategoriaId(categoriaId === c.id ? null : c.id)}
          />
        ))}
      </ScrollView>

      {/* Filtro por ubicación */}
      <Pressable style={estilos.filtroUbicacion} onPress={() => setSelectorVisible(true)}>
        <Ionicons name="location-outline" size={16} color={colores.acento} />
        <Text style={estilos.filtroUbicacionTexto} numberOfLines={1}>
          {rutaUbicacion ?? 'Todas las ubicaciones'}
        </Text>
        {ubicacionId !== null && (
          <Pressable
            onPress={() => {
              setUbicacionId(null);
              setRutaUbicacion(null);
            }}
            hitSlop={8}
          >
            <Ionicons name="close-circle" size={16} color={colores.textoTenue} />
          </Pressable>
        )}
      </Pressable>

      {/* Lista */}
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListEmptyComponent={
          <Vacio
            titulo="No hay objetos que coincidan"
            detalle="Registra tu primer objeto con el botón + o ajusta los filtros."
          />
        }
        renderItem={({ item }) => {
          const venc = estadoVencimiento(item.fecha_vencimiento);
          return (
            <Pressable
              style={estilos.tarjeta}
              onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
            >
              {item.foto ? (
                <Image source={{ uri: rutaFoto(item.foto) }} style={estilos.miniatura} />
              ) : (
                <View style={[estilos.miniatura, estilos.miniaturaVacia]}>
                  <Ionicons name="cube-outline" size={24} color={colores.textoTenue} />
                </View>
              )}
              <View style={{ flex: 1, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={estilos.nombre} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  {venc === 'vencido' && <View style={[estilos.punto, { backgroundColor: colores.peligro }]} />}
                  {venc === 'pronto' && <View style={[estilos.punto, { backgroundColor: colores.acento }]} />}
                </View>
                {item.categoria && <Text style={estilos.categoria}>{item.categoria}</Text>}
                <Text style={estilos.ubicacion} numberOfLines={1}>
                  {item.ubicacion ?? 'Sin ubicación'}
                </Text>
              </View>
              <View style={estilos.badgeCantidad}>
                <Text style={estilos.badgeTexto}>×{item.cantidad}</Text>
              </View>
            </Pressable>
          );
        }}
      />

      {/* Botón flotante para agregar */}
      <Pressable style={estilos.fab} onPress={() => router.push('/item/form')}>
        <Ionicons name="add" size={30} color="#1A1408" />
      </Pressable>

      <SelectorUbicacion
        visible={selectorVisible}
        etiquetaNulo="Todas las ubicaciones"
        onCerrar={() => setSelectorVisible(false)}
        onSelect={(id, ruta) => {
          setUbicacionId(id);
          setRutaUbicacion(ruta);
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  buscadorInput: { flex: 1, color: colores.texto, paddingVertical: 11, fontSize: 15 },
  filtroUbicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  filtroUbicacionTexto: { flex: 1, color: colores.texto, fontSize: 14 },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colores.superficie,
    borderRadius: radios.m,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 10,
    marginBottom: 10,
  },
  miniatura: { width: 58, height: 58, borderRadius: radios.s, backgroundColor: colores.superficieAlta },
  miniaturaVacia: { alignItems: 'center', justifyContent: 'center' },
  nombre: { color: colores.texto, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  categoria: { color: colores.acento, fontSize: 12, fontWeight: '600' },
  ubicacion: { color: colores.textoTenue, fontSize: 13 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  badgeCantidad: {
    backgroundColor: colores.superficieAlta,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeTexto: { color: colores.texto, fontSize: 13, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
});
