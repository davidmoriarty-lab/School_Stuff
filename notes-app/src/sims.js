// Simulations embedded in notes.
//
// A "sim" object can point at:
//   builtin : a small sim bundled inside this app (src/sims/*.html). These speak a tiny message protocol so
//             the app can SAVE their state per class and take a SNAPSHOT picture for exports.
//   repo    : one of your existing simulations in ../simulations/<folder>/index.html (loaded by relative path)
//   url     : any web address (PhET, etc.)
//   file    : an HTML file you imported (stored in assets/)
//
// Message protocol between app (parent) and a built-in sim (child iframe):
//   child -> parent  {type:'sim:ready'}                 "I have loaded"
//   parent -> child  {type:'sim:init', state}           "restore this saved state"
//   child -> parent  {type:'sim:state', state}          "my state changed, save it"
//   parent -> child  {type:'sim:snapshot'}              "send me a picture"
//   child -> parent  {type:'sim:snapshot', dataUrl}
import { BUILTIN_SIMS, REPO_SIMS } from './generated/data.js';
import { S, inkPage, markDirty, assetURL } from './state.js';
import { sleep, toast } from './util.js';

export { BUILTIN_SIMS, REPO_SIMS };
export const builtinById = id => BUILTIN_SIMS.find(s => s.id === id);

export function simTitle(o) {
  if (o.title) return o.title;
  if (o.kind === 'builtin') return builtinById(o.simId)?.title || 'Simulation';
  if (o.kind === 'repo') return REPO_SIMS.find(s => s.folder === o.folder)?.title || o.folder;
  if (o.kind === 'file') return o.fileName || 'Simulation';
  return o.url || 'Simulation';
}

/** The address students can use (shown as a QR code + link on exported pages). */
export function shareUrlFor(o) {
  if (o.shareUrl) return o.shareUrl;
  if (o.kind === 'repo') return S.settings.baseUrl.replace(/\/?$/, '/') + `simulations/${o.folder}/`;
  if (o.kind === 'url' && /^https?:/i.test(o.url)) return o.url;
  return '';
}

// Can we load this local file? (fetch() is not allowed on file:// pages, so we try loading it as a <script>: a missing
// file fires onerror, an existing one fires onload.)
const probeCache = {}; let warned = false;
const localExists = url => (probeCache[url] ||= new Promise(res => {
  const t = document.createElement('script');
  t.onload = () => { t.remove(); res(true); }; t.onerror = () => { t.remove(); res(false); };
  t.src = url; document.head.append(t);
}));
export const simsFolderPresent = () => (REPO_SIMS[0] ? localExists(`../simulations/${REPO_SIMS[0].folder}/index.html`) : Promise.resolve(false));

const blobUrlCache = {};
export async function simSrc(o) {
  if (o.kind === 'builtin') {
    return (blobUrlCache[o.simId] ||= URL.createObjectURL(new Blob([builtinById(o.simId).html], { type: 'text/html' })));
  }
  if (o.kind === 'repo') {
    // Use the copy next to this file if it exists; if you only have index.html on its own, use the published copy online.
    const local = `../simulations/${o.folder}/index.html`;
    if (await localExists(local)) return local;
    const online = S.settings.baseUrl.replace(/\/?$/, '/') + `simulations/${o.folder}/`;
    if (!warned) { warned = true; toast('The simulations folder is not next to this file, so I am using the online copies (needs internet).', 7000); }
    return online;
  }
  if (o.kind === 'file') return assetURL(o.asset);
  return o.url;
}

/** Standalone HTML for a built-in sim, optionally starting from a saved state. Used by "Export sim as HTML". */
export function standaloneHtml(o, state) {
  const html = builtinById(o.simId).html;
  return html.replace('window.__INITIAL_STATE__ = null;', `window.__INITIAL_STATE__ = ${JSON.stringify(state ?? null)};`);
}

// ---- Live bridge: save state coming from sim iframes in the open page ----
const frames = new Set();
export function registerFrame(iframe) { frames.add(iframe); }

window.addEventListener('message', e => {
  const d = e.data; if (!d || typeof d.type !== 'string' || !d.type.startsWith('sim:')) return;
  const frame = [...frames].find(f => f.contentWindow === e.source);
  if (!frame || !document.contains(frame)) return;
  const objId = frame.dataset.obj, pageId = frame.dataset.page;
  if (d.type === 'sim:ready') {
    const st = S.ink && inkPage(pageId).sims[objId];
    if (st) frame.contentWindow.postMessage({ type: 'sim:init', state: st }, '*');
  } else if (d.type === 'sim:state' && S.ink) {
    inkPage(pageId).sims[objId] = d.state; markDirty('ink');
  }
});

/**
 * Get a picture of a built-in sim in a given state, by loading it invisibly in an off-screen iframe.
 * Other kinds of sims can't be photographed (the browser doesn't let us), so they return null.
 */
export async function snapshotSim(o, state) {
  if (o.kind !== 'builtin') return null;
  const iframe = document.createElement('iframe');
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${Math.max(o.w, 400)}px;height:${Math.max(o.h, 300)}px;border:0`;
  iframe.src = await simSrc(o);
  document.body.append(iframe);
  try {
    const result = await new Promise(resolve => {
      const timeout = setTimeout(() => resolve(null), 4000);
      const onMsg = async ev => {
        if (ev.source !== iframe.contentWindow) return;
        if (ev.data?.type === 'sim:ready') {
          if (state) iframe.contentWindow.postMessage({ type: 'sim:init', state }, '*');
          await sleep(250);
          iframe.contentWindow.postMessage({ type: 'sim:snapshot' }, '*');
        } else if (ev.data?.type === 'sim:snapshot') { clearTimeout(timeout); window.removeEventListener('message', onMsg); resolve(ev.data.dataUrl); }
      };
      window.addEventListener('message', onMsg);
    });
    return result;
  } finally { iframe.remove(); }
}
