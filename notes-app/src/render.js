// Turning page DATA into on-screen ELEMENTS.
//
// A page is {w, h, bg, objects:[...]}; the writing for a class adds more objects ("items") on top.
// Both use the same object types, so one renderer draws both:
//   text, image, math, shape, sim, reveal
// Elements are absolutely positioned in PAGE coordinates inside a transformed "world" element, which is
// how pinch-zoom works without ever re-laying-out the page (see stage.js).
import katex from 'katex/dist/katex.mjs';
import 'katex/dist/contrib/mhchem.mjs';
import qrcode from 'qrcode-generator';
import { h } from './util.js';
import { assetURL } from './state.js';
import { lineEnds } from './ink.js';
import { simSrc, simTitle, shareUrlFor, registerFrame } from './sims.js';

// ---------- Safe rich text ----------
// Text boxes are edited with the browser's own editor (contenteditable) and stored as HTML. We keep only a short
// list of harmless tags and style properties so pasted junk can't sneak in.
const TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'DIV', 'P', 'SPAN', 'UL', 'OL', 'LI', 'SUB', 'SUP', 'FONT', 'S']);
const STYLE_OK = /^(color|font-size|font-weight|font-style|text-decoration(-line)?|background-color|text-align)$/;
export function sanitize(html) {
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  const walk = (src, dst) => {
    for (const n of [...src.childNodes]) {
      if (n.nodeType === 3) dst.append(n.textContent);
      else if (n.nodeType === 1) {
        if (!TAGS.has(n.tagName)) { walk(n, dst); continue; }   // unknown tag: keep its text, drop the tag
        // A subscript/superscript written as a style (what some pastes and some browsers produce) becomes a real <sub>/<sup>,
        // so formulas like H2O and 10^23 survive. (Chemistry notes depend on this.)
        const va = /vertical-align:\s*(sub|super)/i.exec(n.getAttribute('style') || '');
        const c = document.createElement(va ? (va[1].toLowerCase() === 'sub' ? 'SUB' : 'SUP') : n.tagName);
        if (n.tagName === 'FONT') { if (n.color) c.setAttribute('color', n.color); if (n.size) c.setAttribute('size', n.size); }
        const st = (n.getAttribute('style') || '').split(';').map(s => s.trim()).filter(Boolean)
          .filter(s => STYLE_OK.test(s.split(':')[0].trim()) && !/url\(|expression|javascript/i.test(s));
        if (st.length) c.setAttribute('style', st.join(';'));
        walk(n, c); dst.append(c);
      }
    }
  };
  const out = document.createElement('div'); walk(doc.body, out); return out.innerHTML;
}

// ---------- Page background ----------
export function renderPageBackground(el, page, env = {}) {
  el.innerHTML = ''; el.style.cssText = '';
  const bg = page.bg || { type: 'blank' }; const w = page.w, ph = page.h;   // (not named h: that is the element builder)
  el.style.background = bg.color || '#fff';
  if (bg.type === 'lined') {
    el.style.backgroundImage = 'linear-gradient(90deg, transparent 99px, #f0a0a0 99px, #f0a0a0 101px, transparent 101px), repeating-linear-gradient(transparent 0 47px, #c7d6e6 47px 48px)';
    el.style.backgroundPosition = '0 0, 0 40px';
  } else if (bg.type === 'grid') {
    el.style.backgroundImage = 'linear-gradient(#d6dde6 1px, transparent 1px), linear-gradient(90deg, #d6dde6 1px, transparent 1px)';
    el.style.backgroundSize = '40px 40px';
  } else if (bg.type === 'axes') {
    let g = '';
    for (let x = w / 2 % 40; x < w; x += 40) g += `<line x1="${x}" y1="0" x2="${x}" y2="${ph}" stroke="#e1e6ed"/>`;
    for (let y = ph / 2 % 40; y < ph; y += 40) g += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#e1e6ed"/>`;
    el.innerHTML = `<svg width="${w}" height="${ph}" style="position:absolute;inset:0">${g}
      <line x1="0" y1="${ph / 2}" x2="${w}" y2="${ph / 2}" stroke="#334155" stroke-width="2"/><line x1="${w / 2}" y1="0" x2="${w / 2}" y2="${ph}" stroke="#334155" stroke-width="2"/>
      <path d="M${w - 12},${ph / 2 - 6} L${w},${ph / 2} L${w - 12},${ph / 2 + 6} M${w / 2 - 6},12 L${w / 2},0 L${w / 2 + 6},12" fill="none" stroke="#334155" stroke-width="2"/></svg>`;
  } else if (bg.type === 'image' && bg.asset) {
    const img = h('img', { class: 'bg-img', draggable: 'false' });
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none';
    const p = assetURL(bg.asset).then(u => { img.src = u; return img.decode().catch(() => {}); });
    env.pending?.push(p);
    el.append(img);
  }
}

// ---------- Objects ----------
export function bboxOf(o) {
  const el = o._el;
  if ((o.type === 'text' || o.type === 'math') && el && el.isConnected) return { x: o.x, y: o.y, w: el.offsetWidth || o.w || 40, h: el.offsetHeight || o.h || 30 };
  return { x: o.x, y: o.y, w: o.w || 40, h: o.h || 30 };
}

export function buildObjEl(o, env = {}) {
  let el;
  switch (o.type) {
    case 'text': el = buildText(o); break;
    case 'math': el = buildMath(o); break;
    case 'image': el = buildImage(o, env); break;
    case 'shape': el = buildShape(o); break;
    case 'sim': el = env.live ? buildSimLive(o, env) : buildSimCard(o, env); break;
    case 'reveal': el = buildReveal(o, env); break;
    default: el = h('div', { class: 'obj' }, '?');
  }
  el.classList.add('obj'); el.dataset.id = o.id; el.dataset.type = o.type; el._rev = o._rev || 0;
  return el;
}

function buildText(o) {
  const el = h('div', { class: 'o-text', html: sanitize(o.html || '') });
  el.style.fontSize = (o.fs || 28) + 'px'; el.style.color = o.color || '#111827';
  if (o.fill) el.style.background = o.fill;
  if (o.border) el.style.border = `2px solid ${o.border}`;
  return el;
}
function buildMath(o) {
  const el = h('div', { class: 'o-math' });
  el.style.fontSize = (o.fs || 32) + 'px'; el.style.color = o.color || '#111827';
  try { katex.render(o.tex || '', el, { throwOnError: false, displayMode: !!o.display, output: 'html', trust: false }); }
  catch (e) { el.textContent = o.tex; }
  return el;
}
function buildImage(o, env) {
  const img = h('img', { class: 'o-image', draggable: 'false' });
  const p = assetURL(o.asset).then(u => { img.src = u; return img.decode().catch(() => {}); });
  env.pending?.push(p);
  return img;
}
function buildShape(o) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'o-shape'); svg.setAttribute('width', o.w); svg.setAttribute('height', o.h);
  svg.setAttribute('viewBox', `0 0 ${o.w} ${o.h}`); svg.style.overflow = 'visible';
  const add = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
  const common = { stroke: o.color || '#dc2626', 'stroke-width': o.sw || 3, fill: o.fill || 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (o.kind === 'rect') add('rect', { x: 0, y: 0, width: o.w, height: o.h, ...common });
  else if (o.kind === 'ellipse') add('ellipse', { cx: o.w / 2, cy: o.h / 2, rx: o.w / 2, ry: o.h / 2, ...common });
  else {
    const [x1, y1, x2, y2] = lineEnds({ ...o, x: 0, y: 0 });
    add('line', { x1, y1, x2, y2, ...common, fill: 'none' });
    if (o.kind === 'arrow') {
      const a = Math.atan2(y2 - y1, x2 - x1), L = 6 * (o.sw || 3) + 8;
      add('path', { d: `M${x2 - L * Math.cos(a - 0.45)},${y2 - L * Math.sin(a - 0.45)} L${x2},${y2} L${x2 - L * Math.cos(a + 0.45)},${y2 - L * Math.sin(a + 0.45)}`, ...common, fill: 'none' });
    }
  }
  return svg;
}

