import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';
import {
  actualizarItem,
  agregarFoto,
  crearCategoria,
  crearItem,
  eliminarFoto,
  listarCategorias,
  obtenerItem,
} from '../../src/db/queries';
import { Categoria } from '../../src/types';
import { guardarFoto, rutaFoto } from '../../src/utils/imagenes';
import { colores, radios } from '../../src/theme';
import { Boton, Campo, Chip, ModalNombre, estiloInput } from '../../src/components/ui';
import { SelectorUbicacion } from '../../src/components/SelectorUbicacion';

interface FotoLocal {
  /** id en BD si ya existe; undefined si es nueva */
  fotoId?: number;
  /** nombre de archivo si ya está guardada; uri temporal si es nueva */
  nombre?: string;
  uriNueva?: string;
}

export default function FormularioItem() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editando = id != null;

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [ubicacionId, setUbicacionId] = useState<number | null>(null);
  const [rutaUbicacion, setRutaUbicacion] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState('1');
  const [precio, setPrecio] = useState('');
  const [vencimiento, setVencimiento] = useState('');
  const [fotos, setFotos] = useState<FotoLocal[]>([]);
  const [fotosEliminadas, setFotosEliminadas] = useState<number[]>([]);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [modalCategoria, setModalCategoria] = useState(false);
  const [modalNuevaCategoria, setModalNuevaCategoria] = useState(false);
  const [selectorUbicacion, setSelectorUbicacion] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    (async () => {
      setCategorias(await listarCategorias(db));
      if (editando) {
        const item = await obtenerItem(db, Number(id));
        if (item) {
          setNombre(item.nombre);
          setDescripcion(item.descripcion ?? '');
          setCategoriaId(item.categoria_id);
          setUbicacionId(item.ubicacion_id);
          setRutaUbicacion(item.ubicacion);
          setCantidad(String(item.cantidad));
          setPrecio(item.precio != null ? String(item.precio) : '');
          setVencimiento(item.fecha_vencimiento ?? '');
          setFotos(item.fotos.map((f) => ({ fotoId: f.id, nombre: f.ruta })));
        }
      }
    })();
  }, [db, editando, id]);

  const categoriaNombre = categorias.find((c) => c.id === categoriaId)?.nombre ?? null;

  const elegirDeGaleria = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsMultipleSelection: true,
      selectionLimit: 5,
    });
    if (!res.canceled) {
      setFotos((prev) => [...prev, ...res.assets.map((a) => ({ uriNueva: a.uri }))]);
    }
  };

  const tomarFoto = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso requerido', 'Habilita el acceso a la cámara para tomar fotos.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!res.canceled) {
      setFotos((prev) => [...prev, { uriNueva: res.assets[0].uri }]);
    }
  };

  const quitarFoto = (indice: number) => {
    const f = fotos[indice];
    if (f.fotoId != null) setFotosEliminadas((prev) => [...prev, f.fotoId!]);
    setFotos((prev) => prev.filter((_, i) => i !== indice));
  };

  const validarFecha = (v: string) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v);

  const guardar = async () => {
    if (nombre.trim().length === 0) {
      Alert.alert('Falta el nombre', 'Ingresa un nombre para el objeto.');
      return;
    }
    if (!validarFecha(vencimiento.trim())) {
      Alert.alert('Fecha inválida', 'Usa el formato AAAA-MM-DD, por ejemplo 2027-03-15.');
      return;
    }
    setGuardando(true);
    try {
      const datos = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        categoria_id: categoriaId,
        ubicacion_id: ubicacionId,
        cantidad: Math.max(1, parseInt(cantidad, 10) || 1),
        precio: precio.trim() ? Number(precio.replace(',', '.')) : null,
        fecha_vencimiento: vencimiento.trim() || null,
      };

      let itemId: number;
      if (editando) {
        itemId = Number(id);
        await actualizarItem(db, itemId, datos);
      } else {
        itemId = await crearItem(db, datos);
      }

      for (const fotoId of fotosEliminadas) {
        await eliminarFoto(db, fotoId);
      }
      for (const f of fotos) {
        if (f.uriNueva) {
          const archivo = await guardarFoto(f.uriNueva);
          await agregarFoto(db, itemId, archivo);
        }
      }

      router.back();
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el objeto. Intenta de nuevo.');
      console.error(e);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
      <Stack.Screen options={{ title: editando ? 'Editar objeto' : 'Nuevo objeto' }} />

      <Campo etiqueta="Nombre *">
        <TextInput
          value={nombre}
          onChangeText={setNombre}
          style={estiloInput}
          placeholder="Ej: JPG Le Male Le Parfum 125 ml"
          placeholderTextColor={colores.textoTenue}
        />
      </Campo>

      <Campo etiqueta="Descripción">
        <TextInput
          value={descripcion}
          onChangeText={setDescripcion}
          style={[estiloInput, { minHeight: 70, textAlignVertical: 'top' }]}
          multiline
          placeholder="Detalles, marca, estado…"
          placeholderTextColor={colores.textoTenue}
        />
      </Campo>

      <Campo etiqueta="Categoría">
        <Pressable style={estilos.selector} onPress={() => setModalCategoria(true)}>
          <Text style={categoriaNombre ? estilos.selectorTexto : estilos.selectorPlaceholder}>
            {categoriaNombre ?? 'Elegir categoría'}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colores.textoTenue} />
        </Pressable>
      </Campo>

      <Campo etiqueta="Ubicación">
        <Pressable style={estilos.selector} onPress={() => setSelectorUbicacion(true)}>
          <Text
            style={rutaUbicacion ? estilos.selectorTexto : estilos.selectorPlaceholder}
            numberOfLines={1}
          >
            {rutaUbicacion ?? 'Elegir ubicación'}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colores.textoTenue} />
        </Pressable>
      </Campo>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Campo etiqueta="Cantidad">
            <View style={estilos.stepper}>
              <Pressable
                onPress={() => setCantidad(String(Math.max(1, (parseInt(cantidad, 10) || 1) - 1)))}
                hitSlop={8}
              >
                <Ionicons name="remove-circle-outline" size={26} color={colores.acento} />
              </Pressable>
              <TextInput
                value={cantidad}
                onChangeText={(v) => setCantidad(v.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                style={estilos.stepperInput}
              />
              <Pressable
                onPress={() => setCantidad(String((parseInt(cantidad, 10) || 0) + 1))}
                hitSlop={8}
              >
                <Ionicons name="add-circle-outline" size={26} color={colores.acento} />
              </Pressable>
            </View>
          </Campo>
        </View>
        <View style={{ flex: 1 }}>
          <Campo etiqueta="Precio (S/)">
            <TextInput
              value={precio}
              onChangeText={setPrecio}
              keyboardType="decimal-pad"
              style={estiloInput}
              placeholder="0.00"
              placeholderTextColor={colores.textoTenue}
            />
          </Campo>
        </View>
      </View>

      <Campo etiqueta="Fecha de vencimiento (AAAA-MM-DD)">
        <TextInput
          value={vencimiento}
          onChangeText={setVencimiento}
          style={estiloInput}
          placeholder="Opcional — ej: 2027-06-30"
          placeholderTextColor={colores.textoTenue}
          autoCapitalize="none"
        />
      </Campo>

      <Campo etiqueta="Fotos">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {fotos.map((f, i) => (
            <View key={`${f.fotoId ?? 'n'}-${i}`} style={estilos.fotoContenedor}>
              <Image
                source={{ uri: f.uriNueva ?? rutaFoto(f.nombre!) }}
                style={estilos.foto}
              />
              <Pressable style={estilos.fotoQuitar} onPress={() => quitarFoto(i)} hitSlop={8}>
                <Ionicons name="close" size={14} color="#fff" />
              </Pressable>
            </View>
          ))}
          <Pressable style={estilos.fotoAgregar} onPress={elegirDeGaleria}>
            <Ionicons name="images-outline" size={22} color={colores.acento} />
            <Text style={estilos.fotoAgregarTexto}>Galería</Text>
          </Pressable>
          <Pressable style={estilos.fotoAgregar} onPress={tomarFoto}>
            <Ionicons name="camera-outline" size={22} color={colores.acento} />
            <Text style={estilos.fotoAgregarTexto}>Cámara</Text>
          </Pressable>
        </ScrollView>
      </Campo>

      <Boton
        titulo={guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar objeto'}
        onPress={guardar}
        deshabilitado={guardando}
        estilo={{ marginTop: 8 }}
      />

      {/* Modal de categorías */}
      <Modal visible={modalCategoria} transparent animationType="fade">
        <Pressable style={estilos.modalFondo} onPress={() => setModalCategoria(false)}>
          <View style={estilos.modalTarjeta}>
            <Text style={estilos.modalTitulo}>Categoría</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip
                etiqueta="Sin categoría"
                activa={categoriaId === null}
                onPress={() => {
                  setCategoriaId(null);
                  setModalCategoria(false);
                }}
              />
              {categorias.map((c) => (
                <Chip
                  key={c.id}
                  etiqueta={c.nombre}
                  activa={categoriaId === c.id}
                  onPress={() => {
                    setCategoriaId(c.id);
                    setModalCategoria(false);
                  }}
                />
              ))}
            </View>
            <Boton
              titulo="+ Nueva categoría"
              variante="secundario"
              onPress={() => {
                setModalCategoria(false);
                setModalNuevaCategoria(true);
              }}
              estilo={{ marginTop: 16 }}
            />
          </View>
        </Pressable>
      </Modal>

      <ModalNombre
        visible={modalNuevaCategoria}
        titulo="Nueva categoría"
        onCerrar={() => setModalNuevaCategoria(false)}
        onGuardar={async (nombreCat) => {
          try {
            const nuevoId = await crearCategoria(db, nombreCat);
            setCategorias(await listarCategorias(db));
            setCategoriaId(nuevoId);
          } catch {
            Alert.alert('Error', 'Esa categoría ya existe.');
          }
          setModalNuevaCategoria(false);
        }}
      />

      <SelectorUbicacion
        visible={selectorUbicacion}
        etiquetaNulo="Sin ubicación"
        onCerrar={() => setSelectorUbicacion(false)}
        onSelect={(idSel, ruta) => {
          setUbicacionId(idSel);
          setRutaUbicacion(ruta);
        }}
      />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  selector: {
    ...estiloInput,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorTexto: { color: colores.texto, fontSize: 16, flex: 1 },
  selectorPlaceholder: { color: colores.textoTenue, fontSize: 16, flex: 1 },
  stepper: {
    ...estiloInput,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  stepperInput: {
    color: colores.texto,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    minWidth: 40,
  },
  fotoContenedor: { marginRight: 10 },
  foto: { width: 84, height: 84, borderRadius: radios.m, backgroundColor: colores.superficieAlta },
  fotoQuitar: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: colores.peligro,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fotoAgregar: {
    width: 84,
    height: 84,
    borderRadius: radios.m,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colores.acento,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginRight: 10,
  },
  fotoAgregarTexto: { color: colores.acento, fontSize: 12 },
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
