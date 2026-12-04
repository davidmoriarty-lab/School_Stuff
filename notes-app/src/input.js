// Input routing: decides what a pointer (pen, finger, mouse) means.
//
//   pen                     -> the active tool (draw, erase, ...)
//   mouse                   -> the active tool; middle button or Space+drag pans; wheel pans; Ctrl+wheel zooms
//   one finger              -> draws if no pen has ever been seen (touchscreen laptop), otherwise pans
//   two fingers             -> ALWAYS pinch-zoom + pan, and any half-drawn stroke is thrown away
//   a pen is touching       -> finger touches are ignored (palm rejection)
import { stage } from './stage.js';
import { S, curPage } from './state.js';
import { tools } from './tools.js';

let spaceDown = false;
export const setSpace = v => { spaceDown = v; stage.el.classList.toggle('space-pan', v); };

export function initInput() {
  const el = stage.el;
  const pts = new Map();            // active pointers: id -> {x, y, type}
  let mode = null;                  // 'tool' | 'pan' | 'pinch' | null
  let activeTool = null, pinch = null, pan = null, lastTap = { t: 0, x: 0, y: 0 };

  const touches = () => [...pts.values()].filter(p => p.type === 'touch');
  const penDown = () => [...pts.values()].some(p => p.type === 'pen');
  const touchPans = e => e.pointerType === 'touch' && (S.settings.touchMode === 'pan' || (S.settings.touchMode === 'auto' && S.penSeen));

  function startPinch() {
    const [a, b] = touches();
    const c = stage.localXY({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
    const cam = { ...stage.cam };
    pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam, anchor: { x: (c.x - cam.x) / cam.s, y: (c.y - cam.y) / cam.s } };
    if (mode === 'tool') activeTool?.cancel?.();
    mode = 'pinch';
  }

  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') S.penSeen = true;
    if (e.pointerType === 'touch' && penDown()) return;                 // palm rejection
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (e.pointerType === 'touch' && touches().length === 2) { startPinch(); return; }
    if (e.target !== stage.input) return;                                // Interact mode / text editing: let the page handle it
    e.preventDefault();
    stage.input.setPointerCapture(e.pointerId);
    if (e.button === 1 || spaceDown || S.tool === 'hand' || touchPans(e)) {
      mode = 'pan'; pan = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 5) return;
    activeTool = (e.pointerType === 'pen' && e.button === 5) ? tools.eraser : tools[S.tool];   // pen's eraser end/button
    mode = 'tool'; activeTool.down?.(e);
  });

  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (mode === 'pinch' && p?.type === 'touch') {
      const [a, b] = touches(); if (!b) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const c = stage.localXY({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
      const s = Math.min(8, Math.max(0.1, pinch.cam.s * d / pinch.d0));
      stage.cam.s = s; stage.cam.x = c.x - pinch.anchor.x * s; stage.cam.y = c.y - pinch.anchor.y * s;
      stage.apply(); return;
    }
    if (!p) { if (e.target === stage.input) tools[S.tool].hover?.(e); return; }
    if (mode === 'pan') { stage.panBy(e.clientX - pan.x, e.clientY - pan.y); pan.x = e.clientX; pan.y = e.clientY; }
    else if (mode === 'tool') activeTool.move?.(e);
  });

  const end = e => {
    const p = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (!p) return;
    if (mode === 'pinch') { if (touches().length < 2) mode = null; return; }
    if (mode === 'pan') {
      mode = null;
      // double-tap with one finger = jump between "fit page" and "100%"
      const now = performance.now();
      if (Math.hypot(e.clientX - pan.sx, e.clientY - pan.sy) < 8 && now - pan.t < 300) {
        if (now - lastTap.t < 400 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
          if (stage.isFit()) { const c = stage.localXY(e); stage.zoomAt(c.x, c.y, 1 / stage.cam.s * 1.2); } else stage.fit();
          lastTap.t = 0;
        } else lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      return;
    }
    if (mode === 'tool') { mode = null; (e.type === 'pointercancel' ? activeTool.cancel : activeTool.up)?.call(activeTool, e); }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  el.addEventListener('wheel', e => {
    if (e.target.closest?.('.modal')) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1;
    if (e.ctrlKey || e.metaKey) {            // trackpad pinch arrives as ctrl+wheel
      const c = stage.localXY(e); stage.zoomAt(c.x, c.y, Math.exp(-e.deltaY * k * 0.01));
    } else if (e.shiftKey) stage.panBy(-e.deltaY * k, 0);
    else stage.panBy(-e.deltaX * k, -e.deltaY * k);
  }, { passive: false });

  el.addEventListener('contextmenu', e => e.preventDefault());
}
