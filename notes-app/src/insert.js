// Inserting things into the notes, plus page management.
import katex from 'katex/dist/katex.mjs';
import { S, curPage, inkPage, markDirty, addAsset, newPage, goToPage } from './state.js';
import { stage } from './stage.js';
import { hist, addItems, modifyItems } from './history.js';
import { layer, setSelection, setTool, beginTextEdit } from './tools.js';
import { BUILTIN_SIMS, REPO_SIMS, simsFolderPresent } from './sims.js';
import { pagesFromFiles } from './pdfimport.js';
import { h, uid, modal, toast, pickFiles, loadImage, canvasToBlob, on, emit, ask, deepClone } from './util.js';

// ---------- placing objects ----------
/** Put a new object in the middle of what you're looking at, on the active layer (class writing or shared notes). */
export function insertObject(o, { select = true } = {}) {
  const page = curPage(), c = stage.toPage({ clientX: stage.el.getBoundingClientRect().left + stage.w / 2, clientY: stage.el.getBoundingClientRect().top + stage.h / 2 });
  const w = o.w || 300, hh = o.h || 100;
  o.x = Math.round(Math.max(10, Math.min(page.w - w - 10, c.x - w / 2)));
  o.y = Math.round(Math.max(10, Math.min(page.h - hh - 10, c.y - hh / 2)));
  const L = layer();
  addItems(L.arr, o, L.dirty);
  if (select) { setTool('select'); setSelection([{ k: 'obj', it: o, arr: L.arr, dirty: L.dirty }]); }
  return o;
}