function buildSimLive(o, env) {
  const wrap = h('div', { class: 'o-sim' });
  const frame = h('iframe', { class: 'sim-frame', allow: 'fullscreen', 'data-obj': o.id, 'data-page': env.pageId });
  registerFrame(frame);
  simSrc(o).then(src => { frame.src = src; });
  wrap.append(h('div', { class: 'sim-tag' }, '▶ ' + simTitle(o)), frame);
  return wrap;
}
function buildSimCard(o, env) {
  const card = h('div', { class: 'o-sim card' });
  const url = shareUrlFor(o);
  const snap = env.snapshots?.[o.id];
  const top = h('div', { class: 'sim-card-top' });
  if (snap) top.append(h('img', { src: snap }));
  else top.append(h('div', { class: 'sim-card-ph' }, h('div', { class: 'big' }, '▶'), h('div', {}, 'Interactive simulation')));
  const bar = h('div', { class: 'sim-card-bar' }, h('div', { class: 'sim-card-text' }, h('b', {}, simTitle(o)), url ? h('div', { class: 'sim-url' }, url) : h('div', { class: 'sim-url' }, 'Open the simulation file your teacher shared')));
  if (url && !env.thumb) {
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    bar.append(h('img', { class: 'sim-qr', src: qr.createDataURL(3, 0) }));
  }
  card.append(top, bar);
  return card;
}

