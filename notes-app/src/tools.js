// The tools. Each tool is a small object with handlers: down / move / up / cancel / hover / draw(ctx).
// input.js decides WHEN to call them; here is WHAT each one does.
//
// Two "layers" can be edited:
//   annotate mode -> your writing for this class: strokes + typed items       (saved in ink/<note>__<class>.json)
//   edit mode     -> the shared notes themselves: objects on the page         (saved in notes/<note>.json)
import { S, curPage, inkPage, markDirty } from './state.js';
import { stage } from './stage.js';
import { hist, addItems, removeItems, recordRemoved, beginModify, modifyItems, reorderItems } from './history.js';
import { hitStroke, compactPts, strokeBBox, pointInPoly, drawShapeCanvas, transformStroke } from './ink.js';
import { bboxOf, applyGeom, sanitize } from './render.js';
import { uid, deepClone, emit, on, toast } from './util.js';

// ---------- helpers ----------
export const layer = () => (S.mode === 'edit'
  ? { arr: curPage().objects, dirty: 'note', el: stage.contentEl }
  : { arr: inkPage().items, dirty: 'ink', el: stage.annotEl });
const strokesArr = () => inkPage().strokes;
const needAnnotate = () => { if (S.mode !== 'annotate') { toast('Switch to "Annotate" to write on a class. (Edit mode changes the shared notes.)'); return false; } return true; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- selection ----------
export const selection = { items: [] };   // {k:'obj'|'stroke', it, arr, dirty}
export const setSelection = items => { selection.items = items; emit('selection'); stage.requestDraw(); };
export const clearSelection = () => { if (selection.items.length) setSelection([]); };
const has = it => selection.items.some(s => s.it === it);
const itemBBox = s => (s.k === 'stroke' ? strokeBBox(s.it) : bboxOf(s.it));
function selBBox() {
  if (!selection.items.length) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of selection.items) { const b = itemBBox(s); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
on('selection-invalid', () => clearSelection());
on('page-changed', () => clearSelection());

export function deleteSelection() {
  if (!selection.items.length) return;
  hist.group(() => {
    const byArr = new Map();
    for (const s of selection.items) { if (!byArr.has(s.arr)) byArr.set(s.arr, { dirty: s.dirty, list: [] }); byArr.get(s.arr).list.push(s.it); }
    for (const [arr, g] of byArr) removeItems(arr, g.list, g.dirty);
  });
  clearSelection();
}
let clipboard = [];
export function copySelection() { clipboard = selection.items.map(s => ({ k: s.k, data: deepClone(Object.fromEntries(Object.entries(s.it).filter(([k]) => k[0] !== '_'))) })); return clipboard.length; }
export function pasteClipboard(offset = 24) {
  if (!clipboard.length) return;
  const added = [];
  hist.group(() => {
    for (const c of clipboard) {
      if (c.k === 'stroke' && S.mode !== 'annotate') continue;
      const it = deepClone(c.data); it.id = uid(c.k === 'stroke' ? 's' : 'o');
      if (c.k === 'stroke') { for (let i = 0; i < it.pts.length; i += 3) { it.pts[i] += offset; it.pts[i + 1] += offset; } addItems(strokesArr(), it, 'ink'); added.push({ k: 'stroke', it, arr: strokesArr(), dirty: 'ink' }); }
      else { it.x += offset; it.y += offset; const L = layer(); addItems(L.arr, it, L.dirty); added.push({ k: 'obj', it, arr: L.arr, dirty: L.dirty }); }
    }
  });
  setSelection(added); clipboard.forEach(c => { if (c.k === 'stroke') for (let i = 0; i < c.data.pts.length; i += 3) { c.data.pts[i] += offset; c.data.pts[i + 1] += offset; } else c.data.x += offset, c.data.y += offset; });
}
export function duplicateSelection() { if (copySelection()) pasteClipboard(); }
export function nudgeSelection(dx, dy) {
  if (!selection.items.length) return;
  const dirty = selection.items[0].dirty;
  modifyItems(selection.items.map(s => s.it), it => {
    if (it.pts) for (let i = 0; i < it.pts.length; i += 3) { it.pts[i] += dx; it.pts[i + 1] += dy; } else { it.x += dx; it.y += dy; }
  }, dirty);
}
export function reorderSelection(toFront) {
  const groups = new Map();
  for (const s of selection.items) if (s.k === 'obj') { if (!groups.has(s.arr)) groups.set(s.arr, { dirty: s.dirty, list: [] }); groups.get(s.arr).list.push(s.it); }
  for (const [arr, g] of groups) reorderItems(arr, g.list, toFront, g.dirty);
}
export function selectAllHere() {
  const L = layer(); const items = L.arr.map(it => ({ k: 'obj', it, arr: L.arr, dirty: L.dirty }));
  if (S.mode === 'annotate') strokesArr().forEach(it => items.push({ k: 'stroke', it, arr: strokesArr(), dirty: 'ink' }));
  setSelection(items);
}

// ---------- pen & highlighter ----------
function inkTool(kind) {
  let s = null, holdT = 0;
  const addPts = e => {
    const evs = e.getCoalescedEvents?.(); // extra in-between samples make fast strokes smoother
    for (const ev of (evs && evs.length ? evs : [e])) { const p = stage.toPage(ev); s.pts.push(p.x, p.y, ev.pressure || 0.5); }
  };
  const arm = () => {
    if (!S.settings.holdStraight || kind !== 'pen') return;
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (s && s.pts.length > 6) { s.pts = [s.pts[0], s.pts[1], 0.5, s.pts.at(-3), s.pts.at(-2), 0.5]; s.vp = false; stage.requestDraw(); } }, 650);
  };
  return {
    cursor: 'crosshair',
    down(e) {
      if (!needAnnotate()) return;
      clearSelection();
      const o = S.toolOpts[kind];
      s = { id: uid('s'), tool: kind, color: o.color, size: o.size, vp: e.pointerType === 'pen', pts: [] };
      addPts(e); stage.live = s; stage.requestDraw(); arm();
    },
    move(e) { if (!s) return; addPts(e); stage.requestDraw(); arm(); },
    up() {
      if (!s) return; clearTimeout(holdT);
      s.pts = compactPts(s.pts, 0.5); stage.live = null;
      addItems(strokesArr(), s, 'ink'); s = null;
    },
    cancel() { clearTimeout(holdT); stage.live = null; s = null; stage.requestDraw(); },
  };
}

