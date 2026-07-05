import { type SQLiteDatabase } from 'expo-sqlite';
import {
  Categoria,
  DatosNuevoItem,
  FiltrosItems,
  Foto,
  Item,
  ItemDetalle,
  ItemListado,
  Ubicacion,
} from '../types';
import { borrarFoto } from '../utils/imagenes';

const SEPARADOR_RUTA = ' › ';

/** CTE que calcula la ruta completa de cada ubicación: "Dormitorio › Cómoda › Cajón 2" */
const CTE_RUTAS = `
  rutas(id, path) AS (
    SELECT id, nombre FROM ubicaciones WHERE parent_id IS NULL
    UNION ALL
    SELECT u.id, r.path || '${SEPARADOR_RUTA}' || u.nombre
    FROM ubicaciones u JOIN rutas r ON u.parent_id = r.id
  )
`;

// ---------- ÍTEMS ----------

export async function listarItems(
  db: SQLiteDatabase,
  filtros: FiltrosItems = {}
): Promise<ItemListado[]> {
  const params: (string | number)[] = [];
  let ctes = `WITH RECURSIVE ${CTE_RUTAS}`;
  const condiciones: string[] = [];

  // Filtro por ubicación: incluye la ubicación elegida y todas sus sub-ubicaciones.
  if (filtros.ubicacionId != null) {
    ctes += `,
      sub(id) AS (
        SELECT ?
        UNION ALL
        SELECT u.id FROM ubicaciones u JOIN sub ON u.parent_id = sub.id
      )`;
    params.push(filtros.ubicacionId);
    condiciones.push('i.ubicacion_id IN (SELECT id FROM sub)');
  }

  if (filtros.texto && filtros.texto.trim().length > 0) {
    const like = `%${filtros.texto.trim()}%`;
    condiciones.push('(i.nombre LIKE ? OR i.descripcion LIKE ?)');
    params.push(like, like);
  }

  if (filtros.categoriaId != null) {
    condiciones.push('i.categoria_id = ?');
    params.push(filtros.categoriaId);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  const sql = `
    ${ctes}
    SELECT
      i.*,
      c.nombre AS categoria,
      r.path AS ubicacion,
      (SELECT f.ruta FROM fotos f WHERE f.item_id = i.id ORDER BY f.id LIMIT 1) AS foto
    FROM items i
    LEFT JOIN categorias c ON c.id = i.categoria_id
    LEFT JOIN rutas r ON r.id = i.ubicacion_id
    ${where}
    ORDER BY i.nombre COLLATE NOCASE
  `;

  return db.getAllAsync<ItemListado>(sql, params);
}

export async function obtenerItem(db: SQLiteDatabase, id: number): Promise<ItemDetalle | null> {
  const item = await db.getFirstAsync<ItemListado>(
    `
    WITH RECURSIVE ${CTE_RUTAS}
    SELECT i.*, c.nombre AS categoria, r.path AS ubicacion, NULL AS foto
    FROM items i
    LEFT JOIN categorias c ON c.id = i.categoria_id
    LEFT JOIN rutas r ON r.id = i.ubicacion_id
    WHERE i.id = ?
    `,
    id
  );
  if (!item) return null;
  const fotos = await db.getAllAsync<Foto>(
    'SELECT * FROM fotos WHERE item_id = ? ORDER BY id',
    id
  );
  return { ...item, fotos, foto: fotos[0]?.ruta ?? null };
}

export async function crearItem(db: SQLiteDatabase, datos: DatosNuevoItem): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO items (nombre, descripcion, categoria_id, ubicacion_id, cantidad, precio, fecha_vencimiento)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    datos.nombre,
    datos.descripcion,
    datos.categoria_id,
    datos.ubicacion_id,
    datos.cantidad,
    datos.precio,
    datos.fecha_vencimiento
  );
  return res.lastInsertRowId;
}