export async function addImageBlob(blob, name = 'image.png') {
  let ext = (name.split('.').pop() || 'png').toLowerCase().replace('jpeg', 'jpg');
  if (!/^(png|jpg|gif|webp|svg)$/.test(ext)) ext = blob.type.includes('jpeg') ? 'jpg' : 'png';
  const url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  let { naturalWidth: nw, naturalHeight: nh } = img;
  if (ext !== 'svg' && ext !== 'gif' && nw > 2400) {          // keep files a sensible size
    const k = 2400 / nw, c = document.createElement('canvas'); c.width = 2400; c.height = Math.round(nh * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    blob = await canvasToBlob(c, ext === 'png' ? 'image/png' : 'image/jpeg', 0.9); nw = c.width; nh = c.height;
  }
  URL.revokeObjectURL(url);
  const asset = await addAsset(blob, ext);
  const page = curPage(), k = Math.min(1, (page.w * 0.6) / nw, (page.h * 0.7) / nh);
  insertObject({ id: uid('o'), type: 'image', asset, w: Math.round(nw * k) || 200, h: Math.round(nh * k) || 200 });
}
export async function pickImage() { for (const f of await pickFiles('image/*', true)) await addImageBlob(f, f.name); }

// ---------- math ----------
const SNIPPETS = [['fraction', '\\frac{a}{b}'], ['square root', '\\sqrt{x}'], ['x²', 'x^{2}'], ['water', '\\ce{H2O}'], ['reaction', '\\ce{2H2 + O2 -> 2H2O}'],
  ['equilibrium', '\\ce{N2 + 3H2 <=> 2NH3}'], ['ion', '\\ce{SO4^2-}'], ['ΔH', '\\Delta H^\\circ'], ['Ka', 'K_a = \\frac{[H^+][A^-]}{[HA]}'], ['pH', 'pH = -\\log[H^+]'], ['PV = nRT', 'PV = nRT']];
export function openMathDialog(existing) {
  const ta = h('textarea', { rows: 3, class: 'wide-input mono', placeholder: 'Type LaTeX, e.g.  \\frac{a}{b}   or a reaction like  \\ce{2H2 + O2 -> 2H2O}' }, existing?.tex || '');
  const prev = h('div', { class: 'math-preview' });
  const size = h('input', { type: 'number', min: 12, max: 120, value: existing?.fs || 36, style: { width: '70px' } });
  const disp = h('input', { type: 'checkbox' }); disp.checked = !!existing?.display;
  const draw = () => { try { katex.render(ta.value || '\\ ', prev, { throwOnError: false, displayMode: disp.checked }); } catch { prev.textContent = ta.value; } prev.style.fontSize = size.value + 'px'; };
  ta.addEventListener('input', draw); size.addEventListener('input', draw); disp.addEventListener('change', draw); draw();
  const chips = h('div', { class: 'chips' }, SNIPPETS.map(([label, tex]) => h('button', { class: 'chip', onclick: () => { ta.setRangeText(tex, ta.selectionStart, ta.selectionEnd, 'end'); ta.focus(); draw(); } }, label)));
  modal({ title: existing ? 'Edit equation' : 'Insert equation or chemical formula', wide: true,
    content: h('div', { class: 'form' }, chips, ta, h('div', { class: 'row' }, h('label', { class: 'inline' }, 'Size ', size), h('label', { class: 'inline' }, disp, ' Centered display style')), prev),
    buttons: [{ label: 'Cancel' }, { label: existing ? 'Save' : 'Insert', primary: true, onClick: () => {
      const tex = ta.value.trim(); if (!tex) return;
      if (existing) { const L = layerOf(existing); modifyItems(existing, o => { o.tex = tex; o.fs = +size.value; o.display = disp.checked; }, L.dirty); }
      else insertObject({ id: uid('o'), type: 'math', tex, fs: +size.value, display: disp.checked, color: S.toolOpts.text.color, w: 200, h: 60 });
    } }] });
}
const layerOf = o => (curPage().objects.includes(o) ? { dirty: 'note' } : { dirty: 'ink' });

// ---------- reveal boxes / blanks ----------
export function openRevealDialog(existing) {
  const style = h('select', {}, h('option', { value: 'box' }, 'Box: shows "Tap to reveal" until you tap it'), h('option', { value: 'blank' }, 'Blank line: empty space to write on; tap to show the answer'));
  style.value = existing?.style || 'box';
  const label = h('input', { type: 'text', class: 'wide-input', value: existing?.label || 'Tap to reveal', placeholder: 'Label shown before revealing' });
  const answer = h('textarea', { rows: 3, class: 'wide-input', placeholder: 'The answer (shown when revealed; leave empty for a plain blank)' }, (existing?.answer || '').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]*>/g, ''));
  const fs = h('input', { type: 'number', min: 12, max: 90, value: existing?.fs || 26, style: { width: '70px' } });
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  modal({ title: existing ? 'Edit reveal box' : 'Insert reveal box / blank',
    content: h('div', { class: 'form' }, h('label', {}, 'Style', style), h('label', {}, 'Label', label), h('label', {}, 'Answer', answer), h('label', { class: 'inline' }, 'Text size ', fs),
      h('p', { class: 'muted' }, 'Handout exports hide the answer. The answer key export shows it. Whether it is revealed is remembered separately for each class.')),
    buttons: [{ label: 'Cancel' }, { label: existing ? 'Save' : 'Insert', primary: true, onClick: () => {
      const vals = { style: style.value, label: label.value, answer: esc(answer.value), fs: +fs.value };
      if (existing) modifyItems(existing, o => Object.assign(o, vals), 'note');
      else insertObject({ id: uid('o'), type: 'reveal', w: style.value === 'blank' ? 260 : 320, h: style.value === 'blank' ? 44 : 70, ...vals });
    } }] });
}