// ---------- eraser (removes whole strokes) ----------
function eraserTool() {
  let down = false, removed = [], pos = null;
  const erase = e => {
    const p = stage.toPage(e), r = S.toolOpts.eraser.size / stage.cam.s, arr = strokesArr();
    for (let i = arr.length - 1; i >= 0; i--) if (hitStroke(arr[i], p.x, p.y, r)) { removed.push({ it: arr[i], i }); arr.splice(i, 1); }
    if (removed.length) stage.requestDraw();
  };
  return {
    cursor: 'none',
    down(e) { if (!needAnnotate()) return; down = true; removed = []; pos = stage.localXY(e); erase(e); },
    move(e) { pos = stage.localXY(e); if (down) erase(e); stage.requestDraw(); },
    hover(e) { pos = stage.localXY(e); stage.requestDraw(); },
    up() { if (!down) return; down = false; if (removed.length) { recordRemoved(strokesArr(), removed.slice().reverse(), 'ink'); emit('ink'); } removed = []; },
    cancel() {   // e.g. a second finger landed: undo what this gesture erased
      const arr = strokesArr(); for (const r of removed.slice().reverse()) arr.splice(Math.min(r.i, arr.length), 0, r.it);
      down = false; removed = []; stage.requestDraw();
    },
    draw(ctx) { if (!pos) return; ctx.save(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pos.x, pos.y, S.toolOpts.eraser.size, 0, 7); ctx.stroke(); ctx.restore(); },
    deactivate() { pos = null; },
  };
}

