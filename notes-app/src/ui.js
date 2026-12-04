// The editor screen: top bar, tool rail, property bar, page thumbnails, text-format bar, shortcuts.
import { S, curPage, inkPage, goToPage, flush, markDirty, activeClasses, switchClass, saveSettings, className, inkPath, listSnapshots, saveLibrary, openNote, closeNote } from './state.js';
import { storage } from './storage.js';
import { stage } from './stage.js';
import { initInput, setSpace } from './input.js';
import { hist, modifyItems } from './history.js';
import { tools, setTool, setMode, selection, setSelection, clearSelection, deleteSelection, copySelection, pasteClipboard, duplicateSelection, nudgeSelection,
  reorderSelection, selectAllHere, initInteract, finishTextEdit, isEditingText } from './tools.js';
import { renderPageBackground, syncLayer } from './render.js';
import { drawStrokes } from './ink.js';
import { pickImage, openMathDialog, openSimDialog, openRevealDialog, openBackgroundDialog, openNewPageDialog, duplicatePage, deletePage, movePage, addImageBlob, importPagesIntoNote, editObject } from './insert.js';
import { openExportDialog, exportSimHtml, exportProjectZip, importProjectZip } from './export.js';
import { h, $, on, emit, modal, ask, toast, promptText, debounce, pickFiles, uid, download } from './util.js';

const PEN_COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#9333ea', '#ffffff'];
const HL_COLORS = ['#fde047', '#86efac', '#93c5fd', '#f9a8d4', '#fdba74'];
const TOOLS = [
  ['select', '⬚', 'Select / lasso', 'V'], ['pen', '✏️', 'Pen', 'P'], ['hl', '🖍️', 'Highlighter', 'H'], ['eraser', '🧽', 'Eraser', 'E'],
  ['text', 'T', 'Text', 'T'], ['shape', '△', 'Shapes & arrows', 'S'], ['laser', '🔴', 'Laser pointer', 'L'], ['hand', '✋', 'Move page (or hold Space)', 'G'], ['interact', '👆', 'Interact: use sims, tap reveal boxes', 'I'],
];
const INK_TOOLS = ['pen', 'hl', 'eraser'];
let refs = {};

// ============ build the editor shell ============
export function buildEditor(root) {
  const R = refs;
  root.append(
    R.topbar = h('div', { id: 'topbar' }),
    h('div', { id: 'main' },
      R.thumbs = h('div', { id: 'thumbs' }, R.thumbTools = h('div', { class: 'thumb-tools' }), R.thumbList = h('div', { class: 'thumb-list' })),
      R.rail = h('div', { id: 'rail' }),
      h('div', { id: 'center' }, R.prop = h('div', { id: 'propbar' }), R.fmt = h('div', { class: 'format-bar hidden' }), R.stageWrap = h('div', { id: 'stage-wrap' }))));
  stage.init(R.stageWrap);
  initInput(); initInteract();
  buildTopbar(); buildRail(); buildThumbTools();
  R.stageWrap.append(h('button', { id: 'exit-present', class: 'btn', onclick: () => setPresent(false) }, 'Exit presentation (Esc)'));
  wireEvents();
  document.addEventListener('keydown', onKey); document.addEventListener('keyup', e => { if (e.code === 'Space') setSpace(false); });
  document.addEventListener('paste', onPaste);
  R.stageWrap.addEventListener('dragover', e => e.preventDefault());
  R.stageWrap.addEventListener('drop', onDrop);
}

const btn = (label, title, fn, cls = '') => h('button', { class: 'tbtn ' + cls, title, onclick: fn }, label);

