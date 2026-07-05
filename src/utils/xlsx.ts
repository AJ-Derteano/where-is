import JSZip from 'jszip';

/**
 * Generador minimalista de archivos .xlsx construyendo el OOXML a mano.
 *
 * ¿Por qué no exceljs? exceljs depende de módulos de Node (stream, buffer)
 * que requieren polyfills frágiles en React Native. Un .xlsx es solo un ZIP
 * de XMLs, así que lo construimos directamente con JSZip: cero polyfills,
 * y soporta imágenes embebidas mediante drawings (xdr).
 */

export interface ImagenXlsx {
  base64: string;
  ext: 'png' | 'jpeg';
}

export interface FilaXlsx {
  celdas: (string | number | null | undefined)[];
  imagen?: ImagenXlsx | null;
}

const EMU_IMAGEN = 780000; // ~0.81 pulgadas
const ALTO_FILA_IMAGEN = 64; // puntos

function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function letraColumna(indice: number): string {
  let s = '';
  let n = indice + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function celdaXml(col: number, fila: number, valor: string | number | null | undefined): string {
  const ref = `${letraColumna(col)}${fila}`;
  if (valor == null || valor === '') return '';
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return `<c r="${ref}"><v>${valor}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(String(valor))}</t></is></c>`;
}

/**
 * Genera un .xlsx y lo devuelve como base64.
 * Si `filas[n].imagen` está presente y `conImagenes` es true, la imagen se
 * embebe anclada a una columna extra "Foto" en la fila correspondiente.
 */
export async function generarXlsxBase64(
  cabeceras: string[],
  filas: FilaXlsx[],
  conImagenes: boolean,
  nombreHoja = 'Inventario'
): Promise<string> {
  const zip = new JSZip();

  const cabecerasFinales = conImagenes ? [...cabeceras, 'Foto'] : cabeceras;
  const nCols = cabecerasFinales.length;
  const colFoto = nCols - 1; // índice 0-based de la columna de imagen

  // ----- sheetData -----
  let sheetData = '<row r="1">';
  cabecerasFinales.forEach((h, i) => {
    sheetData += celdaXml(i, 1, h);
  });
  sheetData += '</row>';

  const imagenes: { filaExcel: number; img: ImagenXlsx }[] = [];

  filas.forEach((fila, idx) => {
    const numFila = idx + 2;
    const tieneImagen = conImagenes && fila.imagen != null;
    const attrs = tieneImagen ? ` ht="${ALTO_FILA_IMAGEN}" customHeight="1"` : '';
    sheetData += `<row r="${numFila}"${attrs}>`;
    fila.celdas.forEach((valor, i) => {
      sheetData += celdaXml(i, numFila, valor);
    });
    sheetData += '</row>';
    if (tieneImagen && fila.imagen) {
      imagenes.push({ filaExcel: numFila, img: fila.imagen });
    }
  });

  // ----- cols (anchos) -----
  let cols = `<cols><col min="1" max="${conImagenes ? nCols - 1 : nCols}" width="24" customWidth="1"/>`;
  if (conImagenes) {
    cols += `<col min="${nCols}" max="${nCols}" width="13" customWidth="1"/>`;
  }
  cols += '</cols>';

  const hayDrawing = imagenes.length > 0;

  const worksheet =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    cols +
    `<sheetData>${sheetData}</sheetData>` +
    (hayDrawing ? `<drawing r:id="rId1"/>` : '') +
    `</worksheet>`;

  // ----- drawing (imágenes ancladas) -----
  if (hayDrawing) {
    let anclas = '';
    let rels = '';
    imagenes.forEach((entrada, i) => {
      const rId = `rId${i + 1}`;
      const nombreMedia = `image${i + 1}.${entrada.img.ext === 'png' ? 'png' : 'jpeg'}`;
      zip.file(`xl/media/${nombreMedia}`, entrada.img.base64, { base64: true });
      rels +=
        `<Relationship Id="${rId}" ` +
        `Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" ` +
        `Target="../media/${nombreMedia}"/>`;
      anclas +=
        `<xdr:oneCellAnchor>` +
        `<xdr:from><xdr:col>${colFoto}</xdr:col><xdr:colOff>19050</xdr:colOff>` +
        `<xdr:row>${entrada.filaExcel - 1}</xdr:row><xdr:rowOff>19050</xdr:rowOff></xdr:from>` +
        `<xdr:ext cx="${EMU_IMAGEN}" cy="${EMU_IMAGEN}"/>` +
        `<xdr:pic>` +
        `<xdr:nvPicPr><xdr:cNvPr id="${i + 1}" name="Foto ${i + 1}"/>` +
        `<xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>` +
        `<xdr:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
        `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${EMU_IMAGEN}" cy="${EMU_IMAGEN}"/></a:xfrm>` +
        `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>` +
        `</xdr:pic>` +
        `<xdr:clientData/>` +
        `</xdr:oneCellAnchor>`;
    });

    const drawing =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ` +
      `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      anclas +
      `</xdr:wsDr>`;

    zip.file('xl/drawings/drawing1.xml', drawing);
    zip.file(
      'xl/drawings/_rels/drawing1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`
    );
    zip.file(
      'xl/worksheets/_rels/sheet1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" ` +
        `Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" ` +
        `Target="../drawings/drawing1.xml"/>` +
        `</Relationships>`
    );
  }

  // ----- partes fijas del paquete -----
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Default Extension="png" ContentType="image/png"/>` +
      `<Default Extension="jpeg" ContentType="image/jpeg"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      (hayDrawing
        ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
        : '') +
      `</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" ` +
      `Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" ` +
      `Target="xl/workbook.xml"/>` +
      `</Relationships>`
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${escaparXml(nombreHoja)}" sheetId="1" r:id="rId1"/></sheets>` +
      `</workbook>`
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" ` +
      `Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" ` +
      `Target="worksheets/sheet1.xml"/>` +
      `</Relationships>`
  );

  zip.file('xl/worksheets/sheet1.xml', worksheet);

  return zip.generateAsync({
    type: 'base64',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