// ---------- select / lasso / move / resize ----------
function selectTool() {
  let drag = null, lasso = null, lastDown = { t: 0, x: 0, y: 0 };
  const HS = 11;   // handle size on screen
  const corners = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];

  function hitHandle(b, sc) {
    const cs = corners(b).map(([x, y]) => stage.toScreen(x, y));
    return cs.findIndex(c => Math.abs(c.x - sc.x) < HS && Math.abs(c.y - sc.y) < HS);
  }
  function hitTest(p) {
    const r = 8 / stage.cam.s;
    if (S.mode === 'annotate') { const st = strokesArr(); for (let i = st.length - 1; i >= 0; i--) if (hitStroke(st[i], p.x, p.y, r)) return { k: 'stroke', it: st[i], arr: st, dirty: 'ink' }; }
    const L = layer();
    for (let i = L.arr.length - 1; i >= 0; i--) {
      const b = bboxOf(L.arr[i]);
      if (p.x >= b.x - r && p.x <= b.x + b.w + r && p.y >= b.y - r && p.y <= b.y + b.h + r) return { k: 'obj', it: L.arr[i], arr: L.arr, dirty: L.dirty };
    }
    return null;
  }
  const origOf = s => (s.k === 'stroke' ? { pts: s.it.pts.slice() } : { x: s.it.x, y: s.it.y, w: s.it.w, h: s.it.h, fs: s.it.fs, fx: s.it.fx, fy: s.it.fy, bw: bboxOf(s.it).w });

  function startMove(p) {
    drag = { type: 'move', p0: p, mod: beginModify(selection.items.map(s => s.it), selection.items[0].dirty), origs: selection.items.map(origOf), moved: false };
  }
  function startResize(idx, b) {
    const opp = corners(b)[(idx + 2) % 4], mine = corners(b)[idx];
    const uniform = selection.items.some(s => s.k === 'stroke' || s.it.type === 'image' || s.it.type === 'math');
    drag = { type: 'resize', anchor: { x: opp[0], y: opp[1] }, mine: { x: mine[0], y: mine[1] }, uniform,
      mod: beginModify(selection.items.map(s => s.it), selection.items[0].dirty), origs: selection.items.map(origOf) };
  }
  function applyResize(p) {
    const { anchor: a, mine, uniform } = drag;
    let sx = (p.x - a.x) / ((mine.x - a.x) || 1), sy = (p.y - a.y) / ((mine.y - a.y) || 1);
    if (uniform) { const k = Math.max(0.05, Math.abs(sx - 1) > Math.abs(sy - 1) ? Math.abs(sx) : Math.abs(sy)); sx = sy = k; }   // follow whichever way you drag
    selection.items.forEach((s, i) => {
      const o = drag.origs[i], it = s.it;
      if (s.k === 'stroke') { transformStroke(it, o.pts, (x, y) => [a.x + (x - a.x) * sx, a.y + (y - a.y) * sy]); return; }
      const x0 = a.x + (o.x - a.x) * sx, y0 = a.y + (o.y - a.y) * sy;
      if (it.type === 'text') { const x1 = a.x + (o.x + o.bw - a.x) * sx; it.x = Math.min(x0, x1); it.w = Math.max(40, Math.abs(x1 - x0)); it.y = y0; }
      else if (it.type === 'math') { it.fs = Math.max(8, (o.fs || 32) * Math.abs(sx)); it.x = Math.min(x0, a.x + (o.x - a.x) * sx); it.y = y0; it._rev = (it._rev || 0) + 1; }
      else {
        const x1 = a.x + (o.x + o.w - a.x) * sx, y1 = a.y + (o.y + o.h - a.y) * sy;
        it.x = Math.min(x0, x1); it.y = Math.min(y0, y1); it.w = Math.max(4, Math.abs(x1 - x0)); it.h = Math.max(4, Math.abs(y1 - y0));
        if (it.type === 'shape') { it.fx = sx < 0 ? !o.fx : !!o.fx; it.fy = sy < 0 ? !o.fy : !!o.fy; }
      }
    });
    stage.sync(false);
  }

  return {
    cursor: 'default',
    down(e) {
      const p = stage.toPage(e), sc = stage.localXY(e);
      const now = performance.now(), dbl = now - lastDown.t < 350 && dist(lastDown, sc) < 8; lastDown = { t: now, x: sc.x, y: sc.y };
      const b = selBBox();
      if (b) { const hi = hitHandle(b, sc); if (hi >= 0) { startResize(hi, b); return; } }
      const pad = 6 / stage.cam.s;
      const inSel = b && p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad;
      let hit = inSel ? null : hitTest(p);
      if (hit) {
        if (e.shiftKey && has(hit.it)) { setSelection(selection.items.filter(s => s.it !== hit.it)); return; }
        setSelection(e.shiftKey ? [...selection.items, hit] : [hit]);
      }
      if (hit || inSel) {
        if (dbl && selection.items.length === 1 && selection.items[0].k === 'obj') { emit('edit-object', selection.items[0]); return; }
        startMove(p); return;
      }
      if (!e.shiftKey) clearSelection();
      lasso = [[p.x, p.y]]; drag = { type: 'lasso' };
    },
    move(e) {
      if (!drag) return;
      const p = stage.toPage(e);
      if (drag.type === 'lasso') { lasso.push([p.x, p.y]); stage.requestDraw(); return; }
      if (drag.type === 'resize') { applyResize(p); stage.requestDraw(); return; }
      const dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
      if (!drag.moved && Math.hypot(dx, dy) * stage.cam.s < 3) return;
      drag.moved = true;
      selection.items.forEach((s, i) => {
        const o = drag.origs[i];
        if (s.k === 'stroke') transformStroke(s.it, o.pts, (x, y) => [x + dx, y + dy]);
        else { s.it.x = o.x + dx; s.it.y = o.y + dy; applyGeom(s.it._el, s.it); }
      });
      stage.requestDraw();
    },
    up() {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.type === 'lasso') {
        const poly = lasso; lasso = null;
        let len = 0; for (let i = 1; i < poly.length; i++) len += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
        if (len * stage.cam.s > 12) {
          const found = [];
          if (S.mode === 'annotate') for (const st of strokesArr()) {
            let inside = 0, n = st.pts.length / 3;
            for (let i = 0; i < n; i++) if (pointInPoly(st.pts[i * 3], st.pts[i * 3 + 1], poly)) inside++;
            if (inside / n >= 0.5) found.push({ k: 'stroke', it: st, arr: strokesArr(), dirty: 'ink' });
          }
          const L = layer();
          for (const it of L.arr) { const b = bboxOf(it); if (pointInPoly(b.x + b.w / 2, b.y + b.h / 2, poly)) found.push({ k: 'obj', it, arr: L.arr, dirty: L.dirty }); }
          setSelection(found);
        }
        stage.requestDraw(); return;
      }
      d.mod.commit(); emit('selection'); stage.requestDraw();
    },
    cancel() {
      if (drag && drag.origs) {
        selection.items.forEach((st, i) => {
          const o = drag.origs[i];
          if (st.k === 'stroke') transformStroke(st.it, o.pts, (x, y) => [x, y]);
          else { Object.assign(st.it, { x: o.x, y: o.y, w: o.w, h: o.h, fs: o.fs, fx: o.fx, fy: o.fy }); if (o.w === undefined) delete st.it.w; if (o.h === undefined) delete st.it.h; if (o.fs === undefined) delete st.it.fs; }
        });
        stage.sync(false);
      }
      drag = null; lasso = null; stage.requestDraw();
    },
    draw(ctx) {
      const b = selBBox();
      if (b) {
        const tl = stage.toScreen(b.x, b.y), br = stage.toScreen(b.x + b.w, b.y + b.h);
        ctx.save(); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]);
        ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y); ctx.setLineDash([]);
        ctx.fillStyle = '#fff';
        for (const [x, y] of corners(b)) { const s = stage.toScreen(x, y); ctx.fillRect(s.x - 5, s.y - 5, 10, 10); ctx.strokeRect(s.x - 5, s.y - 5, 10, 10); }
        ctx.restore();
      }
      if (lasso && lasso.length > 1) {
        ctx.save(); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath();
        lasso.forEach(([x, y], i) => { const s = stage.toScreen(x, y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
        ctx.stroke(); ctx.restore();
      }
    },
  };
}

