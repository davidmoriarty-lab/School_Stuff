// Export: the way notes leave the app (FigJam, Schoology, print).
//
// How a page becomes a picture:
//   1. Build the page as normal HTML in a hidden, off-screen box (same renderer as the screen).
//   2. "html-to-image" photographs that box into a canvas (it copies the HTML into an SVG, which the browser can draw).
//   3. We draw your pen and highlighter strokes on top of that canvas ourselves (they're data, not HTML).
//   4. Pages become PDF pages (our own small writer) or PNG files.
// Simulations can't run inside a picture, so each one becomes a card: a snapshot (built-in sims), its title,
// and a QR code + link students can use to open it.
import { toCanvas } from 'html-to-image';
import JSZip from 'jszip';
import { S, className, inkPage, assetBlob, flush, saveLibrary, loadLibrary } from './state.js';
import { storage } from './storage.js';
import { h, modal, toast, download, safeName, canvasToBlob, sleep, emit } from './util.js';
import { renderPageBackground, syncLayer } from './render.js';
import { drawStrokes } from './ink.js';
import { snapshotSim, shareUrlFor, standaloneHtml } from './sims.js';
import { buildPdf } from './pdfwriter.js';

/**
 * kind: 'annotated' (your writing for the class, reveals as you left them)
 *       'clean'     (shared notes only; reveal boxes hidden -> the student handout)
 *       'key'       (shared notes only; every answer shown -> teacher key)
 */
export async function renderPageCanvas(note, page, ink, kind, scale = 2) {
  const withInk = kind === 'annotated';
  const ip = withInk ? (ink.pages[page.id] || { strokes: [], items: [], reveals: {}, sims: {} }) : null;
  const wrap = h('div', { style: { position: 'fixed', left: '-20000px', top: '0', width: page.w + 'px', height: page.h + 'px', pointerEvents: 'none' } });
  const root = h('div', { class: 'page-world export', style: { position: 'relative', width: page.w + 'px', height: page.h + 'px', background: '#fff' } });
  const bgEl = h('div', { class: 'page-bg' }), content = h('div', { class: 'layer content' }), annot = h('div', { class: 'layer annot' });
  root.append(bgEl, content, annot); wrap.append(root); document.body.append(wrap);
  try {
    const snapshots = {};
    for (const o of page.objects) if (o.type === 'sim') snapshots[o.id] = await snapshotSim(o, withInk ? ip.sims[o.id] : null);
    const env = { live: false, pageId: page.id, pending: [], snapshots, reveals: ip?.reveals, hideReveals: kind === 'clean', openAll: kind === 'key' };
    renderPageBackground(bgEl, page, env);
    syncLayer(content, page.objects, env);
    if (withInk) syncLayer(annot, ip.items, env);
    await Promise.all(env.pending); await document.fonts.ready; await sleep(60);
    const canvas = await toCanvas(root, { pixelRatio: scale, width: page.w, height: page.h, backgroundColor: '#ffffff', cacheBust: false });
    if (withInk) {
      const ctx = canvas.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.globalCompositeOperation = 'multiply'; drawStrokes(ctx, ip.strokes, 'hl');     // highlighter keeps text readable
      ctx.globalCompositeOperation = 'source-over'; drawStrokes(ctx, ip.strokes, 'pen');
    }
    return canvas;
  } finally { wrap.remove(); }
}

const kindLabel = { annotated: 'annotated', clean: 'student copy', key: 'answer key' };

