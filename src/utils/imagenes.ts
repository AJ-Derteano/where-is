import * as FileSystem from 'expo-file-system/legacy';

/**
 * Las fotos se guardan en el directorio de documentos de la app y en la BD
 * solo se persiste el NOMBRE del archivo. Nunca guardes la ruta absoluta:
 * en iOS el directorio de la app cambia entre reinstalaciones/actualizaciones.
 */
const DIRECTORIO_FOTOS = `${FileSystem.documentDirectory}fotos/`;

export async function asegurarDirectorioFotos(): Promise<void> {
  const info = await FileSystem.getInfoAsync(DIRECTORIO_FOTOS);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(DIRECTORIO_FOTOS, { intermediates: true });
  }
}

/** Ruta absoluta (uri file://) de una foto a partir de su nombre de archivo. */
export function rutaFoto(nombreArchivo: string): string {
  return DIRECTORIO_FOTOS + nombreArchivo;
}

const EXTENSIONES_VALIDAS = ['png', 'jpg', 'jpeg'];

/** Copia una imagen temporal (del picker/cámara) al almacenamiento de la app. Devuelve el nombre de archivo. */
export async function guardarFoto(uriOrigen: string): Promise<string> {
  await asegurarDirectorioFotos();
  const extRaw = uriOrigen.split('.').pop()?.toLowerCase() ?? 'jpg';
  const ext = EXTENSIONES_VALIDAS.includes(extRaw) ? extRaw : 'jpg';
  const nombre = `foto_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await FileSystem.copyAsync({ from: uriOrigen, to: DIRECTORIO_FOTOS + nombre });
  return nombre;
}

export async function borrarFoto(nombreArchivo: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(DIRECTORIO_FOTOS + nombreArchivo, { idempotent: true });
  } catch {
    // El archivo puede no existir; no es un error fatal.
  }
}

export async function leerFotoBase64(nombreArchivo: string): Promise<string> {
  return FileSystem.readAsStringAsync(DIRECTORIO_FOTOS + nombreArchivo, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

export function extensionFoto(nombreArchivo: string): 'png' | 'jpeg' {
  return nombreArchivo.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
}