// ---------- simulations ----------
export function openSimDialog(existing) {
  let choice = existing ? { kind: existing.kind, simId: existing.simId, folder: existing.folder, url: existing.url, asset: existing.asset, fileName: existing.fileName } : { kind: 'builtin', simId: BUILTIN_SIMS[0]?.id };
  const title = h('input', { type: 'text', class: 'wide-input', value: existing?.title || '', placeholder: 'Optional title (shown on exports)' });
  const share = h('input', { type: 'text', class: 'wide-input', value: existing?.shareUrl || '', placeholder: 'Optional: the link students should open (for the QR code)' });
  const urlIn = h('input', { type: 'text', class: 'wide-input', placeholder: 'https://phet.colorado.edu/sims/html/...', value: existing?.kind === 'url' ? existing.url : '' });
  const list = h('div', { class: 'pick-list' });
  let folderThere = true; simsFolderPresent().then(ok => { folderThere = ok; render(); });
  const render = () => {
    list.replaceChildren(
      h('h4', {}, 'Built in (remembers its settings for each class; shows a picture on exports)'),
      ...BUILTIN_SIMS.map(s => row(s.title, choice.kind === 'builtin' && choice.simId === s.id, () => { choice = { kind: 'builtin', simId: s.id }; render(); })),
      h('h4', {}, 'Your simulations (' + (folderThere ? 'from the folder next to this file' : 'online copies: the folder is not next to this file, so these need internet') + ')'),
      ...REPO_SIMS.map(s => row(s.title, choice.kind === 'repo' && choice.folder === s.folder, () => { choice = { kind: 'repo', folder: s.folder }; render(); })),
      h('h4', {}, 'Other'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => {
        const [f] = await pickFiles('.html,text/html'); if (!f) return;
        choice = { kind: 'file', asset: await addAsset(f, 'html'), fileName: f.name }; render();
      } }, choice.kind === 'file' ? `HTML file: ${choice.fileName}` : 'Import an HTML file...')),
      h('label', {}, 'Or a web address', urlIn));
  };
  const row = (text, on, fn) => h('div', { class: 'pick-row' + (on ? ' on' : ''), onclick: fn }, h('span', { class: 'dot' }), text);
  urlIn.addEventListener('input', () => { if (urlIn.value.trim()) choice = { kind: 'url', url: urlIn.value.trim() }; });
  render();
  modal({ title: existing ? 'Simulation properties' : 'Insert simulation', wide: true,
    content: h('div', { class: 'form' }, list, h('label', {}, 'Title', title), h('label', {}, 'Student link', share),
      h('p', { class: 'muted' }, 'Your own simulations are published at the address in Settings, so their link and QR code are filled in automatically.')),
    buttons: [{ label: 'Cancel' }, { label: existing ? 'Save' : 'Insert', primary: true, onClick: () => {
      if (choice.kind === 'url' && !/^https?:|^\.|^\//.test(choice.url || '')) { toast('Please enter a web address starting with https://'); return false; }
      const vals = { ...choice, title: title.value.trim(), shareUrl: share.value.trim() };
      if (existing) modifyItems(existing, o => { for (const k of ['simId', 'folder', 'url', 'asset', 'fileName']) delete o[k]; Object.assign(o, vals); }, 'note');
      else { const page = curPage(), w = Math.round(Math.min(page.w * 0.62, 800)); insertObject({ id: uid('o'), type: 'sim', w, h: Math.round(w * 0.62), ...vals }); }
    } }] });
}

// ---------- backgrounds and pages ----------
const BG_TYPES = [['blank', 'Blank'], ['lined', 'Lined'], ['grid', 'Graph paper'], ['axes', 'Coordinate axes']];
function recordPage(doFn, undoFn) { doFn(); markDirty('note'); hist.push({ undo: () => { undoFn(); markDirty('note'); emit('pages-changed'); }, redo: () => { doFn(); markDirty('note'); emit('pages-changed'); } }); emit('pages-changed'); }

export function openBackgroundDialog() {
  const page = curPage(); let bg = { ...page.bg };
  const color = h('input', { type: 'color', value: bg.color || '#ffffff' });
  const opts = h('div', { class: 'bg-choices' });
  const draw = () => opts.replaceChildren(...BG_TYPES.map(([t, name]) => h('button', { class: 'bg-chip' + (bg.type === t ? ' on' : ''), onclick: () => { bg = { type: t, color: color.value }; draw(); } }, name)),
    h('button', { class: 'bg-chip' + (bg.type === 'image' ? ' on' : ''), onclick: async () => {
      const [f] = await pickFiles('image/*'); if (!f) return;
      const img = await loadImage(URL.createObjectURL(f)); bg = { type: 'image', asset: await addAsset(f, (f.name.split('.').pop() || 'png').toLowerCase().replace('jpeg', 'jpg')) };
      if (await ask(`Resize this page to match the picture's shape (${img.naturalWidth}×${img.naturalHeight})?`)) bg.fit = { w: 1280, h: Math.round(1280 * img.naturalHeight / img.naturalWidth) };
      draw();
    } }, bg.type === 'image' ? 'Picture ✓' : 'Picture...'));
  draw();
  modal({ title: 'Page background', content: h('div', { class: 'form' }, opts, h('label', { class: 'inline' }, 'Paper color ', color)),
    buttons: [{ label: 'Cancel' }, { label: 'Apply', primary: true, onClick: () => {
      const old = { bg: page.bg, w: page.w, h: page.h }; const nb = { ...bg, color: color.value }; const fit = nb.fit; delete nb.fit;
      const nw = fit ? { w: fit.w, h: fit.h } : { w: page.w, h: page.h };
      recordPage(() => { page.bg = nb; page.w = nw.w; page.h = nw.h; }, () => { page.bg = old.bg; page.w = old.w; page.h = old.h; });
    } }] });
}

