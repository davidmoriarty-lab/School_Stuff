/* overlap-lib.js: the geometry checker that runs inside the page. For every <svg class="mg-svg"> it reports
 *   - text that overlaps other text
 *   - lines or outlines that pass through text
 *   - two shapes that partly overlap, or lines that cross each other or cut through a filled shape (touching at an end is fine; one shape fully inside another is fine)
 *   - anything drawn outside the picture area
 * Elements (or a parent <g>) with data-ok="shape" skip the shape-vs-shape test; data-ok="text" skips the line-through-text test.
 * Exported as a string so Playwright can inject it. */
module.exports = `(function () {
  const SHAPES = 'rect,circle,ellipse,line,path,polyline,polygon';
  const okFlag = (el, what) => { for (let e = el; e && e.nodeType === 1 && e.tagName.toLowerCase() !== 'svg'; e = e.parentNode) { const v = e.getAttribute && e.getAttribute('data-ok'); if (v && (v === 'all' || v.split(' ').includes(what))) return true; } return false; };
  function describe(el) { if (el.tagName.toLowerCase() === 'text') return 'text "' + el.textContent.trim().slice(0, 30) + '"'; const g = (n) => el.getAttribute(n); return el.tagName.toLowerCase() + ' ' + ['x', 'y', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'width', 'height'].filter(g).map((n) => n + '=' + g(n)).join(' '); }
  function check(svg) {
    const issues = [], vb = svg.viewBox.baseVal, sr = svg.getBoundingClientRect(); if (!sr.width) return issues;
    const sc = sr.width / vb.width, name = svg.getAttribute('aria-label') || 'diagram';
    const bbox = (el) => { const r = el.getBoundingClientRect(); return { l: (r.left - sr.left) / sc, t: (r.top - sr.top) / sc, r: (r.right - sr.left) / sc, b: (r.bottom - sr.top) / sc }; };
    const inBox = (p, b) => p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b;
    const texts = Array.from(svg.querySelectorAll('text')).map((el) => { const b = bbox(el); const w = b.r - b.l, h = b.b - b.t; return { el, b, s: { l: b.l + w * 0.03, r: b.r - w * 0.03, t: b.t + h * 0.2, b: b.b - h * 0.18 } }; });
    const shapes = Array.from(svg.querySelectorAll(SHAPES)).filter((el) => !el.closest('defs,marker')).map((el) => {
      const cs = getComputedStyle(el), filled = el.tagName.toLowerCase() !== 'line' && cs.fill !== 'none' && cs.fillOpacity !== '0', stroked = cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0;
      let len = 0; try { len = el.getTotalLength(); } catch (e) { /* ignore */ }
      const ctm = el.getCTM(), root = svg.getCTM(), toSvg = root.inverse().multiply(ctm);
      const n = Math.max(2, Math.min(500, Math.ceil(len / 2))), pts = [];
      for (let i = 0; i <= n; i++) { const p = el.getPointAtLength(len * i / n); const q = new DOMPoint(p.x, p.y).matrixTransform(toSvg); pts.push({ x: q.x, y: q.y, lx: p.x, ly: p.y }); }
      const closed = ['rect', 'circle', 'ellipse', 'polygon'].includes(el.tagName.toLowerCase()) || /z\\s*$/i.test(el.getAttribute('d') || '');
      const sw = parseFloat(cs.strokeWidth) || 0;
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      return { el, filled, stroked, pts, closed, inv: toSvg.inverse(), sw, box: { l: Math.min.apply(null, xs) - sw, r: Math.max.apply(null, xs) + sw, t: Math.min.apply(null, ys) - sw, b: Math.max.apply(null, ys) + sw }, ends: closed ? [] : [pts[0], pts[pts.length - 1]] };
    });
    // 1. text against text
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].s, b = texts[j].s;
      if (okFlag(texts[i].el, 'textpair') && okFlag(texts[j].el, 'textpair')) continue;
      const ow = Math.min(a.r, b.r) - Math.max(a.l, b.l), oh = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ow > 1 && oh > 1) issues.push(name + ': text overlaps text: ' + describe(texts[i].el) + ' and ' + describe(texts[j].el));
    }
    // 2. outlines through text
    texts.forEach((t) => shapes.forEach((s) => {
      if (okFlag(s.el, 'text') || okFlag(t.el, 'text')) return;
      if (s.box.r < t.s.l || s.box.l > t.s.r || s.box.b < t.s.t || s.box.t > t.s.b) return;
      const hit = s.pts.some((p) => inBox(p, t.s));
      const covers = s.filled && !s.stroked && s.pts.every((p) => inBox(p, t.s));                  // a small filled blob sitting on the text
      if (hit || covers) issues.push(name + ': ' + describe(s.el) + ' runs through ' + describe(t.el));
    }));
    // 3. shapes against shapes
    const state = (p, B) => {                                    // is point p inside, outside or on the edge of shape B?
      const q = new DOMPoint(p.x, p.y).matrixTransform(B.inv);
      const onStroke = B.stroked && B.el.isPointInStroke(q), inFill = B.filled && B.el.isPointInFill(q);
      return onStroke ? 'edge' : inFill ? 'in' : 'out';
    };
    const near = (p, list, d) => list.some((e) => Math.hypot(p.x - e.x, p.y - e.y) < d);
    const seen = new Set();
    for (let i = 0; i < shapes.length; i++) for (let j = 0; j < shapes.length; j++) {
      if (i === j) continue; const A = shapes[i], B = shapes[j];
      if (okFlag(A.el, 'shape') || okFlag(B.el, 'shape')) continue;
      if (A.box.r < B.box.l || A.box.l > B.box.r || A.box.b < B.box.t || A.box.t > B.box.b) continue;
      let inn = 0, out = 0, edge = 0;
      A.pts.forEach((p) => { if (near(p, A.ends, 5) || near(p, B.ends, 5)) return; const s = state(p, B); if (s === 'in') inn++; else if (s === 'out') out++; else edge++; });
      const bad = (B.filled && inn > 1 && out > 1) || (edge > 1 && !(A.filled && !A.stroked) && !(B.filled && !B.stroked));
      // the outline of A lying on the outline of B is a crossing (or a shared edge); a line ending on a box edge is excluded above
      const key = Math.min(i, j) + '-' + Math.max(i, j);
      if (bad && !seen.has(key)) { seen.add(key); issues.push(name + ': ' + describe(A.el) + ' overlaps ' + describe(B.el)); }
    }
    // 4. inside the drawing area
    texts.forEach((t) => { if (t.b.l < -0.5 || t.b.t < -0.5 || t.b.r > vb.width + 0.5 || t.b.b > vb.height + 0.5) issues.push(name + ': ' + describe(t.el) + ' runs outside the picture'); });
    shapes.forEach((s) => { if (okFlag(s.el, 'bounds')) return; if (s.box.l < -2 || s.box.t < -2 || s.box.r > vb.width + 2 || s.box.b > vb.height + 2) issues.push(name + ': ' + describe(s.el) + ' runs outside the picture'); });
    return Array.from(new Set(issues));
  }
  return Array.from(document.querySelectorAll('svg.mg-svg')).flatMap(check);
})()`;
