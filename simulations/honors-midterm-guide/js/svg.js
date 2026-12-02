/* svg.js: a small drawing library for the diagrams, so every picture is built the same way and can be checked by tests/overlap.test.js.
 *
 *   const b = SV.make(640, 300, { title: 'Short title', desc: 'What the picture shows' });   // 640 x 300 drawing area
 *   b.rect(x, y, w, h, { fill, stroke, sw, rx, dash })
 *   b.circle(cx, cy, r, o)   b.ellipse(cx, cy, rx, ry, o)   b.line(x1, y1, x2, y2, { arrow: 'end'|'start'|'both', stroke, sw, dash })
 *   b.path(d, o)   b.poly(points, o)    (points = [[x,y], ...]; o.close = true makes a polygon)
 *   b.text(x, y, 'Ca^{2+} and H_{2}O', { size, anchor: 'start'|'middle'|'end', weight, fill, rot })     x,y = baseline point
 *   b.box(x, y, w, h, 'label', o)   a rectangle with a centered label; warns in the console if the label does not fit
 *   b.group(inner, { ok: 'shape' })  wraps drawing in <g>; ok='shape' lets shapes inside overlap each other on purpose
 *   b.html()  -> the <svg> string (what a diagram block's  svg  function returns)
 *
 * Text markup:  H_{2}O  gives a subscript,  Ca^{2+}  a superscript.  Plain text only otherwise (no HTML).
 * Measure before you place:  SV.tw('some label', 14)  = the width in px that label will take at that font size.
 * Colors: SV.C.ink, SV.C.muted, SV.C.accent, SV.C.g (blue), SV.C.f (teal), SV.C.k (amber), SV.C.n (pink), SV.C.line, SV.C.panel, SV.C.panel2,
 *         plus particles: SV.C.p (proton red), SV.C.nn (neutron grey), SV.C.e (electron blue).  All follow the light and dark theme.
 *
 * Rules the overlap test enforces: no text over text, no line or outline running through text, no two shapes partly overlapping,
 * no lines crossing each other, nothing outside the drawing area. A shape that fully contains another is fine (a label inside a box).
 * To allow something on purpose (grid lines behind a graph, electrons sitting on an orbit), put it in b.group(..., {ok:'shape'}). */