function buildTopbar() {
  const R = refs;
  R.title = h('button', { class: 'title-btn', title: 'Rename', onclick: async () => {
    const t = await promptText('Rename notes', S.note.title); if (!t) return;
    S.note.title = t; markDirty('note'); R.title.textContent = t;
  } });
  R.status = h('span', { class: 'save-status' }, '');
  R.classSel = h('select', { title: 'Which class are you writing for?', onchange: async () => { finishTextEdit(); await switchClass(R.classSel.value); } });
  R.modeAnn = h('button', { class: 'seg', title: 'Write on the notes for the selected class', onclick: () => setMode('annotate') }, '✍ Annotate');
  R.modeEdit = h('button', { class: 'seg', title: 'Change the shared notes (affects every class)', onclick: () => setMode('edit') }, '✎ Edit notes');
  R.pageNum = h('input', { class: 'page-input', type: 'number', min: 1, onchange: () => goToPage(+R.pageNum.value - 1) });
  R.pageTotal = h('span', {}, '/ 1');
  R.zoomLbl = h('button', { class: 'tbtn zoom-lbl', title: 'Click to fit the page', onclick: () => stage.fit() }, '100%');
  R.undo = btn('↶', 'Undo (Ctrl+Z)', () => hist.undo()); R.redo = btn('↷', 'Redo (Ctrl+Y)', () => hist.redo());
  R.topbar.append(
    btn('⌂ Library', 'Back to your notes library', async () => { finishTextEdit(); await closeNote(); emit('go-home'); }, 'home'),
    R.title, R.status, h('span', { class: 'spacer' }),
    R.classSel, btn('⚙', 'Manage classes', openClassManager, 'icon'),
    h('div', { class: 'segmented' }, R.modeAnn, R.modeEdit), h('span', { class: 'spacer' }),
    btn('‹', 'Previous page (←)', () => goToPage(S.pageIndex - 1)), R.pageNum, R.pageTotal, btn('›', 'Next page (→)', () => goToPage(S.pageIndex + 1)),
    btn('−', 'Zoom out (-)', () => stage.zoomCenter(1 / 1.25)), R.zoomLbl, btn('+', 'Zoom in (+)', () => stage.zoomCenter(1.25)), btn('Fit', 'Fit whole page (0)', () => stage.fit()),
    R.undo, R.redo,
    btn('⛶', 'Present full screen (F)', () => setPresent(!S.present)),
    btn('⤓ Export', 'Export to PDF / PNG', () => openExportDialog(), 'primary-ish'),
    btn('⋯', 'More', openMenu, 'icon'));
}

function buildRail() {
  const R = refs; R.toolBtns = {};
  for (const [id, icon, label, key] of TOOLS) {
    R.toolBtns[id] = h('button', { class: 'rbtn', title: `${label} (${key})`, onclick: () => setTool(id) }, h('span', { class: 'ico' }, icon), h('span', { class: 'lbl' }, label.split(' ')[0].replace(/[\/:]/g, '')));
    R.rail.append(R.toolBtns[id]);
  }
  R.rail.append(h('div', { class: 'rsep' }));
  const ins = (id, icon, label, fn, editOnly) => (R[id] = R.rail.appendChild(h('button', { class: 'rbtn', 'data-edit-only': editOnly ? '1' : null, title: label, onclick: () => { if (editOnly && S.mode !== 'edit') { toast('Switch to "Edit notes" to add this (it becomes part of the shared notes).'); return; } fn(); } }, h('span', { class: 'ico' }, icon), h('span', { class: 'lbl' }, label.split(' ')[0]))));
  ins('insImage', '🖼️', 'Image', pickImage); ins('insMath', '∑', 'Equation', () => openMathDialog());
  ins('insSim', '🧪', 'Simulation', () => openSimDialog(), true); ins('insReveal', '❓', 'Reveal box', () => openRevealDialog(), true);
  ins('insBg', '▦', 'Background', openBackgroundDialog, true);
}

function buildThumbTools() {
  const R = refs;
  const e = (t, title, fn) => h('button', { class: 'tbtn small', title, onclick: () => { if (S.mode !== 'edit') { toast('Switch to "Edit notes" to change pages.'); return; } fn(); } }, t);
  R.thumbTools.append(e('＋', 'Add page after this one', openNewPageDialog), e('⧉', 'Duplicate page', duplicatePage), e('▲', 'Move page up', () => movePage(-1)), e('▼', 'Move page down', () => movePage(1)), e('🗑', 'Delete page', deletePage));
}

