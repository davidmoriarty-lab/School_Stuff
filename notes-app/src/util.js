// Small helpers used everywhere.

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const deepClone = o => JSON.parse(JSON.stringify(o));

// JSON.stringify that skips keys starting with "_" (those are temporary, in-memory-only fields).
export const serialize = o => JSON.stringify(o, (k, v) => (k[0] === '_' ? undefined : v));

/** Tiny DOM builder:  h('div', {class:'x', onclick:fn}, 'text', childEl) */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);

export function debounce(fn, ms) {
  let t;
  const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  d.now = (...a) => { clearTimeout(t); fn(...a); };
  d.cancel = () => clearTimeout(t);
  return d;
}

export function toast(msg, ms = 2600) {
  let box = $('#toasts');
  if (!box) { box = h('div', { id: 'toasts' }); document.body.append(box); }
  const t = h('div', { class: 'toast' }, msg);
  box.append(t);
  const timer = setTimeout(() => t.remove(), ms);
  return () => { clearTimeout(timer); t.remove(); };   // call the returned function to dismiss early
}

export function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export const safeName = s => (s || 'untitled').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80);

/** Simple event bus so modules don't need to import each other. */
const listeners = {};
export const on = (name, fn) => ((listeners[name] ||= []).push(fn), fn);
export const emit = (name, detail) => (listeners[name] || []).forEach(fn => { try { fn(detail); } catch (e) { console.error(`handler for ${name} failed`, e); } });

/** Modal dialog. content: element. buttons: [{label, primary, onClick -> return false to keep open}] */
export function modal({ title, content, buttons = [{ label: 'Close' }], wide = false, onClose }) {
  const back = h('div', { class: 'modal-back' });
  const box = h('div', { class: 'modal' + (wide ? ' wide' : '') });
  const close = () => { back.remove(); onClose?.(); };
  box.append(h('h3', {}, title), h('div', { class: 'modal-body' }, content),
    h('div', { class: 'modal-btns' }, buttons.map(b => h('button', {
      class: b.primary ? 'btn primary' : (b.danger ? 'btn danger' : 'btn'),
      onclick: async () => { if ((await b.onClick?.(box)) !== false) close(); },
    }, b.label))));
  back.append(box);
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  document.body.append(back);
  const first = box.querySelector('input,textarea,select');
  if (first) setTimeout(() => first.focus(), 30);
  return { close, el: box };
}

export const ask = (message, { ok = 'OK', danger = false } = {}) => new Promise(res => {
  modal({ title: 'Please confirm', content: h('p', {}, message),
    buttons: [{ label: 'Cancel', onClick: () => res(false) }, { label: ok, primary: !danger, danger, onClick: () => res(true) }],
    onClose: () => res(false) });
});

export const promptText = (title, value = '', placeholder = '') => new Promise(res => {
  const inp = h('input', { type: 'text', value, placeholder, class: 'wide-input' });
  let done = false;
  const m = modal({ title, content: inp,
    buttons: [{ label: 'Cancel', onClick: () => { done = true; res(null); } },
      { label: 'OK', primary: true, onClick: () => { done = true; res(inp.value.trim()); } }],
    onClose: () => { if (!done) res(null); } });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { done = true; res(inp.value.trim()); m.close(); } });
});

/** Pick files with a hidden <input type=file>. */
export function pickFiles(accept, multiple = false) {
  return new Promise(res => {
    const inp = h('input', { type: 'file', accept, multiple: multiple || null, style: { display: 'none' } });
    inp.addEventListener('change', () => { res([...inp.files]); inp.remove(); });
    inp.addEventListener('cancel', () => { res([]); inp.remove(); });
    document.body.append(inp); inp.click();
  });
}

export const blobToDataURL = blob => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob);
});
export const loadImage = src => new Promise((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image failed to load')); i.src = src;
});
export const canvasToBlob = (c, type = 'image/png', q) => new Promise(res => c.toBlob(res, type, q));
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function sha1Hex(buf) {
  const d = await crypto.subtle.digest('SHA-1', buf);
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
