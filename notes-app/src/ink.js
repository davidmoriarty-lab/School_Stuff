// Ink: how pen and highlighter strokes are stored and drawn.
//
// A stroke is DATA, not a picture:
//   { id, tool:'pen'|'hl', color, size, vp:boolean, pts:[x,y,pressure, x,y,pressure, ...] }
// Points are in PAGE coordinates (the page's own pixel grid), so zooming and panning never move or blur
// your writing: the screen just redraws the same points through a different "camera" each frame.

/** Draw one stroke. The canvas transform must already map page coordinates to the screen. */
export function drawStroke(ctx, s) {
  const p = s.pts, n = p.length / 3;
  if (!n) return;
  ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const wOf = i => (s.vp ? s.size * (0.35 + 1.3 * p[i * 3 + 2]) : s.size);

  if (n === 1) { ctx.beginPath(); ctx.arc(p[0], p[1], wOf(0) / 2, 0, Math.PI * 2); ctx.fill(); return; }
  if (n === 2 || !s.vp) {
    // Constant width: one smooth path. Curves are drawn *through the midpoints* between samples,
    // using each sample as a control point; this rounds off the corners of a jittery polyline.
    ctx.lineWidth = s.size; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    if (n === 2) ctx.lineTo(p[3], p[4]);
    else {
      for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(p[i * 3], p[i * 3 + 1], (p[i * 3] + p[i * 3 + 3]) / 2, (p[i * 3 + 1] + p[i * 3 + 4]) / 2);
      ctx.lineTo(p[(n - 1) * 3], p[(n - 1) * 3 + 1]);
    }
    ctx.stroke(); return;
  }
  // Pressure-sensitive pen: draw it in short pieces, each with its own width.
  let sx = p[0], sy = p[1];
  for (let i = 1; i < n; i++) {
    const ex = i === n - 1 ? p[i * 3] : (p[i * 3] + p[i * 3 + 3]) / 2;
    const ey = i === n - 1 ? p[i * 3 + 1] : (p[i * 3 + 1] + p[i * 3 + 4]) / 2;
    ctx.lineWidth = (wOf(i) + wOf(i - 1)) / 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(p[i * 3], p[i * 3 + 1], ex, ey); ctx.stroke();
    sx = ex; sy = ey;
  }
}

export function drawStrokes(ctx, strokes, only) {
  for (const s of strokes) if (!only || s.tool === only) drawStroke(ctx, s);
}

export function strokeBBox(s) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < s.pts.length; i += 3) {
    x0 = Math.min(x0, s.pts[i]); x1 = Math.max(x1, s.pts[i]);
    y0 = Math.min(y0, s.pts[i + 1]); y1 = Math.max(y1, s.pts[i + 1]);
  }
  const r = s.size / 2;
  return { x: x0 - r, y: y0 - r, w: x1 - x0 + 2 * r, h: y1 - y0 + 2 * r };
}

/** Is point (x,y) within distance r of the stroke's polyline? (used by the eraser and by click-to-select) */
export function hitStroke(s, x, y, r) {
  const p = s.pts, n = p.length / 3, rr = r + s.size / 2;
  if (n === 1) return Math.hypot(p[0] - x, p[1] - y) <= rr;
  for (let i = 0; i < n - 1; i++) if (distToSeg(x, y, p[i * 3], p[i * 3 + 1], p[i * 3 + 3], p[i * 3 + 4]) <= rr) return true;
  return false;
}
function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Ray casting: is the point inside the polygon [[x,y],...]? (used by the lasso) */
export function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Drop samples that are closer than minDist to the previous kept one, and round to 0.1 to keep files small. */
export function compactPts(pts, minDist = 0.6) {
  const out = []; let lx = -1e9, ly = -1e9;
  const n = pts.length / 3;
  for (let i = 0; i < n; i++) {
    const x = pts[i * 3], y = pts[i * 3 + 1];
    if (i === 0 || i === n - 1 || Math.hypot(x - lx, y - ly) >= minDist) {
      out.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(pts[i * 3 + 2] * 100) / 100);
      lx = x; ly = y;
    }
  }
  return out;
}

/** Move/scale all points of a stroke. */
export function transformStroke(s, orig, fn) {
  for (let i = 0; i < orig.length; i += 3) { const [x, y] = fn(orig[i], orig[i + 1]); s.pts[i] = x; s.pts[i + 1] = y; }
}

/** Draw a shape annotation onto a canvas (used for live preview while dragging, and for lightweight thumbnails). */
export function drawShapeCanvas(ctx, o) {
  ctx.save(); ctx.strokeStyle = o.color; ctx.lineWidth = o.sw; ctx.lineCap = ctx.lineJoin = 'round';
  const { x, y, w, h } = o;
  if (o.kind === 'rect') { if (o.fill) { ctx.fillStyle = o.fill; ctx.fillRect(x, y, w, h); } ctx.strokeRect(x, y, w, h); }
  else if (o.kind === 'ellipse') {
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); } ctx.stroke();
  } else {
    const [x1, y1, x2, y2] = lineEnds(o);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    if (o.kind === 'arrow') {
      const a = Math.atan2(y2 - y1, x2 - x1), L = 6 * o.sw + 8;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45));
      ctx.moveTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)); ctx.stroke();
    }
  }
  ctx.restore();
}
/** Line endpoints in page coordinates. fx/fy say whether the line runs right-to-left / bottom-to-top. */
export function lineEnds(o) {
  return [o.x + (o.fx ? o.w : 0), o.y + (o.fy ? o.h : 0), o.x + (o.fx ? 0 : o.w), o.y + (o.fy ? 0 : o.h)];
}