function buildReveal(o, env) {
  const open = env.openAll || (!env.hideReveals && !!env.reveals?.[o.id]);
  const style = o.style === 'blank' ? 'rv-blank' : 'rv-box';
  const el = h('div', { class: `o-reveal ${style}${open ? ' open' : ''}` });
  el.style.fontSize = (o.fs || 26) + 'px';
  el.append(h('div', { class: 'rv-label' }, style === 'rv-blank' ? '' : (o.label || 'Tap to reveal')), h('div', { class: 'rv-answer', html: sanitize(o.answer || '') }));
  return el;
}

/** Position/size an element from its data. */
export function applyGeom(el, o) {
  el.style.left = o.x + 'px'; el.style.top = o.y + 'px';
  if (o.type === 'text') el.style.width = (o.w || 320) + 'px';
  else if (o.type === 'math') { /* sized by its content */ }
  else { el.style.width = o.w + 'px'; el.style.height = o.h + 'px'; }
}

/**
 * Make a container's children match the objects array (add new, rebuild changed, remove deleted, fix order).
 * Elements are reused whenever possible: rebuilding an <iframe> would restart the simulation inside it.
 */
export function syncLayer(container, objs, env) {
  const els = (container._els ||= new Map());
  const wanted = new Set();
  let prev = null;
  for (const o of objs) {
    wanted.add(o.id);
    let el = els.get(o.id);
    const stale = !el || el._rev !== (o._rev || 0) || (o.type === 'shape' && (el._w !== o.w || el._h !== o.h));
    if (stale) {
      const n = buildObjEl(o, env);
      if (o.type === 'shape') { n._w = o.w; n._h = o.h; }
      if (el) el.replaceWith(n);
      el = n; els.set(o.id, el);
    }
    applyGeom(el, o); o._el = el;
    if (el.parentNode !== container) container.insertBefore(el, prev ? prev.nextSibling : container.firstChild);
    else if (el.previousSibling !== prev) container.insertBefore(el, prev ? prev.nextSibling : container.firstChild);
    prev = el;
  }
  for (const [id, el] of els) if (!wanted.has(id)) { el.remove(); els.delete(id); }
}
