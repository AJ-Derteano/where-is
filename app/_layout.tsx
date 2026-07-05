import React from 'react';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { migrarBaseDeDatos } from '../src/db/schema';
import { colores } from '../src/theme';

export default function LayoutRaiz() {
  return (
    <SQLiteProvider databaseName="inventario.db" onInit={migrarBaseDeDatos}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colores.superficie },
          headerTintColor: colores.texto,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colores.fondo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Mi inventario' }} />
        <Stack.Screen name="item/form" options={{ title: 'Objeto' }} />
        <Stack.Screen name="item/[id]" options={{ title: 'Detalle' }} />
        <Stack.Screen name="ubicaciones" options={{ title: 'Ubicaciones' }} />
        <Stack.Screen name="categorias" options={{ title: 'Categorías' }} />
        <Stack.Screen name="exportar" options={{ title: 'Exportar' }} />
      </Stack>
    </SQLiteProvider>
  );
}