(function (root) {
  'use strict';
  let uid = 0;
  const C = {
    ink: 'var(--ink)', muted: 'var(--muted)', accent: 'var(--accent)', g: 'var(--g)', f: 'var(--f)', k: 'var(--k)', n: 'var(--n)',
    line: 'var(--line)', panel: 'var(--panel)', panel2: 'var(--panel2)', good: 'var(--good)', bad: 'var(--bad)',
    p: '#e0483e', nn: '#8d96a6', e: '#3d7fe0', none: 'none'
  };
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  let ctx = null;
  const num = (v) => (Math.round(v * 100) / 100);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* parse H_{2}O / Ca^{2+} into [{t, off, scale}] */
  function tokens(str) {
    const out = []; const re = /([_^])\{([^}]*)\}/g; let last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push({ t: str.slice(last, m.index), off: 0, sc: 1 });
      out.push({ t: m[2], off: m[1] === '_' ? 0.28 : -0.42, sc: 0.72 }); last = re.lastIndex;
    }
    if (last < str.length) out.push({ t: str.slice(last), off: 0, sc: 1 });
    return out;
  }
  function tw(str, size, weight) {
    size = size || 14;
    let total = 0;
    tokens(String(str)).forEach((tk) => {
      const s = size * tk.sc;
      if (typeof document !== 'undefined') {
        if (!ctx) { const cv = document.createElement('canvas'); ctx = cv.getContext('2d'); }
        ctx.font = (weight || 400) + ' ' + s + 'px ' + FONT; total += ctx.measureText(tk.t).width;
      } else total += tk.t.length * s * 0.56;
    });
    return total;
  }

  function make(w, h, opts) {
    opts = opts || {};
    const id = 'sv' + (++uid), markers = {}, parts = [];
    const style = (o) => {
      let s = '';
      if (o.fill !== undefined) s += ' fill="' + o.fill + '"';
      if (o.stroke !== undefined) s += ' stroke="' + o.stroke + '"';
      if (o.sw !== undefined) s += ' stroke-width="' + o.sw + '"';
      if (o.dash) s += ' stroke-dasharray="' + o.dash + '"';
      if (o.op !== undefined) s += ' opacity="' + o.op + '"';
      if (o.cap) s += ' stroke-linecap="' + o.cap + '"';
      if (o.ok) s += ' data-ok="' + o.ok + '"';
      return s;
    };
    const marker = (color) => {
      const key = color.replace(/[^a-z0-9]/gi, '');
      if (!markers[key]) markers[key] = '<marker id="' + id + '-' + key + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0.5 0.5 L9 5 L0.5 9.5 z" fill="' + color + '"/></marker>';
      return 'url(#' + id + '-' + key + ')';
    };
    const b = {
      w, h, id,
      raw(s) { parts.push(s); return b; },
      rect(x, y, ww, hh, o) { o = Object.assign({ fill: 'none', stroke: C.ink, sw: 1.5 }, o); parts.push('<rect x="' + num(x) + '" y="' + num(y) + '" width="' + num(ww) + '" height="' + num(hh) + '"' + (o.rx ? ' rx="' + o.rx + '"' : '') + style(o) + '/>'); return b; },
      circle(cx, cy, r, o) { o = Object.assign({ fill: 'none', stroke: C.ink, sw: 1.5 }, o); parts.push('<circle cx="' + num(cx) + '" cy="' + num(cy) + '" r="' + num(r) + '"' + style(o) + '/>'); return b; },
      ellipse(cx, cy, rx, ry, o) { o = Object.assign({ fill: 'none', stroke: C.ink, sw: 1.5 }, o); parts.push('<ellipse cx="' + num(cx) + '" cy="' + num(cy) + '" rx="' + num(rx) + '" ry="' + num(ry) + '"' + style(o) + '/>'); return b; },
      line(x1, y1, x2, y2, o) {
        o = Object.assign({ stroke: C.ink, sw: 1.5 }, o); let m = '';
        if (o.arrow === 'end' || o.arrow === 'both') m += ' marker-end="' + marker(o.stroke) + '"';
        if (o.arrow === 'start' || o.arrow === 'both') m += ' marker-start="' + marker(o.stroke) + '"';
        parts.push('<line x1="' + num(x1) + '" y1="' + num(y1) + '" x2="' + num(x2) + '" y2="' + num(y2) + '"' + style(o) + m + '/>'); return b;
      },
      path(d, o) {
        o = Object.assign({ fill: 'none', stroke: C.ink, sw: 1.5 }, o); let m = '';
        if (o.arrow === 'end' || o.arrow === 'both') m += ' marker-end="' + marker(o.stroke) + '"';
        if (o.arrow === 'start' || o.arrow === 'both') m += ' marker-start="' + marker(o.stroke) + '"';
        parts.push('<path d="' + d + '"' + style(o) + m + '/>'); return b;
      },
      poly(points, o) {
        o = Object.assign({ fill: 'none', stroke: C.ink, sw: 1.5 }, o);
        parts.push('<' + (o.close ? 'polygon' : 'polyline') + ' points="' + points.map((p) => num(p[0]) + ',' + num(p[1])).join(' ') + '"' + style(o) + '/>'); return b;
      },
      text(x, y, str, o) {
        o = Object.assign({ size: 14, anchor: 'middle', fill: C.ink, weight: 400 }, o);
        let off = 0, inner = '';
        tokens(String(str)).forEach((tk) => {
          const e = esc(tk.t);
          if (tk.off === 0 && tk.sc === 1 && off === 0) inner += e;
          else { inner += '<tspan dy="' + num((tk.off - off) * o.size) + '" font-size="' + num(o.size * tk.sc) + '">' + e + '</tspan>'; off = tk.off; }
        });
        // a trailing shifted token needs no reset; a plain token after a shifted one is wrapped above with dy back to 0
        parts.push('<text x="' + num(x) + '" y="' + num(y) + '" text-anchor="' + o.anchor + '" font-size="' + o.size + '" font-weight="' + o.weight + '" fill="' + o.fill + '"' +
          (o.italic ? ' font-style="italic"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + num(x) + ' ' + num(y) + ')"' : '') + (o.ok ? ' data-ok="' + o.ok + '"' : '') + '>' + inner + '</text>');
        return b;
      },
      box(x, y, ww, hh, label, o) {
        o = Object.assign({ fill: C.panel2, stroke: C.ink, sw: 1.5, rx: 6, size: 14, tc: C.ink, weight: 600 }, o);
        const lines = String(label).split('\n'), need = Math.max.apply(null, lines.map((l) => tw(l, o.size, o.weight))) + 12;
        if (need > ww + 0.5 && typeof console !== 'undefined') console.warn('MG-DIAGRAM: label "' + label + '" needs ' + Math.ceil(need) + 'px but the box is ' + ww + 'px wide');
        b.rect(x, y, ww, hh, { fill: o.fill, stroke: o.stroke, sw: o.sw, rx: o.rx, dash: o.dash, ok: o.ok });
        const lh = o.size * 1.25, top = y + hh / 2 - (lines.length - 1) * lh / 2 + o.size * 0.35;
        lines.forEach((l, i) => b.text(x + ww / 2, top + i * lh, l, { size: o.size, fill: o.tc, weight: o.weight }));
        return b;
      },
      group(inner, o) { o = o || {}; parts.push('<g' + (o.ok ? ' data-ok="' + o.ok + '"' : '') + (o.op !== undefined ? ' opacity="' + o.op + '"' : '') + '>' + (typeof inner === 'function' ? (function () { const keep = parts.length; inner(b); const s = parts.splice(keep).join(''); return s; })() : inner) + '</g>'); return b; },
      html() {
        const t = opts.title ? '<title>' + esc(opts.title) + '</title>' : '', d = opts.desc ? '<desc>' + esc(opts.desc) + '</desc>' : '';
        return '<svg class="mg-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" role="img"' + (opts.title ? ' aria-label="' + esc(opts.title) + '"' : '') +
          ' font-family=\'' + FONT + '\' style="max-width:' + (opts.maxw || w) + 'px"><defs>' + Object.keys(markers).map((k) => markers[k]).join('') + '</defs>' + t + d + parts.join('') + '</svg>';
      }
    };
    return b;
  }

  root.SV = { make, tw, C, FONT };
})(typeof window !== 'undefined' ? window : globalThis);
