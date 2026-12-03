// Entry point: start storage, build the screens, wire "open note" / "go home".
import { storage } from './storage.js';
import { S, loadLibrary, openNote } from './state.js';
import { buildEditor, applyTheme } from './ui.js';
import { buildHome, renderBanner } from './home.js';
import { stage } from './stage.js';
import { on, emit, toast, h } from './util.js';
import { BUILD_TIME } from './generated/data.js';

const app = document.getElementById('app');
const homeEl = h('div', { id: 'home' }), editorEl = h('div', { id: 'editor' });
app.append(homeEl, editorEl);

const showHome = () => { document.body.dataset.view = 'home'; document.title = 'Interactive Notes'; };
const showEditor = () => { document.body.dataset.view = 'editor'; };

on('go-home', () => { showHome(); renderBanner(); });
on('open-note', async id => {
  try {
    showEditor(); stage.resize();               // make the stage visible and measured BEFORE fitting the page to it
    await openNote(id);
    document.title = S.note.title + ' · Interactive Notes';
  } catch (e) { console.error(e); toast(e.message, 6000); showHome(); }
});
on('library-reload', async () => { await loadLibrary(); emit('library'); });

window.addEventListener('error', e => { console.error(e.error || e.message); });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });

(async function boot() {
  applyTheme();
  await storage.init();
  buildEditor(editorEl);
  await loadLibrary();
  buildHome(homeEl);
  showHome();
  window.__notes = { S, stage, storage, BUILD_TIME };   // handy for testing and debugging
})();
