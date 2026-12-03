// App state + everything about loading and saving.
//
// Files in your save folder (or browser store):
//   library.json                  list of notes + list of classes
//   notes/<noteId>.json           the SHARED notes: pages, text, images, sims   (edited in "Edit notes" mode)
//   ink/<noteId>__<classId>.json  YOUR WRITING for one class on one set of notes (strokes, typed text, reveals)
//   assets/<hash>.<ext>           pictures and imported pages (shared, stored once)
//   history/<noteId>/...          automatic snapshots so you can roll back
//
// Because writing is keyed by page id (not page number), you can reorder pages or fix a typo in the shared
// notes and every class's writing stays attached to the right page.
import { storage } from './storage.js';
import { uid, serialize, deepClone, debounce, emit, sha1Hex } from './util.js';

const SETTINGS_KEY = 'interactive-notes-settings-v1';
const DEFAULT_SETTINGS = {
  theme: 'light',
  touchMode: 'auto',          // auto: fingers pan/zoom once a pen has been seen; else fingers draw
  holdStraight: false,        // hold the pen still at the end of a line to straighten it
  baseUrl: 'https://davidmoriarty-lab.github.io/School_Stuff/', // where students open your published sims
  presets: [
    { tool: 'pen', color: '#111827', size: 3, name: 'Black pen' },
    { tool: 'pen', color: '#dc2626', size: 3, name: 'Red pen' },
    { tool: 'pen', color: '#2563eb', size: 3, name: 'Blue pen' },
    { tool: 'hl', color: '#fde047', size: 20, name: 'Yellow highlighter' },
    { tool: 'hl', color: '#86efac', size: 20, name: 'Green highlighter' },
  ],
  lastClass: null,
};

export const S = {
  lib: null, note: null, ink: null, classId: null, pageIndex: 0,
  mode: 'annotate',                  // 'annotate' = write for a class,  'edit' = change the shared notes
  tool: 'pen',
  toolOpts: {
    pen: { color: '#111827', size: 3 }, hl: { color: '#fde047', size: 20 }, eraser: { size: 14 },
    text: { color: '#111827', fs: 28 }, shape: { kind: 'line', color: '#dc2626', sw: 3, fill: '' },
    laser: { color: '#ef4444' },
  },
  settings: loadSettings(),
  penSeen: false, present: false,
};

function loadSettings() {
  try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings)); emit('settings'); }

// ---------- Library ----------
export async function loadLibrary() {
  let lib = await storage.readJSON('library.json');
  if (!lib) { lib = { version: 1, classes: [{ id: uid('c'), name: 'Class 1' }], notes: [] }; S.lib = lib; await saveLibrary(); }
  lib.classes ||= []; lib.notes ||= [];
  S.lib = lib; emit('library');
  return lib;
}
export const saveLibrary = async () => storage.writeJSON('library.json', S.lib, serialize);
export const activeClasses = () => S.lib.classes.filter(c => !c.archived);
export const className = id => S.lib.classes.find(c => c.id === id)?.name || 'Class';

export function newPage(w = 1280, h = 720, bg = { type: 'blank' }) { return { id: uid('p'), w, h, bg, objects: [] }; }

export async function createNote({ title = 'Untitled notes', w = 1280, h = 720, folder = '', pages, searchText = '' } = {}) {
  const note = { version: 1, id: uid('n'), title, created: Date.now(), updated: Date.now(), pages: pages || [newPage(w, h)], searchText };
  await storage.writeJSON(`notes/${note.id}.json`, note, serialize);
  S.lib.notes.unshift(libEntry(note, { folder }));
  await saveLibrary(); emit('library');
  return note;
}
function libEntry(note, extra = {}) {
  const old = S.lib.notes.find(n => n.id === note.id) || {};
  return { id: note.id, title: note.title, folder: '', tags: [], archived: false, ...old, ...extra,
    pages: note.pages.length, updated: note.updated, search: searchText(note) };
}
function searchText(note) {
  const parts = [note.searchText || ''];
  for (const p of note.pages) for (const o of p.objects) {
    if (o.type === 'text') parts.push((o.html || '').replace(/<[^>]*>/g, ' '));
    if (o.type === 'math') parts.push(o.tex || '');
    if (o.type === 'reveal') parts.push((o.label || '') + ' ' + (o.answer || '').replace(/<[^>]*>/g, ' '));
  }
  return parts.join(' ').replace(/\s+/g, ' ').slice(0, 6000);
}

export async function duplicateNote(id) {
  const note = await storage.readJSON(`notes/${id}.json`);
  const copy = deepClone(note); copy.id = uid('n'); copy.title = note.title + ' (copy)'; copy.created = copy.updated = Date.now();
  await storage.writeJSON(`notes/${copy.id}.json`, copy, serialize);
  const src = S.lib.notes.find(n => n.id === id);
  S.lib.notes.unshift({ ...src, id: copy.id, title: copy.title, updated: copy.updated });
  await saveLibrary(); emit('library');
}
export async function deleteNote(id) {
  for (const p of await storage.list('')) if (p === `notes/${id}.json` || p.startsWith(`ink/${id}__`) || p.startsWith(`history/${id}/`)) await storage.remove(p);
  S.lib.notes = S.lib.notes.filter(n => n.id !== id);
  await saveLibrary(); emit('library');
}