// ============ state -> UI ============
function wireEvents() {
  const R = refs;
  const refreshThumbSoon = debounce(() => refreshThumb(S.pageIndex), 700);
  on('note-opened', () => {
    hist.clear(); R.title.textContent = S.note.title; fillClasses();
    setMode('annotate'); setTool('pen'); stage.setPage(); renderThumbs(); updatePageUI(); renderProp(); updateUndo();
  });
  on('class-changed', () => { hist.clear(); stage.setPage(true); renderThumbs(); fillClasses(); });   // rebuild: reveal boxes and sims hold per-class state
  on('page-changed', () => { finishTextEdit(); stage.setPage(); updatePageUI(); markCurThumb(); });
  on('pages-changed', () => {
    S.pageIndex = Math.max(0, Math.min(S.note.pages.length - 1, S.pageIndex));
    stage.setPage(true); renderThumbs(); updatePageUI();
  });
  on('content', () => { refreshThumbSoon(); });
  on('ink', () => refreshThumbSoon());
  on('tool', () => { updateToolButtons(); renderProp(); });
  on('mode', () => { updateModeUI(); renderProp(); });
  on('selection', renderProp);
  on('history', updateUndo);
  on('camera', () => { R.zoomLbl.textContent = Math.round(stage.cam.s * 100) + '%'; });
  on('save-status', s => { R.status.textContent = { dirty: '●  unsaved', saving: 'Saving…', saved: '✓ Saved' + (storage.isFolder ? ` to ${storage.folderName}` : ' in browser'), error: '⚠ Save failed' }[s] || ''; R.status.dataset.s = s; });
  on('text-edit', ({ obj, el }) => showFormatBar(obj, el));
  on('text-edit-end', () => refs.fmt.classList.add('hidden'));
  on('settings', applyTheme);
  applyTheme();
}
export function applyTheme() { document.body.dataset.theme = S.settings.theme; }

function fillClasses() {
  refs.classSel.replaceChildren(...activeClasses().map(c => h('option', { value: c.id }, c.name)));
  refs.classSel.value = S.classId;
}
function updatePageUI() {
  refs.pageNum.value = S.pageIndex + 1; refs.pageTotal.textContent = '/ ' + S.note.pages.length;
  refs.zoomLbl.textContent = Math.round(stage.cam.s * 100) + '%';
}
function updateUndo() { refs.undo.disabled = !hist.canUndo(); refs.redo.disabled = !hist.canRedo(); }
function updateToolButtons() {
  for (const [id, b] of Object.entries(refs.toolBtns)) {
    b.classList.toggle('active', S.tool === id);
    b.classList.toggle('disabled', S.mode === 'edit' && INK_TOOLS.includes(id));
  }
}
function updateModeUI() {
  refs.modeAnn.classList.toggle('on', S.mode === 'annotate'); refs.modeEdit.classList.toggle('on', S.mode === 'edit');
  document.body.dataset.mode = S.mode; updateToolButtons();
  for (const b of refs.rail.querySelectorAll('[data-edit-only]')) b.classList.toggle('disabled', S.mode !== 'edit');
  for (const b of refs.thumbTools.children) b.classList.toggle('disabled', S.mode !== 'edit');
}
function setPresent(on_) {
  S.present = on_; document.body.classList.toggle('present', on_);
  if (on_) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.();
  setTimeout(() => { stage.resize(); stage.fit(); }, 120);
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && S.present) { S.present = false; document.body.classList.remove('present'); setTimeout(() => { stage.resize(); stage.fit(); }, 120); } });

// ============ thumbnails ============
function thumbEl(p, i) {
  const W = 150, k = W / p.w;
  const world = h('div', { class: 'page-world', style: { width: p.w + 'px', height: p.h + 'px', transform: `scale(${k})`, transformOrigin: '0 0' } });
  const bg = h('div', { class: 'page-bg' }), content = h('div', { class: 'layer content' }), annot = h('div', { class: 'layer annot' });
  world.append(bg, content, annot);
  const ip = S.ink?.pages[p.id];
  const env = { live: false, thumb: true, pending: [], reveals: ip?.reveals };
  renderPageBackground(bg, p, env); syncLayer(content, p.objects, env); if (ip) syncLayer(annot, ip.items, env);
  const cv = h('canvas', { width: Math.round(W * 2), height: Math.round(p.h * k * 2), style: { width: W + 'px', height: p.h * k + 'px' } });
  if (ip?.strokes.length) { const c = cv.getContext('2d'); c.scale(2 * k, 2 * k); c.globalAlpha = 1; drawStrokes(c, ip.strokes.filter(s => s.tool === 'hl').map(s => ({ ...s, color: s.color + '99' })), 'hl'); drawStrokes(c, ip.strokes, 'pen'); }
  const el = h('div', { class: 'thumb', 'data-id': p.id, onclick: () => goToPage(S.note.pages.findIndex(x => x.id === p.id)) },
    h('div', { class: 'thumb-page', style: { width: W + 'px', height: p.h * k + 'px' } }, world, cv), h('div', { class: 'thumb-n' }, String(i + 1)));
  el.classList.toggle('cur', i === S.pageIndex);
  return el;
}
export function renderThumbs() { refs.thumbList.replaceChildren(...S.note.pages.map(thumbEl)); markCurThumb(); }
function refreshThumb(i) {
  const p = S.note?.pages[i]; if (!p) return;
  const old = refs.thumbList.querySelector(`[data-id="${p.id}"]`); if (!old) return;
  old.replaceWith(thumbEl(p, i));
}
function markCurThumb() {
  [...refs.thumbList.children].forEach((t, i) => t.classList.toggle('cur', i === S.pageIndex));
  refs.thumbList.children[S.pageIndex]?.scrollIntoView({ block: 'nearest' });
}