// ---------- text ----------
let editing = null;   // {obj, el, isNew, arr, dirty}
export const isEditingText = () => !!editing;

/** Start typing into a text object. New objects are only added to the undo history once they have content. */
export function beginTextEdit(obj, { isNew = false, arr, dirty } = {}) {
  finishTextEdit();
  const L = layer(); arr ||= L.arr; dirty ||= L.dirty;
  if (isNew) { arr.push(obj); stage.sync(false); }
  const el = obj._el; if (!el) return;
  el.contentEditable = 'true'; el.classList.add('editing'); stage.setInputEnabled(false);
  const before = JSON.parse(JSON.stringify(obj, (k, v) => (k[0] === '_' ? undefined : v)));
  editing = { obj, el, isNew, arr, dirty, before };
  el.focus();
  const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
  const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
  el.addEventListener('blur', onBlur); el.addEventListener('keydown', onKey);
  document.execCommand('styleWithCSS', false, false);   // ask for plain <b>, <i>, <sub>, <sup>, <font color> tags
  emit('text-edit', { obj, el });
}
const onBlur = () => setTimeout(() => { if (editing && document.activeElement !== editing.el && !document.activeElement?.closest?.('.format-bar')) finishTextEdit(); }, 0);
const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); finishTextEdit(); } e.stopPropagation(); };
export function finishTextEdit() {
  if (!editing) return;
  const { obj, el, isNew, arr, dirty, before } = editing; editing = null;
  el.removeEventListener('blur', onBlur); el.removeEventListener('keydown', onKey);
  el.contentEditable = 'false'; el.classList.remove('editing');
  const html = sanitize(el.innerHTML); const empty = !html.replace(/<[^>]*>/g, '').trim();
  const after = { html, fs: obj.fs, color: obj.color, h: el.offsetHeight };
  stage.setInputEnabled(S.tool !== 'interact');
  if (isNew) {
    const i = arr.indexOf(obj); if (i >= 0) arr.splice(i, 1);
    if (!empty) { Object.assign(obj, after); obj._rev = (obj._rev || 0) + 1; addItems(arr, obj, dirty); } else stage.sync(false);
  } else {
    // Put the old values back first so "undo" can return to them, then apply the edit as one recorded change.
    Object.assign(obj, before);
    if (empty) removeItems(arr, obj, dirty);
    else modifyItems(obj, o => Object.assign(o, after), dirty);
  }
  getSelection().removeAllRanges();
  emit('text-edit-end'); stage.sync(false);
}
function textTool() {
  let target = null;
  return {
    cursor: 'text',
    down(e) {
      const p = stage.toPage(e); const L = layer();
      const hit = [...L.arr].reverse().find(o => o.type === 'text' && (() => { const b = bboxOf(o); return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; })());
      target = hit ? { obj: hit } : { p };
    },
    up() {
      if (!target) return;
      if (target.obj) beginTextEdit(target.obj);
      else {
        const o = S.toolOpts.text;
        beginTextEdit({ id: uid('o'), type: 'text', x: Math.round(target.p.x), y: Math.round(target.p.y - o.fs / 2), w: 360, fs: o.fs, color: o.color, html: '' }, { isNew: true });
      }
      target = null;
    },
    cancel() { target = null; },
  };
}

