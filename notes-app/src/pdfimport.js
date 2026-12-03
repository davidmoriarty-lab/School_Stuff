// Import PDFs (and pictures) as note pages. Each PDF page is drawn to a picture and becomes the page's
// background, so you can write on it exactly like your current FigJam workflow. Its text is also pulled out
// so the library search can find it.
import * as pdfjs from 'pdfjs-dist/build/pdf.min.mjs';
import { PDF_WORKER_SRC } from './generated/data.js';
import { addAsset, newPage } from './state.js';
import { canvasToBlob, loadImage } from './util.js';

let workerReady = false;
function setupWorker() {
  if (workerReady) return; workerReady = true;
  // Workers can't be loaded from a file:// address, so we hand the browser the worker's code as a Blob instead.
  const url = URL.createObjectURL(new Blob([PDF_WORKER_SRC], { type: 'text/javascript' }));
  const w = new Worker(url);
  w.addEventListener('error', e => console.error('PDF worker failed to start:', e.message || e.filename || e));
  pdfjs.GlobalWorkerOptions.workerPort = w;
}

/** -> {pages:[...], searchText} ; onProgress(done, total) */
export async function pagesFromFiles(files, onProgress = () => {}) {
  const pages = []; let searchText = '';
  for (const f of files) {
    if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) {
      setupWorker();
      const task = pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) });
      const doc = await task.promise;
      for (let i = 1; i <= doc.numPages; i++) {
        const pg = await doc.getPage(i);
        const base = pg.getViewport({ scale: 1 });
        const pw = Math.round(base.width * 96 / 72), ph = Math.round(base.height * 96 / 72);   // PDF points -> CSS pixels
        const vp = pg.getViewport({ scale: (pw * 2) / base.width });                            // render at 2x for crisp zoom
        const canvas = document.createElement('canvas'); canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
        await pg.render({ canvasContext: canvas.getContext('2d'), viewport: vp, background: '#ffffff' }).promise;
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.9);
        const asset = await addAsset(blob, 'jpg');
        pages.push(newPage(pw, ph, { type: 'image', asset }));
        try { searchText += ' ' + (await pg.getTextContent()).items.map(t => t.str).join(' '); } catch { /* scanned pages have no text */ }
        onProgress(pages.length, doc.numPages);
      }
      try { await task.destroy(); } catch { /* cleanup only */ }
    } else if (f.type.startsWith('image/')) {
      const img = await loadImage(URL.createObjectURL(f));
      const k = 1280 / Math.max(img.naturalWidth, img.naturalHeight);
      const asset = await addAsset(f, (f.name.split('.').pop() || 'png').toLowerCase().replace('jpeg', 'jpg'));
      pages.push(newPage(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k), { type: 'image', asset }));
      onProgress(pages.length, files.length);
    }
  }
  return { pages, searchText: searchText.replace(/\s+/g, ' ').trim().slice(0, 20000) };
}