export async function actualizarItem(
  db: SQLiteDatabase,
  id: number,
  datos: DatosNuevoItem
): Promise<void> {
  await db.runAsync(
    `UPDATE items SET
      nombre = ?, descripcion = ?, categoria_id = ?, ubicacion_id = ?,
      cantidad = ?, precio = ?, fecha_vencimiento = ?,
      actualizado_en = datetime('now', 'localtime')
     WHERE id = ?`,
    datos.nombre,
    datos.descripcion,
    datos.categoria_id,
    datos.ubicacion_id,
    datos.cantidad,
    datos.precio,
    datos.fecha_vencimiento,
    id
  );
}

/** Elimina el ítem, sus filas de fotos (cascade) y los archivos de imagen del disco. */
export async function eliminarItem(db: SQLiteDatabase, id: number): Promise<void> {
  const fotos = await db.getAllAsync<Foto>('SELECT * FROM fotos WHERE item_id = ?', id);
  await db.runAsync('DELETE FROM items WHERE id = ?', id);
  for (const f of fotos) {
    await borrarFoto(f.ruta);
  }
}

// ---------- FOTOS ----------

export async function agregarFoto(db: SQLiteDatabase, itemId: number, ruta: string): Promise<void> {
  await db.runAsync('INSERT INTO fotos (item_id, ruta) VALUES (?, ?)', itemId, ruta);
}

export async function eliminarFoto(db: SQLiteDatabase, fotoId: number): Promise<void> {
  const foto = await db.getFirstAsync<Foto>('SELECT * FROM fotos WHERE id = ?', fotoId);
  await db.runAsync('DELETE FROM fotos WHERE id = ?', fotoId);
  if (foto) await borrarFoto(foto.ruta);
}

// ---------- CATEGORÍAS ----------

export async function listarCategorias(db: SQLiteDatabase): Promise<Categoria[]> {
  return db.getAllAsync<Categoria>('SELECT * FROM categorias ORDER BY nombre COLLATE NOCASE');
}

export async function crearCategoria(db: SQLiteDatabase, nombre: string): Promise<number> {
  const res = await db.runAsync('INSERT INTO categorias (nombre) VALUES (?)', nombre.trim());
  return res.lastInsertRowId;
}

export async function renombrarCategoria(db: SQLiteDatabase, id: number, nombre: string): Promise<void> {
  await db.runAsync('UPDATE categorias SET nombre = ? WHERE id = ?', nombre.trim(), id);
}

export async function eliminarCategoria(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM categorias WHERE id = ?', id);
}

// ---------- UBICACIONES ----------

export async function listarHijosUbicacion(
  db: SQLiteDatabase,
  parentId: number | null
): Promise<Ubicacion[]> {
  if (parentId == null) {
    return db.getAllAsync<Ubicacion>(
      'SELECT * FROM ubicaciones WHERE parent_id IS NULL ORDER BY nombre COLLATE NOCASE'
    );
  }
  return db.getAllAsync<Ubicacion>(
    'SELECT * FROM ubicaciones WHERE parent_id = ? ORDER BY nombre COLLATE NOCASE',
    parentId
  );
}

export async function crearUbicacion(
  db: SQLiteDatabase,
  nombre: string,
  parentId: number | null
): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO ubicaciones (nombre, parent_id) VALUES (?, ?)',
    nombre.trim(),
    parentId
  );
  return res.lastInsertRowId;
}

export async function renombrarUbicacion(db: SQLiteDatabase, id: number, nombre: string): Promise<void> {
  await db.runAsync('UPDATE ubicaciones SET nombre = ? WHERE id = ?', nombre.trim(), id);
}

/** Elimina la ubicación y toda su descendencia (cascade). Los ítems quedan "sin ubicación". */
export async function eliminarUbicacion(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM ubicaciones WHERE id = ?', id);
}

export async function rutaUbicacion(db: SQLiteDatabase, id: number): Promise<string | null> {
  const fila = await db.getFirstAsync<{ path: string }>(
    `WITH RECURSIVE ${CTE_RUTAS} SELECT path FROM rutas WHERE id = ?`,
    id
  );
  return fila?.path ?? null;
}

// ---------- ESTADÍSTICAS ----------

export async function contarInventario(
  db: SQLiteDatabase
): Promise<{ items: number; fotos: number }> {
  const i = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM items');
  const f = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM fotos');
  return { items: i?.n ?? 0, fotos: f?.n ?? 0 };
}