// ---------- shapes ----------
function shapeTool() {
  let p0 = null, cur = null;
  const make = (p1, constrain) => {
    let dx = p1.x - p0.x, dy = p1.y - p0.y;
    const k = S.toolOpts.shape.kind;
    if (constrain) {
      if (k === 'line' || k === 'arrow') { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), L = Math.hypot(dx, dy); dx = L * Math.cos(a); dy = L * Math.sin(a); }
      else { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m; }
    }
    const o = S.toolOpts.shape;
    return { id: uid('o'), type: 'shape', kind: k, x: Math.min(p0.x, p0.x + dx), y: Math.min(p0.y, p0.y + dy), w: Math.abs(dx), h: Math.abs(dy), fx: dx < 0, fy: dy < 0, color: o.color, sw: o.sw, fill: o.fill };
  };
  return {
    cursor: 'crosshair',
    down(e) { p0 = stage.toPage(e); cur = null; },
    move(e) { if (!p0) return; cur = make(stage.toPage(e), e.shiftKey); stage.requestDraw(); },
    up(e) {
      if (!p0) return; const c = make(stage.toPage(e), e.shiftKey); p0 = null; cur = null; stage.requestDraw();
      if (Math.max(c.w, c.h) * stage.cam.s < 6) return;
      const L = layer(); addItems(L.arr, c, L.dirty); setSelection([{ k: 'obj', it: c, arr: L.arr, dirty: L.dirty }]);
    },
    cancel() { p0 = cur = null; stage.requestDraw(); },
    draw(ctx) {
      if (!cur) return; const { s, x, y } = stage.cam, dpr = window.devicePixelRatio || 1;
      ctx.save(); ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y); drawShapeCanvas(ctx, cur); ctx.restore();
    },
  };
}

