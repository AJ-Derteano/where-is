import JSZip from 'jszip';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { type SQLiteDatabase } from 'expo-sqlite';
import { generarXlsxBase64, FilaXlsx } from './xlsx';
import { extensionFoto, leerFotoBase64 } from './imagenes';

interface FilaInventario {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  ubicacion: string | null;
  cantidad: number;
  precio: number | null;
  fecha_vencimiento: string | null;
  creado_en: string;
}

const CABECERAS = [
  'ID',
  'Nombre',
  'Descripción',
  'Categoría',
  'Ubicación',
  'Cantidad',
  'Precio (S/)',
  'Vencimiento',
  'Registrado',
];

async function obtenerFilas(db: SQLiteDatabase): Promise<FilaInventario[]> {
  return db.getAllAsync<FilaInventario>(`
    WITH RECURSIVE rutas(id, path) AS (
      SELECT id, nombre FROM ubicaciones WHERE parent_id IS NULL
      UNION ALL
      SELECT u.id, r.path || ' › ' || u.nombre
      FROM ubicaciones u JOIN rutas r ON u.parent_id = r.id
    )
    SELECT i.id, i.nombre, i.descripcion, c.nombre AS categoria, r.path AS ubicacion,
           i.cantidad, i.precio, i.fecha_vencimiento, i.creado_en
    FROM items i
    LEFT JOIN categorias c ON c.id = i.categoria_id
    LEFT JOIN rutas r ON r.id = i.ubicacion_id
    ORDER BY i.nombre COLLATE NOCASE
  `);
}

async function obtenerFotosPorItem(db: SQLiteDatabase): Promise<Map<number, string[]>> {
  const filas = await db.getAllAsync<{ item_id: number; ruta: string }>(
    'SELECT item_id, ruta FROM fotos ORDER BY id'
  );
  const mapa = new Map<number, string[]>();
  for (const f of filas) {
    const lista = mapa.get(f.item_id) ?? [];
    lista.push(f.ruta);
    mapa.set(f.item_id, lista);
  }
  return mapa;
}

function celdasBase(item: FilaInventario): (string | number | null)[] {
  return [
    item.id,
    item.nombre,
    item.descripcion,
    item.categoria ?? 'Sin categoría',
    item.ubicacion ?? 'Sin ubicación',
    item.cantidad,
    item.precio,
    item.fecha_vencimiento,
    item.creado_en,
  ];
}

function marcaDeFecha(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

async function compartirArchivo(rutaDestino: string, base64: string, mimeType: string): Promise<void> {
  await FileSystem.writeAsStringAsync(rutaDestino, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(rutaDestino, { mimeType, dialogTitle: 'Exportar inventario' });
  } else {
    throw new Error('Compartir no está disponible en este dispositivo.');
  }
}

/**
 * Opción 1: ZIP con inventario.xlsx + carpeta /imagenes.
 * El Excel incluye una columna con los nombres de archivo de cada foto.
 * Robusto y liviano: recomendado para colecciones grandes.
 */
export async function exportarZip(db: SQLiteDatabase): Promise<void> {
  const [items, fotosPorItem] = await Promise.all([obtenerFilas(db), obtenerFotosPorItem(db)]);

  const filas: FilaXlsx[] = items.map((item) => ({
    celdas: [...celdasBase(item), (fotosPorItem.get(item.id) ?? []).join(', ')],
  }));

  const xlsxBase64 = await generarXlsxBase64([...CABECERAS, 'Archivos de foto'], filas, false);

  const zip = new JSZip();
  zip.file('inventario.xlsx', xlsxBase64, { base64: true });

  for (const rutas of fotosPorItem.values()) {
    for (const nombre of rutas) {
      try {
        const b64 = await leerFotoBase64(nombre);
        zip.file(`imagenes/${nombre}`, b64, { base64: true });
      } catch {
        // Foto faltante en disco: se omite sin romper el export.
      }
    }
  }

  const zipBase64 = await zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });
  const destino = `${FileSystem.cacheDirectory}inventario_${marcaDeFecha()}.zip`;
  await compartirArchivo(destino, zipBase64, 'application/zip');
}

/**
 * Opción 2: un único .xlsx con la primera foto de cada ítem embebida.
 * Más visual, pero el archivo crece con cada imagen.
 */
export async function exportarExcelConImagenes(db: SQLiteDatabase): Promise<void> {
  const [items, fotosPorItem] = await Promise.all([obtenerFilas(db), obtenerFotosPorItem(db)]);

  const filas: FilaXlsx[] = [];
  for (const item of items) {
    const primera = (fotosPorItem.get(item.id) ?? [])[0];
    let imagen = null;
    if (primera) {
      try {
        imagen = { base64: await leerFotoBase64(primera), ext: extensionFoto(primera) };
      } catch {
        imagen = null;
      }
    }
    filas.push({ celdas: celdasBase(item), imagen });
  }

  const xlsxBase64 = await generarXlsxBase64(CABECERAS, filas, true);
  const destino = `${FileSystem.cacheDirectory}inventario_${marcaDeFecha()}.xlsx`;
  await compartirArchivo(
    destino,
    xlsxBase64,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
}