// ---------- Opening a note ----------
export const curPage = () => S.note.pages[S.pageIndex];
export const inkPath = (noteId = S.note.id, classId = S.classId) => `ink/${noteId}__${classId}.json`;

/** The writing for one page (created on demand). */
export function inkPage(pageId = curPage().id) {
  return (S.ink.pages[pageId] ||= { strokes: [], items: [], reveals: {}, sims: {} });
}

export async function openNote(id, classId) {
  await flush();
  const note = await storage.readJSON(`notes/${id}.json`);
  if (!note) throw new Error('That notes file is missing from the save folder.');
  S.note = note; S.pageIndex = 0; dirty.clear();
  const classes = activeClasses();
  S.classId = classId || (classes.find(c => c.id === S.settings.lastClass) || classes[0] || S.lib.classes[0]).id;
  S.ink = await loadInk(id, S.classId);
  emit('note-opened');
}
async function loadInk(noteId, classId) {
  const ink = await storage.readJSON(inkPath(noteId, classId));
  return ink || { version: 1, noteId, classId, pages: {} };
}
export async function switchClass(classId) {
  await flush();
  S.classId = classId; S.settings.lastClass = classId; saveSettings();
  S.ink = await loadInk(S.note.id, classId);
  emit('class-changed');
}
export async function closeNote() { await flush(); S.note = S.ink = null; emit('note-closed'); }

export function goToPage(i) {
  i = Math.max(0, Math.min(S.note.pages.length - 1, i));
  S.pageIndex = i; emit('page-changed');
}

// ---------- Saving ----------
const dirty = new Set();   // which of 'note' | 'ink' | 'lib' have unsaved changes
let chain = Promise.resolve();
const scheduleFlush = debounce(() => flush(), 900);

export function markDirty(kind) {
  dirty.add(kind); emit('save-status', 'dirty'); scheduleFlush();
}
export function flush() {
  scheduleFlush.cancel();
  chain = chain.then(doFlush).catch(e => { console.error(e); emit('save-status', 'error'); });
  return chain;
}
const lastSnap = {};
async function doFlush() {
  if (!dirty.size || !S.note) { dirty.clear(); return; }
  emit('save-status', 'saving');
  const kinds = [...dirty]; dirty.clear();
  const note = S.note, ink = S.ink, noteId = note.id;
  if (kinds.includes('note')) {
    note.updated = Date.now();
    const text = serialize(note);
    await storage.writeText(`notes/${noteId}.json`, text);
    const i = S.lib.notes.findIndex(n => n.id === noteId);
    if (i >= 0) S.lib.notes[i] = libEntry(note); else S.lib.notes.unshift(libEntry(note));
    await saveLibrary();
    await maybeSnapshot(noteId, 'note', 'notes', text);
  }
  if (kinds.includes('ink')) {
    const text = serialize(ink);
    await storage.writeText(inkPath(noteId, ink.classId), text);
    await maybeSnapshot(noteId, 'ink', ink.classId, text);
  }
  emit('save-status', 'saved');
}
/** At most one snapshot per half hour per file, keeping the newest 40 per note. */
async function maybeSnapshot(noteId, kind, tag, text) {
  const key = `${noteId}/${kind}/${tag}`; const now = Date.now();
  if (lastSnap[key] && now - lastSnap[key] < 30 * 60 * 1000) return;
  lastSnap[key] = now;
  await storage.writeText(`history/${noteId}/${new Date(now).toISOString().replace(/[:.]/g, '-')}__${kind}__${tag}.json`, text);
  const all = (await storage.list(`history/${noteId}/`)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 40))) await storage.remove(old);
}
export async function listSnapshots(noteId = S.note.id) {
  return (await storage.list(`history/${noteId}/`)).sort().reverse().map(path => {
    const [stamp, kind, tag] = path.split('/').pop().replace('.json', '').split('__');
    const when = new Date(stamp.replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z/, 'T$1:$2:$3.$4Z'));
    return { path, kind, tag, when };
  });
}

window.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
window.addEventListener('pagehide', () => { flush(); });

// ---------- Assets (images, imported PDF pages) ----------
const urlCache = new Map();
/** Save a picture once (named by a hash of its bytes, so duplicates are free). Returns the file name. */
export async function addAsset(blob, ext) {
  const name = (await sha1Hex(await blob.arrayBuffer())).slice(0, 16) + '.' + ext;
  if (!(await storage.exists('assets/' + name))) await storage.writeBlob('assets/' + name, blob);
  return name;
}
export async function assetBlob(name) { return storage.readBlob('assets/' + name); }
export async function assetURL(name) {
  if (!urlCache.has(name)) urlCache.set(name, assetBlob(name).then(b => (b ? URL.createObjectURL(b) : '')));
  return urlCache.get(name);
}
export function forgetAssetCache() { urlCache.clear(); }
