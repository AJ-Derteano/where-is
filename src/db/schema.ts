import { type SQLiteDatabase } from 'expo-sqlite';

const CATEGORIAS_INICIALES = [
  'Perfumes',
  'Cuidado personal',
  'Herramientas',
  'Limpieza',
  'Insumos de casa',
  'Tecnología',
  'Otros',
];

export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  // WAL mejora el rendimiento de escritura; FK debe activarse por conexión.
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = fila?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS categorias (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS ubicaciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        parent_id INTEGER REFERENCES ubicaciones(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        descripcion TEXT,
        categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
        ubicacion_id INTEGER REFERENCES ubicaciones(id) ON DELETE SET NULL,
        cantidad INTEGER NOT NULL DEFAULT 1,
        precio REAL,
        fecha_vencimiento TEXT,
        creado_en TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        actualizado_en TEXT
      );

      CREATE TABLE IF NOT EXISTS fotos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        ruta TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_items_nombre ON items(nombre);
      CREATE INDEX IF NOT EXISTS idx_items_categoria ON items(categoria_id);
      CREATE INDEX IF NOT EXISTS idx_items_ubicacion ON items(ubicacion_id);
      CREATE INDEX IF NOT EXISTS idx_fotos_item ON fotos(item_id);
      CREATE INDEX IF NOT EXISTS idx_ubicaciones_parent ON ubicaciones(parent_id);
    `);

    for (const nombre of CATEGORIAS_INICIALES) {
      await db.runAsync('INSERT OR IGNORE INTO categorias (nombre) VALUES (?)', nombre);
    }

    await db.execAsync('PRAGMA user_version = 1');
  }

  // Futuras migraciones: if (version < 2) { ... PRAGMA user_version = 2 }
}
