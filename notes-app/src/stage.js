// The stage: shows ONE page and handles the camera (zoom + pan).
//
// How pinch-zoom works:
//   The page lives in a "world" element at its natural size (say 1280x720). The camera is three numbers:
//   scale s, and offset (x, y). We apply  transform: translate(x,y) scale(s)  to the world. A point on the page
//   at (px,py) therefore appears on screen at (x + px*s,  y + py*s).
//   To zoom around a point on screen (cx,cy), we change s and then adjust x,y so the page point that was under
//   (cx,cy) is STILL under it. That is all a pinch is: the two fingers' midpoint is the anchor, their changing
//   distance is the scale factor.
//
// Layers, bottom to top:
//   world (page background, shared objects, then this class's typed annotations)
//   highlighter canvas  (blend mode "multiply" so text underneath stays readable, like a real highlighter)
//   pen canvas          (pen strokes + selection handles + laser, drawn in screen space)
//   input layer         (catches the pointer; switched off in Interact mode so simulations can be used)
import { S, curPage, inkPage } from './state.js';
import { renderPageBackground, syncLayer } from './render.js';
import { drawStrokes, drawStroke } from './ink.js';
import { h, clamp, on, emit } from './util.js';

export const stage = {
  cam: { s: 1, x: 0, y: 0 }, live: null, overlay: null,
  el: null, world: null, bgEl: null, contentEl: null, annotEl: null, hl: null, pen: null, input: null,
  w: 0, h: 0,

  init(container) {
    this.world = h('div', { id: 'world' },
      this.bgEl = h('div', { class: 'page-bg' }),
      this.contentEl = h('div', { class: 'layer content' }),
      this.annotEl = h('div', { class: 'layer annot' }));
    this.hl = h('canvas', { id: 'hl-canvas' });
    this.pen = h('canvas', { id: 'pen-canvas' });
    this.input = h('div', { id: 'input-layer' });
    this.el = h('div', { id: 'stage' }, this.world, this.hl, this.pen, this.input);
    container.append(this.el);
    new ResizeObserver(() => this.resize()).observe(this.el);
    on('content', () => this.sync());
    on('ink', () => this.requestDraw());
    this.resize();
  },

  resize() {
    const r = this.el.getBoundingClientRect();
    this.w = r.width; this.h = r.height;
    const dpr = window.devicePixelRatio || 1;
    for (const c of [this.hl, this.pen]) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
    this.requestDraw();
  },

  // ----- showing a page -----
  setPage(keepCamera = false) {
    const page = curPage();
    this.world.style.width = page.w + 'px'; this.world.style.height = page.h + 'px';
    this.contentEl.replaceChildren(); this.annotEl.replaceChildren();
    this.contentEl._els = this.annotEl._els = null;
    this.sync(true);
    if (!keepCamera) this.fit(); else this.apply();
  },
  envFor(page) { return { live: true, pageId: page.id, reveals: S.ink ? inkPage(page.id).reveals : {} }; },
  sync(withBg) {
    if (!S.note) return;
    const page = curPage(); const env = this.envFor(page);
    this.world.style.width = page.w + 'px'; this.world.style.height = page.h + 'px';
    if (withBg !== false) { const key = JSON.stringify(page.bg) + page.w + page.h; if (this.bgKey !== key || withBg) { renderPageBackground(this.bgEl, page); this.bgKey = key; } }
    syncLayer(this.contentEl, page.objects, env);
    syncLayer(this.annotEl, S.ink ? inkPage(page.id).items : [], env);
    this.requestDraw();
  },

  // ----- camera -----
  apply() {
    this.clampCam();
    const { s, x, y } = this.cam;
    this.world.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    this.el.style.setProperty('--inv', 1 / s);
    this.requestDraw(); emit('camera');
  },
  clampCam() {  // never let the page drift completely off screen
    const page = S.note && curPage(); if (!page) return;
    const c = this.cam, m = 100;
    c.x = clamp(c.x, m - page.w * c.s, this.w - m);
    c.y = clamp(c.y, m - page.h * c.s, this.h - m);
  },
  fit(margin = 20) {
    const page = curPage(); if (this.w < 50 || this.h < 50) return;
    const s = Math.min((this.w - margin * 2) / page.w, (this.h - margin * 2) / page.h);
    this.cam = { s, x: (this.w - page.w * s) / 2, y: (this.h - page.h * s) / 2 };
    this.apply();
  },
  fitWidth() {
    const page = curPage(); const s = (this.w - 40) / page.w;
    this.cam = { s, x: 20, y: Math.max(20, (this.h - page.h * s) / 2) }; this.apply();
  },
  zoomAt(cx, cy, factor) {
    const c = this.cam, ns = clamp(c.s * factor, 0.1, 8), k = ns / c.s;
    c.x = cx - (cx - c.x) * k; c.y = cy - (cy - c.y) * k; c.s = ns; this.apply();
  },
  zoomCenter(factor) { this.zoomAt(this.w / 2, this.h / 2, factor); },
  panBy(dx, dy) { this.cam.x += dx; this.cam.y += dy; this.apply(); },
  isFit() { const page = curPage(); const s = Math.min((this.w - 40) / page.w, (this.h - 40) / page.h); return Math.abs(this.cam.s - s) < 0.02; },

  /** Mouse/touch position -> page coordinates */
  toPage(e) {
    const r = this.el.getBoundingClientRect(); const { s, x, y } = this.cam;
    return { x: (e.clientX - r.left - x) / s, y: (e.clientY - r.top - y) / s };
  },
  toScreen(px, py) { return { x: this.cam.x + px * this.cam.s, y: this.cam.y + py * this.cam.s }; },
  localXY(e) { const r = this.el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; },

  setInputEnabled(on) { this.input.style.pointerEvents = on ? 'auto' : 'none'; },

  // ----- drawing the ink canvases (at most once per animation frame) -----
  requestDraw() { if (!this._raf) this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); },
  draw() {
    if (!S.note) return;
    const dpr = window.devicePixelRatio || 1, { s, x, y } = this.cam, page = curPage();
    const strokes = S.ink ? inkPage(page.id).strokes : [];
    const layers = [[this.hl, 'hl'], [this.pen, 'pen']];
    for (const [canvas, kind] of layers) {
      const ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, page.w, page.h); ctx.clip();   // ink stays on the page
      ctx.globalAlpha = S.mode === 'edit' ? 0.35 : 1;                            // dimmed while editing the shared notes
      drawStrokes(ctx, strokes, kind);
      if (this.live && this.live.tool === kind) drawStroke(ctx, this.live);
      ctx.restore();
    }
    const pctx = this.pen.getContext('2d');
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.overlay?.(pctx);
  },
};
