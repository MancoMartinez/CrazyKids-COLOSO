// Lee el PDF que manda el cliente dentro del navegador. No sube el archivo a ningún servidor.
// Si el PDF trae texto (exportado de Excel o Word), devuelve los renglones con su posición.
// Si es un escaneo, devuelve la imagen de cada página para transcribirla.
import { rowsFromPdfItems } from './clientFormats.js';
let loading;
async function pdfjs() {
  loading ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs'),
  ]).then(([lib, worker]) => {
    globalThis.pdfjsWorker = worker;
    return lib;
  });
  return loading;
}
export async function readPdf(file, { maxPages = 20 } = {}) {
  const lib = await pdfjs(),
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const rows = [],
    images = [];
  for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
    const page = await doc.getPage(i),
      content = await page.getTextContent(),
      pageRows = rowsFromPdfItems(content.items);
    if (pageRows.length) rows.push(...pageRows);
    else {
      const view = page.getViewport({ scale: 1.4 }),
        canvas = document.createElement('canvas');
      canvas.width = view.width;
      canvas.height = view.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: view }).promise;
      images.push(canvas.toDataURL('image/jpeg', 0.82));
    }
  }
  return { rows, images, pages: doc.numPages };
}