// ---------- laser pointer (nothing is saved) ----------
function laserTool() {
  let trail = [], active = false, pos = null;
  const tick = () => { if (trail.length || active) stage.requestDraw(); };
  return {
    cursor: 'none',
    down(e) { active = true; this.move(e); },
    move(e) { pos = stage.localXY(e); trail.push({ ...pos, t: performance.now() }); stage.requestDraw(); },
    hover(e) { pos = stage.localXY(e); stage.requestDraw(); },
    up() { active = false; tick(); }, cancel() { active = false; },
    draw(ctx) {
      const now = performance.now(); trail = trail.filter(t => now - t.t < 800);
      ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = S.toolOpts.laser.color;
      for (let i = 1; i < trail.length; i++) {
        const a = 1 - (now - trail[i].t) / 800; ctx.globalAlpha = Math.max(0, a); ctx.lineWidth = 3 + 7 * a;
        ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
      }
      if (pos) { ctx.globalAlpha = 0.95; ctx.fillStyle = S.toolOpts.laser.color; ctx.shadowColor = S.toolOpts.laser.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(pos.x, pos.y, 8, 0, 7); ctx.fill(); }
      ctx.restore(); tick();
    },
    deactivate() { pos = null; trail = []; },
  };
}

export const tools = {
  select: selectTool(), pen: inkTool('pen'), hl: inkTool('hl'), eraser: eraserTool(), text: textTool(),
  shape: shapeTool(), laser: laserTool(), hand: { cursor: 'grab' }, interact: { cursor: 'default' },
};

// ---------- switching tool / mode ----------
export function setTool(name) {
  if (S.mode === 'edit' && ['pen', 'hl', 'eraser', 'laser'].includes(name) && name !== 'laser') { toast('Pen and highlighter are for annotating. Switch to "Annotate".'); return; }
  finishTextEdit();
  tools[S.tool]?.deactivate?.();
  S.tool = name;
  clearSelection();
  stage.overlay = tools[name].draw ? ctx => tools[name].draw(ctx) : null;
  stage.setInputEnabled(name !== 'interact');
  stage.el.dataset.tool = name; stage.input.style.cursor = tools[name].cursor || 'default';
  stage.requestDraw(); emit('tool');
}
export function setMode(mode) {
  finishTextEdit();
  S.mode = mode; clearSelection();
  stage.world.classList.toggle('mode-edit', mode === 'edit');
  stage.el.dataset.mode = mode;
  if (mode === 'edit' && ['pen', 'hl', 'eraser'].includes(S.tool)) setTool('select');
  else if (mode === 'annotate' && S.tool === 'select') { /* stay */ }
  stage.sync(false); stage.requestDraw(); emit('mode');
}

/** Interact tool: tapping a reveal box / blank shows or hides its answer (remembered per class). */
export function initInteract() {
  stage.world.addEventListener('click', e => {
    if (S.tool !== 'interact' || !S.ink) return;
    const el = e.target.closest?.('.o-reveal'); if (!el) return;
    const reveals = inkPage().reveals; reveals[el.dataset.id] = !reveals[el.dataset.id];
    el.classList.toggle('open', !!reveals[el.dataset.id]); markDirty('ink');
  });
}
