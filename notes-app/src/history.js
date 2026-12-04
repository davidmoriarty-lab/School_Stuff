// Undo / redo.
//
// Every change is recorded as a pair of functions {undo, redo}. Instead of storing "what the whole page
// looked like" (heavy), we store only what changed: which items were added, removed, or edited (before/after).
import { S, markDirty, goToPage } from './state.js';
import { deepClone, emit } from './util.js';

const undoStack = [], redoStack = [];
let collecting = null;   // when grouping several operations into a single undo step

const clean = o => JSON.parse(JSON.stringify(o, (k, v) => (k[0] === '_' ? undefined : v)));

export const hist = {
  clear() { undoStack.length = 0; redoStack.length = 0; emit('history'); },
  canUndo: () => undoStack.length > 0,
  canRedo: () => redoStack.length > 0,
  push(entry) {
    entry.pageId ??= S.note?.pages[S.pageIndex]?.id;
    if (collecting) { collecting.push(entry); return; }
    undoStack.push(entry); if (undoStack.length > 200) undoStack.shift();
    redoStack.length = 0; emit('history');
  },
  /** Run fn; all operations it records become ONE undo step. */
  group(fn) {
    const prev = collecting; collecting = [];
    try { fn(); } finally {
      const list = collecting; collecting = prev;
      if (list.length) this.push({ pageId: list[0].pageId, undo: () => [...list].reverse().forEach(e => e.undo()), redo: () => list.forEach(e => e.redo()) });
    }
  },
  undo() { step(undoStack, redoStack, 'undo'); },
  redo() { step(redoStack, undoStack, 'redo'); },
};

function step(from, to, which) {
  const e = from.pop(); if (!e) return;
  const idx = S.note.pages.findIndex(p => p.id === e.pageId);
  if (idx >= 0 && idx !== S.pageIndex) goToPage(idx);
  e[which]();
  to.push(e);
  emit('content'); emit('ink'); emit('selection-invalid'); emit('history');
}

// ---- recording helpers. `dirty` says which file the change belongs to: 'note' (shared) or 'ink' (class) ----

/** Add items to an array (strokes or objects). */
export function addItems(arr, items, dirty) {
  items = [].concat(items);
  items.forEach(it => arr.push(it));
  markDirty(dirty);
  hist.push({
    undo() { for (const it of items) { const i = arr.indexOf(it); if (i >= 0) arr.splice(i, 1); } markDirty(dirty); },
    redo() { items.forEach(it => arr.push(it)); markDirty(dirty); },
  });
  emit('content'); emit('ink');
}

/** Remove items, remembering their positions so undo puts them back where they were. */
export function removeItems(arr, items, dirty) {
  const removed = [].concat(items).map(it => ({ it, i: arr.indexOf(it) })).filter(r => r.i >= 0).sort((a, b) => a.i - b.i);
  if (!removed.length) return;
  for (const r of [...removed].reverse()) arr.splice(r.i, 1);
  recordRemoved(arr, removed, dirty);
  emit('content'); emit('ink');
}
/** For tools (eraser) that already removed items live and only need the history entry. */
export function recordRemoved(arr, removed, dirty) {
  markDirty(dirty);
  hist.push({
    undo() { for (const r of removed) arr.splice(Math.min(r.i, arr.length), 0, r.it); markDirty(dirty); },
    redo() { for (const r of removed) { const i = arr.indexOf(r.it); if (i >= 0) arr.splice(i, 1); } markDirty(dirty); },
  });
}

/** Snapshot items now; call .commit() after you have changed them to record one undo step. */
export function beginModify(items, dirty) {
  items = [].concat(items);
  const before = items.map(clean);
  return {
    commit() {
      const after = items.map(clean);
      if (JSON.stringify(before) === JSON.stringify(after)) return false;
      const apply = snaps => () => {
        items.forEach((it, i) => { for (const k of Object.keys(it)) if (k[0] !== '_') delete it[k]; Object.assign(it, deepClone(snaps[i])); it._rev = (it._rev || 0) + 1; });
        markDirty(dirty);
      };
      markDirty(dirty);
      items.forEach(it => { it._rev = (it._rev || 0) + 1; });
      hist.push({ undo: apply(before), redo: apply(after) });
      emit('content'); emit('ink');
      return true;
    },
  };
}
/** Convenience: change items with fn and record it. */
export function modifyItems(items, fn, dirty) {
  items = [].concat(items);
  const m = beginModify(items, dirty);
  items.forEach(fn);
  return m.commit();
}

/** Move items to the front/back of their array (stacking order). */
export function reorderItems(arr, items, toFront, dirty) {
  items = [].concat(items);
  const before = [...arr];
  const keep = arr.filter(x => !items.includes(x));
  const after = toFront ? [...keep, ...items] : [...items, ...keep];
  const set = list => () => { arr.splice(0, arr.length, ...list); markDirty(dirty); };
  set(after)();
  hist.push({ undo: set(before), redo: set(after) });
  emit('content');
}
