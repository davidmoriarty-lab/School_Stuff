// The library: your sets of notes, grouped by folder, with search.
import { S, createNote, duplicateNote, deleteNote, saveLibrary, newPage, className } from './state.js';
import { storage } from './storage.js';
import { h, on, emit, modal, ask, toast, promptText, pickFiles } from './util.js';
import { pagesFromFiles } from './pdfimport.js';
import { openClassManager, openSettings, pickFolderFlow } from './ui.js';
import { exportProjectZip, importProjectZip } from './export.js';

let root, listEl, bannerEl, searchEl, showArchived = false;

export function buildHome(el) {
  root = el;
  searchEl = h('input', { type: 'search', class: 'search', placeholder: 'Search notes, folders and tags…', oninput: render });
  bannerEl = h('div', { class: 'banner-slot' });
  listEl = h('div', { class: 'cards' });
  root.append(
    h('div', { class: 'home-head' }, h('h1', {}, 'Interactive Notes'), h('span', { class: 'spacer' }),
      h('button', { class: 'btn primary', onclick: newNotesDialog }, '＋ New notes'),
      h('button', { class: 'btn', onclick: importPdfAsNotes }, 'Import PDF as notes…'),
      h('button', { class: 'btn', onclick: openClassManager }, 'Classes'),
      h('button', { class: 'btn', onclick: () => openSettings() }, 'Settings & backup')),
    bannerEl,
    h('div', { class: 'home-tools' }, searchEl, h('label', { class: 'inline' }, h('input', { type: 'checkbox', onchange: e => { showArchived = e.target.checked; render(); } }), ' Show archived')),
    listEl);
  on('library', render);
  renderBanner(); render();
}

export function renderBanner() {
  bannerEl.replaceChildren();
  if (storage.needsPermission) {
    bannerEl.append(h('div', { class: 'banner warn' }, h('span', {}, `Your save folder "${storage.needsPermission.name}" needs permission again (Chrome asks once per visit).`),
      h('button', { class: 'btn primary', onclick: async () => { if (await storage.reconnect()) { toast('Reconnected.'); emit('library-reload'); } else toast('Permission was not granted.'); } }, 'Reconnect folder')));
  } else if (!storage.isFolder) {
    bannerEl.append(h('div', { class: 'banner' }, h('span', {}, 'Your notes are saved inside the browser right now. Choose a folder on your computer so they are real files you can back up and move. Make a new empty folder first (for example "Interactive Notes Data"): Chrome will not let an app use Desktop, Documents or Downloads themselves.'),
      h('button', { class: 'btn primary', onclick: pickFolderFlow }, 'Choose save folder')));
  } else bannerEl.append(h('div', { class: 'banner ok' }, `Saving to folder "${storage.folderName}" on this computer.`));
}
on('library-reload', renderBanner);
on('settings', renderBanner);

function render() {
  if (!listEl) return;
  const q = searchEl.value.trim().toLowerCase();
  const notes = S.lib.notes.filter(n => (showArchived || !n.archived) &&
    (!q || [n.title, n.folder, (n.tags || []).join(' '), n.search].join(' ').toLowerCase().includes(q)));
  listEl.replaceChildren();
  if (!notes.length) { listEl.append(h('div', { class: 'empty' }, S.lib.notes.length ? 'Nothing matches your search.' : 'No notes yet. Click "New notes", or "Import PDF as notes" to write on a PDF you already have.')); return; }
  const groups = {};
  for (const n of notes) (groups[n.folder || 'Unfiled'] ||= []).push(n);
  for (const folder of Object.keys(groups).sort((a, b) => (a === 'Unfiled') - (b === 'Unfiled') || a.localeCompare(b))) {
    listEl.append(h('h2', { class: 'folder' }, folder), h('div', { class: 'grid' }, groups[folder].sort((a, b) => b.updated - a.updated).map(card)));
  }
}

function card(n) {
  return h('div', { class: 'card' + (n.archived ? ' archived' : ''), onclick: e => { if (!e.target.closest('.card-menu')) emit('open-note', n.id); } },
    h('div', { class: 'card-art' }, h('span', {}, '📝'), h('b', {}, `${n.pages} page${n.pages === 1 ? '' : 's'}`)),
    h('div', { class: 'card-title' }, n.title),
    h('div', { class: 'card-sub' }, new Date(n.updated).toLocaleDateString(), (n.tags || []).length ? ' · ' + n.tags.join(', ') : ''),
    h('button', { class: 'card-menu tbtn', title: 'More', onclick: e => cardMenu(e, n) }, '⋯'));
}

