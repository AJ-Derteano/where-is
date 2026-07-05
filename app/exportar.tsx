import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { contarInventario } from '../src/db/queries';
import { exportarExcelConImagenes, exportarZip } from '../src/utils/exportar';
import { colores, radios } from '../src/theme';
import { Boton } from '../src/components/ui';

export default function PantallaExportar() {
  const db = useSQLiteContext();
  const [conteo, setConteo] = useState({ items: 0, fotos: 0 });
  const [ocupado, setOcupado] = useState<'zip' | 'xlsx' | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => setConteo(await contarInventario(db)))();
    }, [db])
  );

  const ejecutar = async (tipo: 'zip' | 'xlsx') => {
    if (conteo.items === 0) {
      Alert.alert('Inventario vacío', 'Registra al menos un objeto antes de exportar.');
      return;
    }
    setOcupado(tipo);
    try {
      if (tipo === 'zip') await exportarZip(db);
      else await exportarExcelConImagenes(db);
    } catch (e) {
      console.error(e);
      Alert.alert('Error al exportar', 'No se pudo generar el archivo. Intenta de nuevo.');
    } finally {
      setOcupado(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
      <View style={estilos.resumen}>
        <Text style={estilos.resumenNumero}>{conteo.items}</Text>
        <Text style={estilos.resumenTexto}>objetos</Text>
        <Text style={[estilos.resumenNumero, { marginLeft: 24 }]}>{conteo.fotos}</Text>
        <Text style={estilos.resumenTexto}>fotos</Text>
      </View>

      <View style={estilos.tarjeta}>
        <View style={estilos.tarjetaCabecera}>
          <Ionicons name="file-tray-full-outline" size={22} color={colores.acento} />
          <Text style={estilos.tarjetaTitulo}>ZIP: Excel + carpeta de imágenes</Text>
        </View>
        <Text style={estilos.tarjetaDetalle}>
          Un archivo .zip con inventario.xlsx y una carpeta /imagenes con todas las fotos en su
          calidad original. Cada fila del Excel indica los archivos de foto del objeto.
          Recomendado para colecciones grandes.
        </Text>
        <Boton
          titulo={ocupado === 'zip' ? 'Generando…' : 'Exportar ZIP'}
          onPress={() => ejecutar('zip')}
          deshabilitado={ocupado !== null}
          estilo={{ marginTop: 14 }}
        />
      </View>

      <View style={estilos.tarjeta}>
        <View style={estilos.tarjetaCabecera}>
          <Ionicons name="image-outline" size={22} color={colores.acento} />
          <Text style={estilos.tarjetaTitulo}>Excel con imágenes embebidas</Text>
        </View>
        <Text style={estilos.tarjetaDetalle}>
          Un único .xlsx con la primera foto de cada objeto incrustada en su fila. Más visual,
          pero el archivo crece con cada imagen; con muchas fotos puede tardar.
        </Text>
        <Boton
          titulo={ocupado === 'xlsx' ? 'Generando…' : 'Exportar Excel'}
          onPress={() => ejecutar('xlsx')}
          deshabilitado={ocupado !== null}
          estilo={{ marginTop: 14 }}
        />
      </View>

      {ocupado && (
        <View style={estilos.progreso}>
          <ActivityIndicator color={colores.acento} />
          <Text style={estilos.progresoTexto}>
            Preparando el archivo… no cierres la app.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  resumen: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 6,
  },
  resumenNumero: { color: colores.acento, fontSize: 30, fontWeight: '800' },
  resumenTexto: { color: colores.textoTenue, fontSize: 15 },
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.l,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 18,
    marginBottom: 16,
  },
  tarjetaCabecera: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  tarjetaTitulo: { color: colores.texto, fontSize: 16, fontWeight: '700', flex: 1 },
  tarjetaDetalle: { color: colores.textoTenue, fontSize: 14, lineHeight: 20 },
  progreso: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' },
  progresoTexto: { color: colores.textoTenue, fontSize: 14 },
});