export function addBlankPage(bgType = 'blank', afterIndex = S.pageIndex) {
  const ref = curPage(); const p = newPage(ref.w, ref.h, { type: bgType });
  recordPage(() => S.note.pages.splice(afterIndex + 1, 0, p), () => { const i = S.note.pages.indexOf(p); if (i >= 0) S.note.pages.splice(i, 1); });
  goToPage(afterIndex + 1);
}
export function duplicatePage() {
  const src = curPage(), p = deepClone(src); p.id = uid('p'); p.objects.forEach(o => { o.id = uid('o'); });
  const at = S.pageIndex + 1;
  recordPage(() => S.note.pages.splice(at, 0, p), () => { const i = S.note.pages.indexOf(p); if (i >= 0) S.note.pages.splice(i, 1); });
  goToPage(at);
}
export async function deletePage() {
  if (S.note.pages.length < 2) { toast('A set of notes needs at least one page.'); return; }
  if (!(await ask(`Delete page ${S.pageIndex + 1} from the shared notes? Every class loses that page. (You can undo.)`, { ok: 'Delete page', danger: true }))) return;
  const p = curPage(), at = S.pageIndex;
  recordPage(() => { S.note.pages.splice(at, 1); }, () => { S.note.pages.splice(at, 0, p); });
  goToPage(Math.min(at, S.note.pages.length - 1));
}
export function movePage(dir) {
  const i = S.pageIndex, j = i + dir; if (j < 0 || j >= S.note.pages.length) return;
  const swap = (a, b) => { const t = S.note.pages; [t[a], t[b]] = [t[b], t[a]]; };
  recordPage(() => swap(i, j), () => swap(i, j)); goToPage(j);
}

export async function importPagesIntoNote(files) {
  const dismiss = toast('Importing pages...', 120000);
  let res; try { res = await pagesFromFiles(files, (n, t) => { document.title = `Importing ${n}/${t}...`; }); } catch (e) { dismiss(); document.title = 'Interactive Notes'; toast('Import failed: ' + e.message, 8000); return; }
  const { pages, searchText } = res; dismiss();
  document.title = 'Interactive Notes';
  if (!pages.length) { toast('Nothing to import (use PDF or image files).'); return; }
  const at = S.pageIndex + 1;
  recordPage(() => S.note.pages.splice(at, 0, ...pages), () => { for (const p of pages) { const i = S.note.pages.indexOf(p); if (i >= 0) S.note.pages.splice(i, 1); } });
  S.note.searchText = ((S.note.searchText || '') + ' ' + searchText).trim().slice(0, 40000);
  goToPage(at); toast(`Added ${pages.length} page${pages.length > 1 ? 's' : ''}.`);
}

export function openNewPageDialog() {
  const mk = t => () => { addBlankPage(t); dlg.close(); };
  const dlg = modal({ title: 'Add a page after this one', content: h('div', { class: 'form' },
    h('div', { class: 'bg-choices' }, BG_TYPES.map(([t, n]) => h('button', { class: 'bg-chip', onclick: mk(t) }, n))),
    h('p', { class: 'muted' }, 'Or bring in existing material:'),
    h('button', { class: 'btn', onclick: async () => { const fs = await pickFiles('.pdf,application/pdf,image/*', true); if (fs.length) { dlg.close(); await importPagesIntoNote(fs); } } }, 'Import PDF or pictures as pages...')),
    buttons: [{ label: 'Close' }] });
}

// ---------- edit an object (double-click, or the Edit button) ----------
export function editObject(sel) {
  const o = sel.it;
  if (o.type === 'text') beginTextEdit(o);
  else if (o.type === 'math') openMathDialog(o);
  else if (o.type === 'reveal') openRevealDialog(o);
  else if (o.type === 'sim') openSimDialog(o);
}
on('edit-object', editObject);