// ============ property bar ============
const swatches = (colors, cur, pick) => h('div', { class: 'swatches' }, colors.map(c => h('button', { class: 'swatch' + (c.toLowerCase() === (cur || '').toLowerCase() ? ' on' : ''), style: { background: c }, title: c, onclick: () => pick(c) })),
  h('input', { type: 'color', class: 'colorpick', value: /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#000000', title: 'Custom color', oninput: e => pick(e.target.value) }));
const stepper = (label, value, min, max, step, set) => h('label', { class: 'stepper' }, label, h('button', { onclick: () => set(Math.max(min, value - step)) }, '−'), h('b', {}, String(Math.round(value * 10) / 10)), h('button', { onclick: () => set(Math.min(max, value + step)) }, '+'));
const slider = (label, value, min, max, set) => h('label', { class: 'stepper' }, label, h('input', { type: 'range', min, max, value, oninput: e => set(+e.target.value) }), h('b', { class: 'val' }, String(value)));

export function renderProp() {
  const P = refs.prop; if (!P || !S.note) return;
  P.replaceChildren();
  const rerender = () => { renderProp(); stage.requestDraw(); };
  const t = S.tool, o = S.toolOpts;
  if (t === 'pen' || t === 'hl') {
    const k = t, cols = k === 'hl' ? HL_COLORS : PEN_COLORS;
    P.append(swatches(cols, o[k].color, c => { o[k].color = c; rerender(); }), slider('Size', o[k].size, 1, k === 'hl' ? 60 : 24, v => { o[k].size = v; P.querySelector('.val').textContent = v; }), presetsEl());
  } else if (t === 'eraser') P.append(slider('Eraser size', o.eraser.size, 6, 50, v => { o.eraser.size = v; P.querySelector('.val').textContent = v; }), h('span', { class: 'muted' }, 'Removes whole strokes you touch.'));
  else if (t === 'text') P.append(swatches(PEN_COLORS, o.text.color, c => { o.text.color = c; rerender(); }), stepper('Size', o.text.fs, 10, 120, 2, v => { o.text.fs = v; rerender(); }), h('span', { class: 'muted' }, 'Click the page to type. Double-click text to edit.'));
  else if (t === 'shape') {
    const kinds = [['line', '／'], ['arrow', '→'], ['rect', '▭'], ['ellipse', '◯']];
    P.append(h('div', { class: 'seg-group' }, kinds.map(([id, ic]) => h('button', { class: 'seg' + (o.shape.kind === id ? ' on' : ''), title: id, onclick: () => { o.shape.kind = id; rerender(); } }, ic))),
      swatches(PEN_COLORS, o.shape.color, c => { o.shape.color = c; rerender(); }), stepper('Width', o.shape.sw, 1, 16, 1, v => { o.shape.sw = v; rerender(); }),
      h('label', { class: 'stepper' }, h('input', { type: 'checkbox', checked: !!o.shape.fill || null, onchange: e => { o.shape.fill = e.target.checked ? o.shape.color + '33' : ''; } }), 'Tinted fill'), h('span', { class: 'muted' }, 'Hold Shift for straight lines / squares.'));
  } else if (t === 'laser') P.append(swatches(['#ef4444', '#22c55e', '#3b82f6', '#f59e0b'], o.laser.color, c => { o.laser.color = c; rerender(); }), h('span', { class: 'muted' }, 'Drag to point. Nothing is saved.'));
  else if (t === 'interact') P.append(h('span', { class: 'muted' }, 'Use simulations and tap reveal boxes / blanks. Switch back to a pen to write again.'));
  else if (t === 'hand') P.append(h('span', { class: 'muted' }, 'Drag to move the page. Pinch or Ctrl+scroll to zoom.'));
  else if (t === 'select') selectionProps(P, rerender);
  if (S.mode === 'edit') P.prepend(h('span', { class: 'edit-chip' }, 'Editing shared notes (all classes)'));
}

function selectionProps(P, rerender) {
  const items = selection.items;
  if (!items.length) { P.append(h('span', { class: 'muted' }, S.mode === 'edit' ? 'Click an object to select it. Drag to move, drag a corner to resize, double-click to edit. Drop images onto the page.' : 'Click your writing, or circle it with the lasso, to move / resize / recolor / delete it.')); return; }
  const dirty = items[0].dirty, its = items.map(s => s.it);
  const first = its[0];
  P.append(h('b', { class: 'sel-count' }, items.length === 1 ? ({ text: 'Text', math: 'Equation', image: 'Image', shape: 'Shape', sim: 'Simulation', reveal: 'Reveal box' }[first.type] || 'Stroke') : `${items.length} selected`));
  if (its.some(i => i.color !== undefined)) P.append(swatches(PEN_COLORS.concat(HL_COLORS.slice(0, 2)), first.color, c => modifyItems(its.filter(i => i.color !== undefined), i => { i.color = c; }, dirty)));
  const sized = its.filter(i => i.size !== undefined || i.fs !== undefined || i.sw !== undefined);
  if (sized.length) {
    const prop = sized[0].fs !== undefined ? 'fs' : sized[0].sw !== undefined ? 'sw' : 'size';
    P.append(stepper(prop === 'fs' ? 'Text size' : 'Width', sized[0][prop], 1, 200, prop === 'fs' ? 2 : 1, v => { modifyItems(sized, i => { const pr = i.fs !== undefined ? 'fs' : i.sw !== undefined ? 'sw' : 'size'; i[pr] = v; }, dirty); }));
  }
  if (items.length === 1 && items[0].k === 'obj' && ['text', 'math', 'reveal', 'sim'].includes(first.type)) P.append(btn(first.type === 'sim' ? 'Properties…' : 'Edit…', 'Edit', () => editObject(items[0]), 'small'));
  if (first.type === 'sim' && items.length === 1) P.append(btn('Save sim file', 'Download this simulation as a standalone HTML file', () => exportSimHtml(first), 'small'));
  P.append(btn('Duplicate', 'Ctrl+D', duplicateSelection, 'small'), btn('To front', 'Bring to front', () => reorderSelection(true), 'small'), btn('To back', 'Send to back', () => reorderSelection(false), 'small'), btn('🗑 Delete', 'Delete key', deleteSelection, 'small danger'));
}

function presetsEl() {
  const wrap = h('div', { class: 'presets' }, h('span', { class: 'muted' }, 'Presets'));
  S.settings.presets.forEach((p, i) => wrap.append(h('button', { class: 'preset', title: `${p.name}: click to use, right-click to remove`,
    style: { '--c': p.color }, oncontextmenu: e => { e.preventDefault(); S.settings.presets.splice(i, 1); saveSettings(); renderProp(); },
    onclick: () => { S.toolOpts[p.tool].color = p.color; S.toolOpts[p.tool].size = p.size; setTool(p.tool); renderProp(); } }, h('i', { style: { background: p.color, height: Math.min(14, 3 + p.size / (p.tool === 'hl' ? 3 : 1)) + 'px' } }))));
  wrap.append(h('button', { class: 'preset add', title: 'Save current pen settings as a preset', onclick: async () => {
    const name = await promptText('Name this preset', S.tool === 'hl' ? 'Highlighter' : 'Pen'); if (!name) return;
    S.settings.presets.push({ tool: S.tool, color: S.toolOpts[S.tool].color, size: S.toolOpts[S.tool].size, name }); saveSettings(); renderProp();
  } }, '+'));
  return wrap;
}

// ============ text format bar ============
const SYMBOLS = ['→', '⇌', '⇄', 'Δ', '°', '±', '×', '÷', '·', '≈', '≠', '≤', '≥', '⁺', '⁻', 'π', 'λ', 'α', 'β', 'γ', 'μ', 'σ', 'ν', '∞', '√'];
function showFormatBar(obj, el) {
  const F = refs.fmt; F.classList.remove('hidden'); F.replaceChildren();
  const cmd = (label, title, c, arg) => h('button', { class: 'fbtn', title, onpointerdown: e => e.preventDefault(), onclick: () => { el.focus(); document.execCommand(c, false, arg); } }, label);
  const sym = h('select', { class: 'fsel', title: 'Insert a symbol', onpointerdown: () => {}, onchange: e => { el.focus(); if (e.target.value) document.execCommand('insertText', false, e.target.value); e.target.value = ''; } },
    h('option', { value: '' }, 'Symbols'), SYMBOLS.map(s => h('option', { value: s }, s)));
  const size = d => () => { obj.fs = Math.max(10, Math.min(150, (obj.fs || 28) + d)); el.style.fontSize = obj.fs + 'px'; };
  F.append(cmd(h('b', {}, 'B'), 'Bold (Ctrl+B)', 'bold'), cmd(h('i', {}, 'I'), 'Italic (Ctrl+I)', 'italic'), cmd(h('u', {}, 'U'), 'Underline (Ctrl+U)', 'underline'),
    cmd(h('s', {}, 'S'), 'Strikethrough', 'strikeThrough'), cmd('x₂', 'Subscript: for formulas like H₂O', 'subscript'), cmd('x²', 'Superscript: for charges and exponents', 'superscript'),
    cmd('• List', 'Bulleted list', 'insertUnorderedList'), cmd('1. List', 'Numbered list', 'insertOrderedList'),
    h('span', { class: 'fsep' }),
    ...['#111827', '#dc2626', '#2563eb', '#16a34a', '#9333ea'].map(c => h('button', { class: 'swatch', style: { background: c }, title: 'Text color', onpointerdown: e => e.preventDefault(), onclick: () => { el.focus(); document.execCommand('foreColor', false, c); } })),
    h('span', { class: 'fsep' }), h('button', { class: 'fbtn', onpointerdown: e => e.preventDefault(), onclick: size(-2), title: 'Smaller text (whole box)' }, 'A−'), h('button', { class: 'fbtn', onpointerdown: e => e.preventDefault(), onclick: size(2), title: 'Larger text (whole box)' }, 'A+'),
    sym, h('span', { class: 'muted' }, 'Esc or click outside to finish'));
}

// ============ menu & dialogs ============
function openMenu(e) {
  document.querySelector('.menu')?.remove();
  const items = [
    ['Export this page as PNG…', () => openExportDialog(true)],
    ['Copy writing from another class…', openCopyWriting],
    ['Clear this class\'s writing on these notes…', clearWriting],
    ['Version history / restore…', openHistory],
    ['Add or change pages (Edit mode)', () => { setMode('edit'); openNewPageDialog(); }],
    ['Keyboard shortcuts', openHelp],
    ['Settings…', () => openSettings()],
  ];
  const m = h('div', { class: 'menu' }, items.map(([t, fn]) => h('button', { onclick: () => { m.remove(); fn(); } }, t)));
  const r = e.currentTarget.getBoundingClientRect(); m.style.top = r.bottom + 4 + 'px'; m.style.right = innerWidth - r.right + 'px';
  document.body.append(m);
  setTimeout(() => document.addEventListener('pointerdown', function f(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('pointerdown', f); } }), 0);
}

export function openClassManager() {
  const list = h('div', { class: 'form' });
  const draw = () => {
    list.replaceChildren(...S.lib.classes.map(c => h('div', { class: 'row' },
      h('input', { type: 'text', value: c.name, class: 'grow', onchange: async e => { c.name = e.target.value.trim() || c.name; await saveLibrary(); fillClasses(); emit('library'); } }),
      h('label', { class: 'inline' }, h('input', { type: 'checkbox', checked: c.archived || null, onchange: async e => { c.archived = e.target.checked; await saveLibrary(); emit('library'); } }), 'Archived'))),
      h('button', { class: 'btn', onclick: async () => { S.lib.classes.push({ id: uid('c'), name: 'New class' }); await saveLibrary(); draw(); emit('library'); } }, '+ Add a class'),
      h('p', { class: 'muted' }, 'Each class keeps its own writing on every set of notes. Archived classes are hidden but nothing is deleted.'));
  };
  draw();
  modal({ title: 'Classes', content: list, buttons: [{ label: 'Done', primary: true, onClick: () => { if (S.note) fillClasses(); } }] });
}

async function openCopyWriting() {
  const others = S.lib.classes.filter(c => c.id !== S.classId);
  if (!others.length) { toast('Add another class first.'); return; }
  const sel = h('select', {}, others.map(c => h('option', { value: c.id }, c.name)));
  modal({ title: `Copy writing into ${className(S.classId)}`, content: h('div', { class: 'form' }, h('label', {}, 'Copy from', sel), h('p', { class: 'muted' }, `This REPLACES your writing for ${className(S.classId)} on these notes with a copy of the other class's. (A snapshot of the current version is kept in version history.)`)),
    buttons: [{ label: 'Cancel' }, { label: 'Copy', primary: true, onClick: async () => {
      await flush();
      const src = await storage.readBlob(inkPath(S.note.id, sel.value));
      if (!src) { toast('That class has no writing on these notes yet.'); return false; }
      await snapshotCurrent('ink', S.classId);
      await storage.writeBlob(inkPath(), src); await switchClass(S.classId); toast('Copied.');
    } }] });
}
async function clearWriting() {
  if (!(await ask(`Erase ALL of your writing for ${className(S.classId)} on "${S.note.title}"? The shared notes are not touched.`, { ok: 'Erase writing', danger: true }))) return;
  await flush(); await snapshotCurrent('ink', S.classId);
  S.ink.pages = {}; markDirty('ink'); hist.clear(); stage.sync(true); stage.requestDraw(); renderThumbs();
}
async function snapshotCurrent(kind, tag) {
  const path = kind === 'note' ? `notes/${S.note.id}.json` : inkPath(S.note.id, tag);
  const txt = await storage.readText(path); if (!txt) return;
  await storage.writeText(`history/${S.note.id}/${new Date().toISOString().replace(/[:.]/g, '-')}__${kind}__${tag}.json`, txt);
}

async function openHistory() {
  await flush();
  const snaps = await listSnapshots();
  const body = h('div', { class: 'form' }, snaps.length ? '' : h('p', {}, 'No snapshots yet. The app saves one every 30 minutes you are working, and before risky actions.'));
  const dlg = modal({ title: 'Version history', wide: true, content: body, buttons: [{ label: 'Close' }] });
  for (const s of snaps) body.append(h('div', { class: 'row' }, h('span', { class: 'grow' }, `${s.when.toLocaleString()} · ${s.kind === 'note' ? 'Shared notes' : 'Writing for ' + className(s.tag)}`),
    h('button', { class: 'btn', onclick: async () => {
      if (!(await ask('Restore this version? Your current version is kept in history first.', { ok: 'Restore' }))) return;
      await flush(); await snapshotCurrent(s.kind, s.tag);
      const txt = await storage.readText(s.path);
      await storage.writeText(s.kind === 'note' ? `notes/${S.note.id}.json` : inkPath(S.note.id, s.tag), txt);
      dlg.close(); const id = S.note.id, cid = s.kind === 'ink' ? s.tag : S.classId; S.note = null; await openNote(id, cid); toast('Restored.');
    } }, 'Restore')));
}

function openHelp() {
  const rows = [['V', 'Select / lasso'], ['P / H / E', 'Pen / highlighter / eraser'], ['T / S / L', 'Text / shapes / laser'], ['I', 'Interact (use sims, tap reveals)'], ['Space + drag', 'Move the page'], ['Ctrl + scroll, pinch, + / −', 'Zoom'], ['0', 'Fit page'], ['← / →', 'Previous / next page'],
    ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Delete', 'Delete selection'], ['Ctrl+C / V / D', 'Copy / paste / duplicate'], ['Ctrl+V with an image', 'Paste a picture onto the page'], ['F / Esc', 'Present / exit'], ['Ctrl+S', 'Save now (it also saves automatically)']];
  modal({ title: 'Keyboard shortcuts', content: h('table', { class: 'help' }, rows.map(([k, v]) => h('tr', {}, h('td', {}, h('kbd', {}, k)), h('td', {}, v)))) });
}

export function openSettings() {
  const theme = h('select', {}, [['light', 'Light'], ['dark', 'Dark (toolbars only; the page stays white)']].map(([v, t]) => h('option', { value: v }, t))); theme.value = S.settings.theme;
  const touch = h('select', {}, [['auto', 'Automatic (fingers pan/zoom once a pen is used)'], ['pan', 'Fingers always pan and zoom'], ['draw', 'Fingers draw (two fingers still zoom)']].map(([v, t]) => h('option', { value: v }, t))); touch.value = S.settings.touchMode;
  const hold = h('input', { type: 'checkbox' }); hold.checked = S.settings.holdStraight;
  const base = h('input', { type: 'text', class: 'wide-input', value: S.settings.baseUrl });
  const storageInfo = h('p', {}, storage.isFolder ? `Saving to the folder "${storage.folderName}" on this computer.` : 'Saving inside this browser. Choose a folder so your notes are real files you can back up.');
  const body = h('div', { class: 'form' },
    h('label', {}, 'Appearance', theme), h('label', {}, 'Touch screen', touch),
    h('label', { class: 'inline' }, hold, ' Hold the pen still at the end of a line to straighten it'),
    h('label', {}, 'Where your simulations are published (for student links)', base),
    h('h4', {}, 'Storage'), storageInfo,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: pickFolderFlow }, 'Choose save folder…'),
      storage.isFolder ? h('button', { class: 'btn', onclick: async () => { await storage.useBrowser(); toast('Now saving in the browser.'); emit('library'); } }, 'Use browser storage') : ''),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => exportProjectZip() }, 'Back up everything (.zip)'),
      h('button', { class: 'btn', onclick: async () => { const [f] = await pickFiles('.zip'); if (!f) return; try { toast(`Restored ${await importProjectZip(f)} files.`); } catch (e) { toast(e.message, 6000); } } }, 'Restore from backup…')));
  modal({ title: 'Settings', wide: true, content: body, buttons: [{ label: 'Done', primary: true, onClick: () => { Object.assign(S.settings, { theme: theme.value, touchMode: touch.value, holdStraight: hold.checked, baseUrl: base.value.trim() || S.settings.baseUrl }); saveSettings(); } }] });
}
export async function pickFolderFlow() {
  try {
    const r = await storage.pickFolder();
    toast(r.hadData ? `Now using "${r.name}". Existing notes found there were loaded.` : `Saving to "${r.name}". ${r.copied ? `Moved ${r.copied} files into it.` : ''}`, 5000);
    emit('library-reload');
  } catch (e) {
    if (e.name === 'AbortError') return;   // you pressed Cancel
    toast(e.name === 'SecurityError' ? 'Chrome would not allow that folder (it will not let apps use Desktop, Documents, Downloads or system folders directly). Make a new folder inside Documents, for example "Interactive Notes Data", and pick that.' : (e.message || String(e)), 12000);
  }
}