export async function exportPDF({ note, ink, classId, kind, indices, onProgress }) {
  await flush();
  const pages = [];
  for (let n = 0; n < indices.length; n++) {
    onProgress?.(n, indices.length);
    const page = note.pages[indices[n]];
    const canvas = await renderPageCanvas(note, page, ink, kind, 2);
    const jpeg = new Uint8Array(await (await canvasToBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
    const links = page.objects.filter(o => o.type === 'sim' && shareUrlFor(o)).map(o => ({ x: o.x, y: o.y, w: o.w, h: o.h, url: shareUrlFor(o) }));
    pages.push({ w: page.w, h: page.h, jpeg, iw: canvas.width, ih: canvas.height, links });
  }
  const label = kind === 'annotated' ? `${className(classId)} - ` : '';
  download(buildPdf(pages), `${safeName(note.title)} - ${label}${kindLabel[kind]}.pdf`);
}

export async function exportPNGs({ note, ink, classId, kind, indices, onProgress }) {
  await flush();
  const base = `${safeName(note.title)} - ${kind === 'annotated' ? className(classId) + ' - ' : ''}${kindLabel[kind]}`;
  if (indices.length === 1) {
    const c = await renderPageCanvas(note, note.pages[indices[0]], ink, kind, 2);
    download(await canvasToBlob(c), `${base} - page ${indices[0] + 1}.png`); return;
  }
  const zip = new JSZip();
  for (let n = 0; n < indices.length; n++) {
    onProgress?.(n, indices.length);
    const c = await renderPageCanvas(note, note.pages[indices[n]], ink, kind, 2);
    zip.file(`page-${String(indices[n] + 1).padStart(2, '0')}.png`, await canvasToBlob(c));
  }
  download(await zip.generateAsync({ type: 'blob' }), `${base} (PNG pages).zip`);
}

// ---------- the Export dialog ----------
export function openExportDialog(currentOnly = false) {
  const note = S.note, ink = S.ink;
  const kindSel = h('select', {},
    h('option', { value: 'annotated' }, `Annotated: my writing for ${className(S.classId)}`),
    h('option', { value: 'clean' }, 'Student copy: shared notes only, answers hidden'),
    h('option', { value: 'key' }, 'Answer key: shared notes only, answers shown'));
  const fmtSel = h('select', {}, h('option', { value: 'pdf' }, 'PDF (one file; good for Schoology and FigJam)'), h('option', { value: 'png' }, 'PNG pictures (one per page; drag into FigJam)'));
  const rangeSel = h('select', {}, h('option', { value: 'all' }, `All ${note.pages.length} pages`), h('option', { value: 'cur' }, `Just page ${S.pageIndex + 1}`));
  if (currentOnly) rangeSel.value = 'cur';
  const status = h('div', { class: 'muted' }, '');
  const body = h('div', { class: 'form' },
    h('label', {}, 'What to export', kindSel), h('label', {}, 'Format', fmtSel), h('label', {}, 'Pages', rangeSel),
    h('p', { class: 'muted' }, 'Simulations become a picture with a QR code and link. Set the student link in each simulation\'s properties (select it in Edit mode).'), status);
  modal({ title: 'Export', content: body, buttons: [{ label: 'Cancel' }, {
    label: 'Export', primary: true, onClick: async () => {
      const indices = rangeSel.value === 'cur' ? [S.pageIndex] : note.pages.map((_, i) => i);
      const job = { note, ink, classId: S.classId, kind: kindSel.value, indices, onProgress: (n, t) => { status.textContent = `Rendering page ${n + 1} of ${t}...`; } };
      status.textContent = 'Starting...';
      try { await (fmtSel.value === 'pdf' ? exportPDF(job) : exportPNGs(job)); toast('Export finished: check your Downloads folder.'); return true; }
      catch (e) { console.error(e); status.textContent = 'Export failed: ' + e.message; return false; }
    } }] });
}

// ---------- simulations as standalone files ----------
export async function exportSimHtml(obj) {
  if (obj.kind === 'builtin') {
    const state = S.ink ? inkPage().sims[obj.id] : null;
    download(new Blob([standaloneHtml(obj, state)], { type: 'text/html' }), `${safeName(obj.title || obj.simId)}.html`);
  } else if (obj.kind === 'file') {
    const b = await assetBlob(obj.asset); if (b) download(b, obj.fileName || 'simulation.html');
  } else toast('This simulation lives at a web address or in your simulations folder, so there is no separate file to export.');
}

// ---------- backup / restore the whole library ----------
export async function exportProjectZip() {
  await flush();
  const zip = new JSZip();
  const paths = (await storage.listAll()).filter(p => !p.startsWith('history/'));
  for (const p of paths) zip.file(p, await storage.readBlob(p));
  download(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), `interactive-notes-backup-${new Date().toISOString().slice(0, 10)}.zip`);
  toast(`Backed up ${paths.length} files.`);
}

export async function importProjectZip(file) {
  const zip = await JSZip.loadAsync(file);
  const incoming = zip.file('library.json') ? JSON.parse(await zip.file('library.json').async('string')) : null;
  if (!incoming) throw new Error('That zip does not look like a notes backup (no library.json).');
  let count = 0;
  for (const [path, entry] of Object.entries(zip.files)) {
    if (entry.dir || path === 'library.json') continue;
    await storage.writeBlob(path, await entry.async('blob')); count++;
  }
  const lib = S.lib || await loadLibrary();
  // A fresh install has only an auto-made empty class, so adopt the backup's classes outright (otherwise you'd get two
  // "Class 1"s and your writing would hang off the second one). If you already have notes, merge by id instead.
  if (!lib.notes.length && incoming.classes?.length) lib.classes = incoming.classes.map(c => ({ ...c }));
  for (const c of incoming.classes || []) if (!lib.classes.some(x => x.id === c.id)) lib.classes.push(c);
  for (const n of incoming.notes || []) { const i = lib.notes.findIndex(x => x.id === n.id); if (i >= 0) lib.notes[i] = n; else lib.notes.push(n); }
  await saveLibrary(); emit('library');
  return count;
}
