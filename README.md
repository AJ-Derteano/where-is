# Inventario Hogar

App móvil (React Native + Expo + TypeScript) para registrar tus objetos —perfumes, herramientas, insumos, cremas— y saber exactamente dónde los guardaste.

## Funcionalidades

- **Registro de objetos** con nombre, descripción, categoría, cantidad, precio (S/) y fecha de vencimiento opcional.
- **Ubicaciones jerárquicas**: `Dormitorio › Cómoda › Cajón 2`. Al filtrar por una ubicación se incluyen automáticamente todas sus sub-ubicaciones (CTE recursivo en SQLite).
- **Fotos** desde cámara o galería (múltiples por objeto). Los archivos viven en el almacenamiento de la app; la BD solo guarda el nombre.
- **Búsqueda** por texto + filtros combinables de categoría y ubicación.
- **Indicador de vencimiento**: punto ámbar si vence en ≤30 días, rojo si ya venció.
- **Exportación** (compartida vía share sheet nativo):
  1. **ZIP** = `inventario.xlsx` + carpeta `/imagenes` con todas las fotos originales.
  2. **Excel con imágenes embebidas** = un solo `.xlsx` con la primera foto de cada objeto incrustada en su fila.

## Decisión técnica: XLSX sin exceljs

`exceljs` requiere polyfills de Node (stream, buffer) que son frágiles en React Native. Como un `.xlsx` es solo un ZIP de XMLs (OOXML), `src/utils/xlsx.ts` construye el paquete a mano con **JSZip**: cero polyfills y soporte de imágenes embebidas vía drawings (`xdr`). La estructura fue validada abriendo los archivos generados con openpyxl.

## Requisitos

- Node.js 20+
- App **Expo Go** en tu teléfono (Android/iOS), o un emulador

## Instalación y ejecución

```bash
npm install
npx expo install --fix   # alinea versiones nativas con el SDK instalado
npx expo start
```

Escanea el QR con Expo Go. Todo funciona en Expo Go (SQLite, cámara, share sheet); no necesitas development build.

## Estructura

```
app/                    # Rutas (Expo Router)
  _layout.tsx           # SQLiteProvider + Stack
  index.tsx             # Lista, búsqueda y filtros
  item/form.tsx         # Crear/editar objeto
  item/[id].tsx         # Detalle
  ubicaciones.tsx       # Árbol de ubicaciones
  categorias.tsx        # Categorías
  exportar.tsx          # Exportación
src/
  db/schema.ts          # Migraciones (PRAGMA user_version)
  db/queries.ts         # CRUD + CTEs recursivos
  utils/imagenes.ts     # Fotos en FileSystem
  utils/xlsx.ts         # Generador OOXML manual
  utils/exportar.ts     # ZIP y Excel embebido
  components/           # UI + SelectorUbicacion
  theme.ts              # Paleta navy + ámbar
```

## Generar APK para tu teléfono

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Descarga el `.apk` del enlace que entrega EAS e instálalo directamente.

## Ideas para siguientes iteraciones

- Escaneo de código de barras (`expo-camera` ya trae `BarcodeScanner`).
- Backup automático de `inventario.db` + fotos a S3 (con tu perfil AWS, un presigned URL desde una Lambda sería trivial).
- Importación desde el mismo ZIP exportado (restore completo).
- Selector de fecha nativo (`@react-native-community/datetimepicker`) en lugar del campo AAAA-MM-DD.