// ============ keyboard / paste / drop ============
function inField(e) { const t = e.target; return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName); }
function onKey(e) {
  if (!S.note || document.querySelector('.modal-back')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); flush(); toast('Saved.'); return; }
  if (inField(e) || isEditingText()) return;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? hist.redo() : hist.undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); hist.redo(); return; }
  if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); setTool('select'); selectAllHere(); return; }
  if (mod && e.key.toLowerCase() === 'c') { copySelection(); return; }
  if (mod && e.key.toLowerCase() === 'x') { if (copySelection()) deleteSelection(); return; }
  if (mod && e.key.toLowerCase() === 'v') return;   // handled by the paste event
  if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelection(); return; }
  if (e.code === 'Space') { e.preventDefault(); setSpace(true); return; }
  const k = e.key;
  if ((k === 'Delete' || k === 'Backspace') && selection.items.length) { e.preventDefault(); deleteSelection(); return; }
  if (k.startsWith('Arrow') && selection.items.length) { e.preventDefault(); const d = e.shiftKey ? 10 : 1; nudgeSelection(k === 'ArrowLeft' ? -d : k === 'ArrowRight' ? d : 0, k === 'ArrowUp' ? -d : k === 'ArrowDown' ? d : 0); return; }
  if (k === 'ArrowRight' || k === 'PageDown') { goToPage(S.pageIndex + 1); return; }
  if (k === 'ArrowLeft' || k === 'PageUp') { goToPage(S.pageIndex - 1); return; }
  if (k === 'Escape') { if (S.present) setPresent(false); else clearSelection(); return; }
  if (mod) return;
  const map = { v: 'select', p: 'pen', h: 'hl', e: 'eraser', t: 'text', s: 'shape', l: 'laser', g: 'hand', i: 'interact' };
  if (map[k.toLowerCase()]) { setTool(map[k.toLowerCase()]); return; }
  if (k === '+' || k === '=') stage.zoomCenter(1.25); else if (k === '-') stage.zoomCenter(1 / 1.25); else if (k === '0') stage.fit(); else if (k.toLowerCase() === 'f') setPresent(!S.present);
}
async function onPaste(e) {
  if (!S.note || inField(e) || isEditingText()) return;
  const file = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
  if (file) { e.preventDefault(); await addImageBlob(file, file.name || 'pasted.png'); return; }
  pasteClipboard();
}
async function onDrop(e) {
  e.preventDefault();
  for (const f of e.dataTransfer.files) {
    if (f.type.startsWith('image/')) await addImageBlob(f, f.name);
    else if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) { if (S.mode !== 'edit') { toast('Switch to "Edit notes" to import a PDF as pages.'); continue; } await importPagesIntoNote([f]); }
  }
}
