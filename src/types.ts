export interface Categoria {
  id: number;
  nombre: string;
}

export interface Ubicacion {
  id: number;
  nombre: string;
  parent_id: number | null;
}

export interface Foto {
  id: number;
  item_id: number;
  ruta: string; // solo el nombre de archivo dentro del directorio de fotos
}

export interface Item {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria_id: number | null;
  ubicacion_id: number | null;
  cantidad: number;
  precio: number | null;
  fecha_vencimiento: string | null; // YYYY-MM-DD
  creado_en: string;
  actualizado_en: string | null;
}

/** Ítem enriquecido para listados y detalle */
export interface ItemListado extends Item {
  categoria: string | null;
  ubicacion: string | null; // ruta completa: "Dormitorio › Cómoda › Cajón 2"
  foto: string | null; // primera foto (nombre de archivo)
}

export interface ItemDetalle extends ItemListado {
  fotos: Foto[];
}

export interface FiltrosItems {
  texto?: string;
  categoriaId?: number | null;
  ubicacionId?: number | null; // incluye sub-ubicaciones
}

export interface DatosNuevoItem {
  nombre: string;
  descripcion: string | null;
  categoria_id: number | null;
  ubicacion_id: number | null;
  cantidad: number;
  precio: number | null;
  fecha_vencimiento: string | null;
}