function cardMenu(e, n) {
  e.stopPropagation(); document.querySelector('.menu')?.remove();
  const items = [
    ['Rename / folder / tags…', () => metaDialog(n)],
    ['Duplicate', async () => { await duplicateNote(n.id); toast('Duplicated.'); }],
    [n.archived ? 'Unarchive' : 'Archive', async () => { n.archived = !n.archived; await saveLibrary(); emit('library'); }],
    ['Delete…', async () => { if (await ask(`Delete "${n.title}" and all of its writing for every class? This cannot be undone. (Tip: Settings → Back up everything first.)`, { ok: 'Delete', danger: true })) { await deleteNote(n.id); toast('Deleted.'); } }],
  ];
  const m = h('div', { class: 'menu' }, items.map(([t, fn]) => h('button', { onclick: () => { m.remove(); fn(); } }, t)));
  const r = e.currentTarget.getBoundingClientRect(); m.style.top = r.bottom + 2 + 'px'; m.style.right = innerWidth - r.right + 'px';
  document.body.append(m);
  setTimeout(() => document.addEventListener('pointerdown', function f(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('pointerdown', f); } }), 0);
}

function metaDialog(n) {
  const title = h('input', { type: 'text', class: 'wide-input', value: n.title });
  const folder = h('input', { type: 'text', class: 'wide-input', value: n.folder || '', list: 'folders', placeholder: 'e.g. Honors Chem / Unit 5' });
  const dl = h('datalist', { id: 'folders' }, [...new Set(S.lib.notes.map(x => x.folder).filter(Boolean))].map(f => h('option', { value: f })));
  const tags = h('input', { type: 'text', class: 'wide-input', value: (n.tags || []).join(', '), placeholder: 'comma, separated' });
  modal({ title: 'Notes details', content: h('div', { class: 'form' }, h('label', {}, 'Title', title), h('label', {}, 'Folder', folder, dl), h('label', {}, 'Tags', tags)),
    buttons: [{ label: 'Cancel' }, { label: 'Save', primary: true, onClick: async () => {
      n.title = title.value.trim() || n.title; n.folder = folder.value.trim(); n.tags = tags.value.split(',').map(s => s.trim()).filter(Boolean);
      // keep the note file's own title in step with the library entry
      const note = await storage.readJSON(`notes/${n.id}.json`); if (note) { note.title = n.title; await storage.writeJSON(`notes/${n.id}.json`, note); }
      await saveLibrary(); emit('library');
    } }] });
}

function newNotesDialog() {
  const title = h('input', { type: 'text', class: 'wide-input', placeholder: 'e.g. Unit 5: The Mole' });
  const folder = h('input', { type: 'text', class: 'wide-input', list: 'folders2', placeholder: 'Optional folder, e.g. Honors Chem' });
  const dl = h('datalist', { id: 'folders2' }, [...new Set(S.lib.notes.map(x => x.folder).filter(Boolean))].map(f => h('option', { value: f })));
  const shape = h('select', {}, h('option', { value: '1280x720' }, 'Widescreen slide (16:9)'), h('option', { value: '816x1056' }, 'Letter, portrait (like a packet page)'), h('option', { value: '1056x816' }, 'Letter, landscape'));
  const bg = h('select', {}, [['blank', 'Blank'], ['lined', 'Lined'], ['grid', 'Graph paper']].map(([v, t]) => h('option', { value: v }, t)));
  modal({ title: 'New notes', content: h('div', { class: 'form' }, h('label', {}, 'Title', title), h('label', {}, 'Folder', folder, dl), h('label', {}, 'Page shape', shape), h('label', {}, 'Background', bg)),
    buttons: [{ label: 'Cancel' }, { label: 'Create', primary: true, onClick: async () => {
      const [w, hh] = shape.value.split('x').map(Number);
      const note = await createNote({ title: title.value.trim() || 'Untitled notes', folder: folder.value.trim(), pages: [newPage(w, hh, { type: bg.value })] });
      emit('open-note', note.id);
    } }] });
}

async function importPdfAsNotes() {
  const files = await pickFiles('.pdf,application/pdf,image/*', true);
  if (!files.length) return;
  const dismiss = toast('Importing… large PDFs take a little while.', 120000);
  try {
    const { pages, searchText } = await pagesFromFiles(files, (n, tot) => { document.title = `Importing ${n}/${tot}…`; });
    document.title = 'Interactive Notes'; dismiss();
    if (!pages.length) { toast('No PDF or image pages were found.'); return; }
    const title = files[0].name.replace(/\.[^.]+$/, '');
    const note = await createNote({ title, pages, searchText });
    emit('open-note', note.id);
  } catch (e) { console.error(e); dismiss(); document.title = 'Interactive Notes'; toast('Import failed: ' + e.message, 8000); }
}
