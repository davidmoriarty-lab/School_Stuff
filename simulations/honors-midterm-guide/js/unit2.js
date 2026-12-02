/* unit2.js: Unit 2, Atomic history, structure, isotopes, average atomic mass and density.
 * Built from helpers (text + drawing), diagrams, widgets, and then the six topics at the bottom of the file. */
(function () {
  'use strict';
  const C = SV.C, tw = SV.tw;
  const P = 'p<sup>+</sup>', N = 'n<sup>0</sup>', E = 'e<sup>−</sup>';
  const TOL = 0.012;

  MG.addStyle('.nsym{display:inline-flex;align-items:center;font-weight:700;font-size:1.25em;vertical-align:middle}' +
    '.nsym .nsc{display:inline-flex;flex-direction:column;font-size:.62em;line-height:1.1;text-align:right;margin-right:.12em}' +
    '.nsym .nch{align-self:flex-start;font-size:.62em;margin-left:.08em}' +
    '.u2in{width:4.2rem;padding:.25rem .35rem;border:1.5px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink)}' +
    '.u2in.wide{width:8rem}.u2in.ok{border-color:var(--good);background:rgba(40,160,90,.12)}.u2in.bad{border-color:var(--bad);background:rgba(220,60,60,.12)}' +
    '.u2tab td,.u2tab th{white-space:nowrap}.u2sw{display:inline-block;width:.8em;height:.8em;border-radius:2px;margin-right:.3em;vertical-align:baseline}');

  /* ---------- small text helpers ---------- */
  const el = (sym) => MGE.bySym[sym];
  const sgn = (c) => (c > 0 ? '+' + c : c < 0 ? '−' + (-c) : '0');          // +2, −1, 0
  const chargeSup = (c) => (c === 0 ? '' : (Math.abs(c) === 1 ? '' : Math.abs(c)) + (c > 0 ? '+' : '−'));
  /* nuclear symbol with the mass number over the atomic number: nuc('Mg', 24, 12, 2) */
  function nuc(sym, A, Z, c) {
    return '<span class="nsym"><span class="nsc"><span>' + A + '</span><span>' + Z + '</span></span><span>' + sym + '</span>' +
      (c ? '<span class="nch">' + chargeSup(c) + '</span>' : '') + '</span>';
  }
  const hyph = (sym, A) => el(sym).name + '-' + A;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /* the particle counts of a species */
  const parts = (Z, A, c) => ({ p: Z, n: A - Z, e: Z - c });
  /* nearest periodic-table element to an average mass (Z 1..56) */
  function nearest(m) { let best = null; MGE.list.forEach((e) => { if (!best || Math.abs(e.mass - m) < Math.abs(best.mass - m)) best = e; }); return best; }
  const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const fx = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);

  /* ---------- drawing helpers ---------- */
  /* concentric shells with electrons (on purpose they sit on the rings, so the group is marked ok) */
  function shellsDraw(b, cx, cy, shells, r0, step, er) {
    b.group((g) => {
      shells.forEach((n, i) => {
        const r = r0 + i * step;
        g.circle(cx, cy, r, { stroke: C.line, sw: 1.2 });
        for (let k = 0; k < n; k++) {
          const a = -Math.PI / 2 + (k + (i % 2 ? 0.5 : 0)) * 2 * Math.PI / n + i * 0.35;
          g.circle(cx + r * Math.cos(a), cy + r * Math.sin(a), er || 4.5, { fill: C.e, stroke: C.none });
        }
      });
    }, { ok: 'shape' });
  }
  /* a nucleus drawn as a packed cluster of protons (red) and neutrons (grey) */
  function cluster(b, cx, cy, p, n, rr, c) {
    const tot = p + n, seq = []; let pi = 0, ni = 0;
    for (let k = 0; k < tot; k++) { if (pi < p && (ni >= n || pi / p <= ni / n)) { seq.push('p'); pi++; } else { seq.push('n'); ni++; } }
    const ga = 137.508 * Math.PI / 180;
    seq.forEach((t, k) => {
      const r = c * Math.sqrt(k + 0.5), a = k * ga;
      b.circle(cx + r * Math.cos(a), cy + r * Math.sin(a), rr, { fill: t === 'p' ? C.p : C.nn, stroke: C.ink, sw: 0.6 });
    });
    return c * Math.sqrt(tot) + rr;
  }
  const dot = (b, x, y, color, r) => b.circle(x, y, r || 5, { fill: color, stroke: C.ink, sw: 0.6 });

  /* =============================== DIAGRAMS =============================== */
  function dgTimeline() {
    const W = 720, H = 262, b = SV.make(W, H, { title: 'Timeline of atomic models', desc: 'Seven milestones from Democritus to Chadwick' });
    const ev = [
      ['Democritus', 'c. 400 BCE', 'Matter is made of', 'tiny "atomos" pieces'],
      ['Dalton', '1803', 'Atoms are solid,', 'indivisible spheres'],
      ['Thomson', '1897', 'Finds the electron;', '"plum pudding" atom'],
      ['Rutherford', '1911', 'Tiny, dense, positive', 'nucleus (gold foil)'],
      ['Bohr', '1913', 'Electrons in fixed', 'energy-level orbits'],
      ['Schrödinger', '1926', 'Electron cloud:', 'orbitals (probability)'],
      ['Chadwick', '1932', 'Finds the neutron', 'in the nucleus']
    ];
    const axisY = 128, x0 = 84, dx = 92;
    const xs = [24].concat(ev.map((e, i) => x0 + i * dx), [W - 24]);
    xs.slice(0, -1).forEach((x, i) => b.line(i === 0 ? x : x + 8, axisY, i === xs.length - 2 ? xs[i + 1] : xs[i + 1] - 8, axisY, { stroke: C.line, sw: 3 }));
    ev.forEach((e, i) => {
      const x = x0 + i * dx, up = i % 2 === 0, col = [C.muted, C.g, C.f, C.p, C.e, C.n, C.k][i];
      b.circle(x, axisY, 8, { fill: col, stroke: C.ink, sw: 1.2 });
      const wd = Math.max(tw(e[2], 12.5), tw(e[3], 12.5), tw(e[0], 15, 700)), cx = Math.min(Math.max(x, 8 + wd / 2), W - 8 - wd / 2);
      if (up) {
        b.line(x, axisY - 8, x, 96, { stroke: C.line, sw: 1.5 });
        b.text(cx, 36, e[0], { size: 15, weight: 700 }); b.text(cx, 53, e[1], { size: 13, fill: C.muted });
        b.text(cx, 70, e[2], { size: 12.5 }); b.text(cx, 86, e[3], { size: 12.5 });
      } else {
        b.line(x, axisY + 8, x, 160, { stroke: C.line, sw: 1.5 });
        b.text(cx, 184, e[0], { size: 15, weight: 700 }); b.text(cx, 201, e[1], { size: 13, fill: C.muted });
        b.text(cx, 218, e[2], { size: 12.5 }); b.text(cx, 234, e[3], { size: 12.5 });
      }
    });
    return b.html();
  }

  function dgGoldFoil() {
    const W = 720, H = 350, b = SV.make(W, H, { title: 'Gold foil experiment', desc: 'Alpha particles fired at gold foil: most pass straight through, a few bend, very few bounce back' });
    b.box(24, 104, 106, 170, 'alpha (α)\nsource', { size: 14 });
    b.rect(300, 62, 16, 260, { fill: C.k, stroke: C.ink, sw: 1.5, op: 0.55 });
    b.rect(560, 40, 14, 282, { fill: C.panel2, stroke: C.ink, sw: 1.5 });
    const ys = [118, 148, 178, 206, 232, 262];
    ys.forEach((y) => b.line(130, y, 300, y, { stroke: C.g, sw: 2, arrow: ys.indexOf(y) === 0 ? 'end' : 'end' }));
    b.line(300, 118, 240, 70, { stroke: C.bad, sw: 2, arrow: 'end' });
    b.line(316, 148, 560, 60, { stroke: C.n, sw: 2, arrow: 'end' });
    b.line(316, 178, 560, 150, { stroke: C.k, sw: 2, arrow: 'end' });
    b.line(316, 206, 560, 206, { stroke: C.f, sw: 2, arrow: 'end' });
    b.line(316, 232, 560, 232, { stroke: C.f, sw: 2, arrow: 'end' });
    b.line(316, 262, 560, 298, { stroke: C.k, sw: 2, arrow: 'end' });
    b.text(240, 56, 'bounces back (rare!)', { size: 13, fill: C.bad, weight: 700 });
    b.text(584, 64, 'large angle', { size: 13, anchor: 'start', fill: C.n, weight: 700 });
    b.text(584, 154, 'small bend', { size: 13, anchor: 'start', fill: C.k, weight: 700 });
    b.text(584, 224, 'straight through', { size: 13, anchor: 'start', fill: C.f, weight: 700 });
    b.text(584, 238, '(about 99.99%)', { size: 12, anchor: 'start', fill: C.muted });
    b.text(584, 302, 'small bend', { size: 13, anchor: 'start', fill: C.k, weight: 700 });
    b.text(308, 340, 'thin gold foil', { size: 13 });
    b.text(567, 340, 'detector screen', { size: 13 });
    b.text(77, 296, 'narrow beam', { size: 13, fill: C.muted }); b.text(77, 313, 'of α particles', { size: 13, fill: C.muted });
    return b.html();
  }

  function dgModels() {
    const W = 720, H = 236, b = SV.make(W, H, { title: 'Five models of the atom', desc: 'Dalton, Thomson, Rutherford, Bohr and the quantum (electron cloud) model' });
    const cx = (i) => 76 + i * 142, cy = 62;
    const info = [
      ['Dalton', '1803', 'solid sphere,', 'no parts inside', '(billiard ball)'],
      ['Thomson', '1897', '+ "pudding" with', 'e⁻ stuck in it', '(plum pudding)'],
      ['Rutherford', '1911', 'tiny dense nucleus,', 'e⁻ far outside', '(nuclear atom)'],
      ['Bohr', '1913', 'e⁻ on fixed orbits', 'around the nucleus', '(planetary)'],
      ['Quantum', '1926', 'e⁻ cloud: orbitals =', 'likely places for e⁻', '(modern model)']
    ];
    b.circle(cx(0), cy, 38, { fill: C.nn, stroke: C.ink, sw: 1.5, op: 0.55 });
    b.circle(cx(1), cy, 44, { fill: C.p, stroke: C.ink, sw: 1.5, op: 0.18 });
    [[-22, -14], [10, -26], [26, 6], [-6, 8], [-26, 20], [8, 28]].forEach((q) => dot(b, cx(1) + q[0], cy + q[1], C.e, 5));
    b.circle(cx(2), cy, 46, { stroke: C.muted, sw: 1.2, dash: '4 3' });
    dot(b, cx(2), cy, C.p, 4.5);
    [[-30, -18], [26, -24], [20, 30]].forEach((q) => dot(b, cx(2) + q[0], cy + q[1], C.e, 4));
    dot(b, cx(3), cy, C.p, 7); shellsDraw(b, cx(3), cy, [2, 4], 22, 20, 4);
    [46, 36, 26, 16].forEach((r) => b.circle(cx(4), cy, r, { fill: C.e, stroke: C.none, op: 0.13 }));
    dot(b, cx(4), cy, C.p, 4.5);
    info.forEach((t, i) => {
      b.text(cx(i), 136, t[0], { size: 15, weight: 700 }); b.text(cx(i), 153, t[1], { size: 13, fill: C.muted });
      b.text(cx(i), 175, t[2], { size: 12.5 }); b.text(cx(i), 191, t[3], { size: 12.5 }); b.text(cx(i), 211, t[4], { size: 12, fill: C.muted });
    });
    return b.html();
  }

  function dgNucleusPaths() {
    const W = 680, H = 312, b = SV.make(W, H, { title: 'Alpha particle paths near a nucleus', desc: 'A far pass bends a little, a close pass bends a lot, a head-on hit bounces back' });
    const nx = 350, ny = 150;
    b.circle(nx, ny, 14, { fill: C.p, stroke: C.ink, sw: 1.5 });
    b.line(30, 66, nx, 66, { stroke: C.g, sw: 2 }); b.line(nx, 66, 570, 28, { stroke: C.g, sw: 2, arrow: 'end' });
    const hx = nx - Math.sqrt(14 * 14 - 6 * 6);
    b.line(30, 156, hx, 156, { stroke: C.bad, sw: 2, arrow: 'end' }); b.line(hx, 156, 236, 200, { stroke: C.bad, sw: 2, arrow: 'end' });
    b.line(30, 226, nx, 226, { stroke: C.n, sw: 2 }); b.line(nx, 226, 486, 300, { stroke: C.n, sw: 2, arrow: 'end' });
    b.text(34, 50, '1  far from the nucleus: almost no bend', { size: 13, anchor: 'start', fill: C.g, weight: 700 });
    b.text(34, 138, '2  head-on hit: bounces back', { size: 13, anchor: 'start', fill: C.bad, weight: 700 });
    b.text(34, 250, '3  close pass: big bend', { size: 13, anchor: 'start', fill: C.n, weight: 700 });
    b.text(374, 156, 'nucleus (+)', { size: 13, anchor: 'start', weight: 700 });
    b.text(660, 116, 'the α particle (+) and the', { size: 13, anchor: 'end', fill: C.muted });
    b.text(660, 133, 'nucleus (+) repel each other', { size: 13, anchor: 'end', fill: C.muted });
    return b.html();
  }

  function dgSymbol() {
    const W = 680, H = 314, b = SV.make(W, H, { title: 'Parts of a nuclear symbol', desc: 'Mass number above atomic number to the left of the element symbol, charge at upper right' });
    const sx = 340, sy = 168, symW = tw('Mg', 72, 700);
    b.text(sx, sy, 'Mg', { size: 72, weight: 700 });
    const lx = sx - symW / 2 - 8, rx = sx + symW / 2 + 8;
    b.text(lx, 124, '24', { size: 32, weight: 700, anchor: 'end', fill: C.g }); b.text(lx, 168, '12', { size: 32, weight: 700, anchor: 'end', fill: C.f });
    b.text(rx, 124, '2+', { size: 32, weight: 700, anchor: 'start', fill: C.n });
    const aW = tw('24', 32, 700), zW = tw('12', 32, 700);
    b.text(24, 34, 'mass number A', { size: 14, anchor: 'start', weight: 700, fill: C.g }); b.text(24, 52, '= protons + neutrons', { size: 13, anchor: 'start' });
    b.line(120, 62, lx - aW - 8, 106, { stroke: C.g, sw: 1.8, arrow: 'end' });
    b.text(24, 232, 'atomic number Z', { size: 14, anchor: 'start', weight: 700, fill: C.f }); b.text(24, 250, '= number of protons', { size: 13, anchor: 'start' });
    b.line(120, 214, lx - zW - 8, 164, { stroke: C.f, sw: 1.8, arrow: 'end' });
    b.text(W - 24, 34, 'charge', { size: 14, anchor: 'end', weight: 700, fill: C.n }); b.text(W - 24, 52, '= protons − electrons', { size: 13, anchor: 'end' });
    b.line(W - 130, 62, rx + tw('2+', 32, 700) + 8, 106, { stroke: C.n, sw: 1.8, arrow: 'end' });
    b.text(W - 24, 232, 'element symbol', { size: 14, anchor: 'end', weight: 700 }); b.text(W - 24, 250, 'tells you the element', { size: 13, anchor: 'end' });
    b.line(W - 130, 214, rx + 6, 176, { stroke: C.ink, sw: 1.8, arrow: 'end' });
    b.text(sx, 280, 'neutrons = A − Z = 24 − 12 = 12', { size: 13.5, weight: 600 }); b.text(sx, 299, 'electrons = Z − charge = 12 − 2 = 10', { size: 13.5, weight: 600 });
    return b.html();
  }

  function dgIsotopes() {
    const W = 720, H = 318, b = SV.make(W, H, { title: 'Three isotopes of carbon', desc: 'Carbon-12, carbon-13 and carbon-14 all have 6 protons and 6 electrons; the neutrons differ' });
    [[12, 6], [13, 7], [14, 8]].forEach((iso, i) => {
      const cx = 120 + i * 240, cy = 112;
      cluster(b, cx, cy, 6, iso[1], 3.6, 6.2);
      shellsDraw(b, cx, cy, [2, 4], 44, 22, 4.6);
      b.text(cx, 24, 'Carbon-' + iso[0], { size: 16, weight: 700 });
      b.text(cx - 6, 212, String(iso[0]), { size: 15, weight: 700, anchor: 'end', fill: C.g }); b.text(cx - 6, 230, '6', { size: 15, weight: 700, anchor: 'end', fill: C.f });
      b.text(cx - 2, 230, 'C', { size: 30, weight: 700, anchor: 'start' });
      b.text(cx, 256, '6 p^{+}   ' + iso[1] + ' n^{0}   6 e^{−}', { size: 14 });
      b.text(cx, 275, 'mass number ' + iso[0], { size: 13, fill: C.muted });
    });
    dot(b, 232, 304, C.p, 5); b.text(242, 309, 'proton', { size: 13, anchor: 'start' });
    dot(b, 330, 304, C.nn, 5); b.text(340, 309, 'neutron', { size: 13, anchor: 'start' });
    dot(b, 436, 304, C.e, 5); b.text(446, 309, 'electron', { size: 13, anchor: 'start' });
    return b.html();
  }

  function dgIons() {
    const W = 700, H = 352, b = SV.make(W, H, { title: 'How ions form', desc: 'Sodium loses one electron to become Na+, chlorine gains one electron to become Cl-' });
    const rows = [
      { cy: 100, y: 28, a: [2, 8, 1], i: [2, 8], sym: 'Na', Z: 11, name: 'sodium', what: 'loses 1 e⁻', l1: 'Na atom: 11 p⁺, 11 e⁻  →  charge 0', l2: 'Na⁺ ion: 11 p⁺, 10 e⁻  →  charge +1', l3: 'fewer e⁻ than p⁺: a cation', ion: 'Na⁺' },
      { cy: 256, y: 184, a: [2, 8, 7], i: [2, 8, 8], sym: 'Cl', Z: 17, name: 'chlorine', what: 'gains 1 e⁻', l1: 'Cl atom: 17 p⁺, 17 e⁻  →  charge 0', l2: 'Cl⁻ ion: 17 p⁺, 18 e⁻  →  charge −1', l3: 'more e⁻ than p⁺: an anion', ion: 'Cl⁻' }
    ];
    rows.forEach((r) => {
      [[100, r.a, r.sym + ' atom'], [330, r.i, r.ion + ' ion']].forEach((q) => {
        b.circle(q[0], r.cy, 14, { fill: C.p, stroke: C.ink, sw: 1.2 });
        b.text(q[0], r.cy + 4, r.Z + 'p', { size: 11.5, fill: '#ffffff', weight: 700 });
        shellsDraw(b, q[0], r.cy, q[1], 26, 14, 4.2);
        b.text(q[0], r.y, q[2], { size: 14, weight: 700 });
      });
      b.line(172, r.cy, 268, r.cy, { stroke: C.ink, sw: 2, arrow: 'end' });
      b.text(220, r.cy - 12, r.what, { size: 13, fill: C.muted });
      b.text(418, r.cy - 14, r.l1, { size: 13.5, anchor: 'start' }); b.text(418, r.cy + 6, r.l2, { size: 13.5, anchor: 'start', weight: 700 });
      b.text(418, r.cy + 26, r.l3, { size: 13.5, anchor: 'start', fill: C.muted });
    });
    return b.html();
  }

  function dgGroups() {
    const W = 700, H = 214, b = SV.make(W, H, { title: 'Common ion charges by group', desc: 'Group 1 forms 1+, group 2 forms 2+, group 13 forms 3+, group 15 forms 3-, group 16 forms 2-, group 17 forms 1-, group 18 forms none' });
    const g = [['1', '+1', 'Li, Na, K', C.p], ['2', '+2', 'Mg, Ca, Ba', C.p], ['13', '+3', 'Al, Ga', C.p], ['14', '—', 'C, Si', C.muted], ['15', '−3', 'N, P', C.e], ['16', '−2', 'O, S, Se', C.e], ['17', '−1', 'F, Cl, Br, I', C.e], ['18', '0', 'He, Ne, Ar', C.muted]];
    g.forEach((q, i) => {
      const x = 10 + i * 86;
      b.text(x + 39, 26, 'Group ' + q[0], { size: 13, weight: 700 });
      b.rect(x, 36, 78, 62, { fill: C.panel2, stroke: q[3], sw: 2.5, rx: 8 });
      b.text(x + 39, 76, q[1], { size: 26, weight: 700, fill: q[3] });
      b.text(x + 39, 120, q[2], { size: 12.5 });
    });
    b.text(350, 156, 'metals (groups 1, 2, 13) lose electrons: positive ions (cations)', { size: 13.5, fill: C.p, weight: 700 });
    b.text(350, 176, 'nonmetals (groups 15, 16, 17) gain electrons: negative ions (anions)', { size: 13.5, fill: C.e, weight: 700 });
    b.text(350, 198, 'charge = group number (1, 2, 13 → 3) or group number − 18 (15 → −3, 16 → −2, 17 → −1)', { size: 12.5, fill: C.muted });
    return b.html();
  }

  function dgSpectrum() {
    const W = 640, H = 340, b = SV.make(W, H, { title: 'Mass spectrum of boron', desc: 'Two bars: boron-10 at 19.9 percent and boron-11 at 80.1 percent, with the weighted average 10.81 marked' });
    const xl = 96, xr = 600, yb = 270, yt = 50, xs = (m) => xl + (m - 9) * (xr - xl) / 3, ys = (p) => yb - p * (yb - yt) / 100;
    b.line(xl, yb, xr, yb, { sw: 1.8 }); b.line(xl, yb, xl, 40, { sw: 1.8 });
    [0, 25, 50, 75, 100].forEach((p) => { b.line(xl - 6, ys(p), xl, ys(p), { sw: 1.4 }); b.text(xl - 10, ys(p) + 4, String(p), { size: 12.5, anchor: 'end' }); });
    [9, 10, 11, 12].forEach((m) => { b.line(xs(m), yb, xs(m), yb + 6, { sw: 1.4 }); b.text(xs(m), yb + 22, String(m), { size: 13 }); });
    b.text(350, 318, 'mass number (isotope)', { size: 13.5, fill: C.muted });
    b.text(22, 160, 'relative abundance (%)', { size: 13.5, fill: C.muted, rot: -90 });
    [[10, 19.9], [11, 80.1]].forEach((q) => {
      b.rect(xs(q[0]) - 20, ys(q[1]), 40, yb - ys(q[1]) - 2.5, { fill: C.g, stroke: C.none, op: 0.85 });
      b.text(xs(q[0]), ys(q[1]) - 8, q[1] + '%', { size: 13, weight: 700 });
    });
    const ax = xs(10.81);
    b.line(ax, yb, ax, 70, { stroke: C.k, sw: 2.2, dash: '6 4' });
    b.text(ax - 8, 62, 'weighted average = 10.81 amu', { size: 13.5, anchor: 'end', fill: C.k, weight: 700 });
    return b.html();
  }

  /* graduated cylinder helper: the water level and an optional solid */
  function dgDisplace() {
    const W = 680, H = 316, b = SV.make(W, H, { title: 'Water displacement', desc: 'A graduated cylinder before and after a solid is lowered in; the water level rises by the volume of the solid' });
    const yy = (ml) => 260 - ml * 4;
    [[50, 30.0, false], [400, 36.5, true]].forEach((c) => {
      const x = c[0], lvl = yy(c[1]);
      b.rect(x + 1, lvl, 68, 259 - lvl, { fill: C.g, stroke: C.none, op: 0.35 });
      b.rect(x, 48, 70, 212, { fill: C.none, stroke: C.ink, sw: 2 });
      [0, 10, 20, 30, 40, 50].forEach((m) => { b.line(x - 8, yy(m), x, yy(m), { sw: 1.4 }); b.text(x - 12, yy(m) + 4, String(m), { size: 12.5, anchor: 'end' }); });
      b.text(x + 35, 38, 'mL', { size: 13, fill: C.muted });
      if (c[2]) { b.rect(x + 16, 216, 38, 38, { fill: C.k, stroke: C.ink, sw: 1.5, rx: 3 }); b.text(x + 35, 240, 'solid', { size: 12.5, weight: 600 }); }
    });
    b.line(150, 140, 122, 140, { stroke: C.f, sw: 2, arrow: 'end' }); b.text(156, 145, '30.0 mL', { size: 14, anchor: 'start', weight: 700 });
    b.line(520, 114, 472, 114, { stroke: C.f, sw: 2, arrow: 'end' }); b.text(526, 119, '36.5 mL (after)', { size: 14, anchor: 'start', weight: 700 });
    b.line(520, 140, 472, 140, { stroke: C.muted, sw: 1.8, dash: '5 3', arrow: 'end' }); b.text(526, 150, '30.0 mL (before)', { size: 13, anchor: 'start', fill: C.muted });
    b.line(250, 168, 350, 168, { stroke: C.ink, sw: 2, arrow: 'end' }); b.text(300, 154, 'add the solid', { size: 13.5 });
    b.text(340, 292, 'volume of solid = final − initial = 36.5 mL − 30.0 mL = 6.5 mL (= 6.5 cm³)', { size: 14, weight: 700 });
    return b.html();
  }

  function dgFloat() {
    const W = 700, H = 304, b = SV.make(W, H, { title: 'Floating and sinking', desc: 'Ice floats in water because it is less dense; aluminum sinks because it is more dense' });
    [[50, 'Floats: density less than water', 'ice 0.92 g/cm³  <  water 1.00 g/cm³', true], [400, 'Sinks: density greater than water', 'aluminum 2.70 g/cm³  >  water 1.00 g/cm³', false]].forEach((t) => {
      const x = t[0];
      b.text(x + 125, 38, t[1], { size: 14, weight: 700 });
      b.rect(x + 1, 112, 248, 148, { fill: C.g, stroke: C.none, op: 0.28 });
      b.rect(x, 62, 250, 200, { fill: C.none, stroke: C.ink, sw: 2 });
      b.text(x + 125, 282, t[2], { size: 13, fill: C.muted });
      if (t[3]) {
        b.group((g) => { g.rect(x + 70, 106, 96, 62, { fill: C.panel, stroke: C.ink, sw: 1.8, rx: 4 }); g.text(x + 118, 142, 'ice', { size: 14, weight: 700 }); }, { ok: 'shape' });
        b.text(x + 210, 220, 'water', { size: 13, fill: C.muted });
      } else {
        b.rect(x + 70, 194, 96, 62, { fill: C.nn, stroke: C.ink, sw: 1.8, rx: 4 }); b.text(x + 118, 230, 'aluminum', { size: 13.5, weight: 700 });
        b.text(x + 210, 150, 'water', { size: 13, fill: C.muted });
      }
    });
    return b.html();
  }


  /* =============================== WIDGETS =============================== */
  const optEl = MGE.list.map((e) => ({ v: e.sym, t: e.z + '  ' + e.name + ' (' + e.sym + ')' }));

  /* ---- 1. gold foil lab ---- */
  function wGoldFoil(root, MG) {
    const { h, ctl } = MG;
    const W = 680, H = 300, cx = 340, cy = 150, R = 108, K = 2;
    let mode = 'nuclear', paths = [], tally = { n: 0, straight: 0, small: 0, large: 0, back: 0 };
    const out = h('div', { class: 'dg' }), info = h('div', { class: 'ginfo' });
    const rnd = MG.rand;
    const fire = (b) => {
      let ang;
      if (mode === 'plum') ang = (Math.random() - 0.5) * 3;                           // plum pudding: tiny bends at most (about 1.5 degrees)
      else ang = (b < 0 ? -1 : 1) * 2 * Math.atan(K / Math.max(Math.abs(b), 0.3)) * 180 / Math.PI;
      const a = Math.abs(ang);
      const cls = a < 2 ? 'straight' : a < 10 ? 'small' : a < 90 ? 'large' : 'back';
      tally.n++; tally[cls]++;
      return { b, ang, cls };
    };
    const COL = { straight: C.f, small: C.k, large: C.n, back: C.bad };
    const draw = () => {
      const bd = SV.make(W, H, { title: 'Alpha particles hitting one atom', desc: 'Model: ' + mode });
      if (mode === 'plum') {
        bd.circle(cx, cy, R, { fill: C.p, stroke: C.ink, sw: 1.5, op: 0.16 });
        [[-70, -40], [-30, -78], [30, -60], [72, -30], [-85, 10], [-40, 36], [8, 12], [55, 40], [-12, 74], [40, 82], [-62, 66], [86, 14]].forEach((q) => dot(bd, cx + q[0], cy + q[1], C.e, 5));
        bd.text(cx, 20, 'Plum pudding atom: + charge spread out, electrons scattered in it', { size: 13.5, weight: 700 });
      } else {
        bd.circle(cx, cy, R, { stroke: C.muted, sw: 1.2, dash: '5 4' });
        dot(bd, cx, cy, C.p, 7);
        bd.text(cx, 20, 'Nuclear atom: tiny dense + nucleus, electrons far away (not to scale)', { size: 13.5, weight: 700 });
      }
      bd.group((g) => {
        paths.forEach((p) => {
          const vy = cy + p.b, rad = p.ang * Math.PI / 180, dx = Math.cos(rad), dy = Math.sin(rad);
          g.line(14, vy, cx, vy, { stroke: COL[p.cls], sw: 1.6 });
          let t = 1e9; if (dx > 1e-6) t = Math.min(t, (666 - cx) / dx); if (dx < -1e-6) t = Math.min(t, (14 - cx) / dx);
          if (dy > 1e-6) t = Math.min(t, (270 - vy) / dy); if (dy < -1e-6) t = Math.min(t, (34 - vy) / dy);
          t = Math.max(t, 6);
          g.line(cx, vy, cx + dx * t, vy + dy * t, { stroke: COL[p.cls], sw: 1.6, arrow: 'end' });
        });
      }, { ok: 'shape' });
      bd.text(cx, 292, 'α particles travel left to right', { size: 12.5, fill: C.muted });
      out.innerHTML = bd.html();
      const T = tally, pct = (x) => (T.n ? (100 * x / T.n).toFixed(0) + '%' : '–');
      const sw = (c) => '<span class="u2sw" style="background:var(' + c + ')"></span>';
      let verdict = 'Fire some particles, then compare with each model\'s prediction.';
      if (T.n > 0) {
        if (mode === 'plum') verdict = 'The plum pudding model predicts <b>every</b> particle passes with at most a tiny bend. But Rutherford saw particles bounce <b>straight back</b>, so this model fails the experiment.';
        else verdict = T.back + T.large > 0 ? 'Most particles go straight through (empty space), but a few meet the tiny nucleus and are thrown off at large angles. This matches what Rutherford <b>observed</b>.' : 'Most particles go straight through the empty space. Keep firing, or aim one at the nucleus, to see the rare big deflections.';
      }
      info.innerHTML = '<div class="tablewrap"><table class="dt u2tab"><thead><tr><th>Result</th><th>Plum pudding predicts</th><th>Real experiment observed</th><th>Your trials (' + T.n + ')</th></tr></thead><tbody>' +
        '<tr><td>' + sw('--f') + 'straight through (under 2°)</td><td>all of them</td><td>nearly all (about 99.99%)</td><td>' + T.straight + ' (' + pct(T.straight) + ')</td></tr>' +
        '<tr><td>' + sw('--k') + 'small bend (2° to 10°)</td><td>none</td><td>a few</td><td>' + T.small + '</td></tr>' +
        '<tr><td>' + sw('--n') + 'large bend (10° to 90°)</td><td>none</td><td>a few</td><td>' + T.large + '</td></tr>' +
        '<tr><td>' + sw('--bad') + 'bounced back (over 90°)</td><td>none</td><td>about 1 in 8000</td><td>' + T.back + '</td></tr></tbody></table></div><p>' + verdict + '</p>';
    };
    const run = (n) => {
      paths = [];
      for (let i = 0; i < n; i++) paths.push(fire(rnd.num(-100, 100, 3)));
      draw();
    };
    const aim = () => { paths = [fire((Math.random() < 0.5 ? -1 : 1) * rnd.num(0.6, 1.4, 2))]; draw(); };
    const reset = () => { tally = { n: 0, straight: 0, small: 0, large: 0, back: 0 }; paths = []; draw(); };
    const sel = ctl.select('Atom model', [{ v: 'plum', t: 'Plum pudding (Thomson)' }, { v: 'nuclear', t: 'Nuclear atom (Rutherford)' }], 'nuclear', (v) => { mode = v; reset(); });
    root.appendChild(ctl.row(sel, ctl.button('Fire 20 α particles', () => run(20), 'primary'), ctl.button('Aim one at the nucleus', aim), ctl.button('Reset counts', reset, 'ghost')));
    root.appendChild(out); root.appendChild(info); draw();
    root.__w = { set(m) { sel.input.value = m; mode = m; reset(); }, run, aim, reset };
  }

  /* ---- 2. particle counter ---- */
  function wParticles(root, MG) {
    const { h, ctl } = MG;
    let sym = 'C', A = 12, chg = 0;
    const out = h('div', { class: 'dg' }), tbl = h('div', {});
    let sA, sC;
    const minA = (z) => Math.max(1, z), maxA = (z) => Math.round(el(sym).mass) + 8;
    const draw = () => {
      const e = el(sym), Z = e.z, p = Z, n = A - Z, ne = Z - chg;
      tbl.innerHTML = '<div class="tablewrap"><table class="dt u2tab"><thead><tr><th>Particle</th><th>Count</th><th>How you find it</th></tr></thead><tbody>' +
        '<tr><td>Protons ' + P + '</td><td><b>' + p + '</b></td><td>= atomic number Z = ' + Z + ' (this sets the element: ' + e.name + ')</td></tr>' +
        '<tr><td>Neutrons ' + N + '</td><td><b>' + n + '</b></td><td>= A − Z = ' + A + ' − ' + Z + '</td></tr>' +
        '<tr><td>Electrons ' + E + '</td><td><b>' + ne + '</b></td><td>= Z − charge = ' + Z + ' − (' + sgn(chg) + ')</td></tr></tbody></table></div>' +
        '<p>Symbol: ' + nuc(sym, A, Z, chg) + ' &nbsp; Name: <b>' + e.name.toLowerCase() + '-' + A + '</b>' + (chg === 0 ? ' (neutral atom)' : chg > 0 ? ' (a ' + chg + '+ cation: lost ' + chg + ' e<sup>−</sup>)' : ' (a ' + (-chg) + '− anion: gained ' + (-chg) + ' e<sup>−</sup>)') + '</p>';
      const b = SV.make(700, 320, { title: 'Atom drawn from the counts', desc: p + ' protons, ' + n + ' neutrons, ' + ne + ' electrons' });
      const sh = MGE.shells(Z, chg).filter((x) => x > 0), ax = 170, ay = 160;
      shellsDraw(b, ax, ay, sh, 48, 17, 4);
      b.circle(ax, ay, 31, { fill: C.panel2, stroke: C.ink, sw: 1.8 });
      b.text(ax, ay - 3, p + ' p^{+}', { size: 13, weight: 700, fill: C.p }); b.text(ax, ay + 14, n + ' n^{0}', { size: 13, weight: 700, fill: C.muted });
      b.text(400, 40, 'Electrons in each shell', { size: 14, anchor: 'start', weight: 700 });
      if (!sh.length) b.text(400, 68, 'none: this ion has lost every electron', { size: 13.5, anchor: 'start', fill: C.muted });
      sh.forEach((x, i) => b.text(400, 68 + i * 22, 'shell ' + (i + 1) + ':  ' + x + ' e^{−}', { size: 13.5, anchor: 'start' }));
      b.text(400, 232, 'red = protons, grey = neutrons (inside the', { size: 12.5, anchor: 'start', fill: C.muted });
      b.text(400, 250, 'nucleus), blue dots = electrons (shells).', { size: 12.5, anchor: 'start', fill: C.muted });
      b.text(400, 268, 'Nucleus is far smaller than drawn.', { size: 12.5, anchor: 'start', fill: C.muted });
      out.innerHTML = b.html();
    };
    const setEl = (s) => {
      sym = s; const Z = el(s).z; A = Math.round(el(s).mass); chg = 0;
      sA.input.min = minA(Z); sA.input.max = maxA(Z); sA.input.value = A; sA.querySelector('output').textContent = A;
      sC.input.max = Math.min(4, Z); sC.input.value = 0; sC.querySelector('output').textContent = sgn(0);
      draw();
    };
    const sE = ctl.select('Element', optEl, 'C', setEl);
    sA = ctl.slider('Mass number A', 1, 20, 1, 12, (v) => { A = v; draw(); });
    sC = ctl.slider('Charge', -4, 4, 1, 0, (v) => { chg = v; draw(); }, (v) => sgn(v));
    root.appendChild(ctl.row(sE, sA, sC)); root.appendChild(tbl); root.appendChild(out);
    setEl('C');
    root.__w = {
      set(s, a, c) { sE.input.value = s; setEl(s); A = a; chg = c; sA.input.value = a; sA.querySelector('output').textContent = a; sC.input.value = c; sC.querySelector('output').textContent = sgn(c); draw(); }
    };
  }

  /* ---- 3. fill-in-the-table practice ---- */
  const FIELDS = [['name', 'Isotope name'], ['sym', 'Symbol'], ['z', 'Atomic #'], ['a', 'Mass #'], ['p', 'Protons'], ['n', 'Neutrons'], ['e', 'Electrons'], ['chg', 'Charge']];
  const GIVENS = [['name', 'chg'], ['sym', 'a', 'chg'], ['p', 'n', 'e'], ['a', 'p', 'chg'], ['z', 'n', 'e'], ['name', 'e'], ['sym', 'n', 'chg'], ['a', 'z', 'e'], ['p', 'a', 'e']];
  const POOL = ['Li', 'B', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'Al', 'P', 'S', 'Cl', 'K', 'Ca', 'Fe', 'Ni', 'Cu', 'Zn', 'Br', 'Sr', 'I', 'Se', 'As', 'Ga', 'Rb', 'Ag'];
  const parseCharge = (s) => {
    s = String(s).trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
    if (s === '0') return 0;
    const m = /^([+-]?)(\d*)([+-]?)$/.exec(s); if (!m || (m[1] && m[3]) || (!m[1] && !m[3])) return NaN;
    const sign = (m[1] || m[3]) === '-' ? -1 : 1, d = m[2] === '' ? 1 : parseInt(m[2], 10);
    return sign * d;
  };
  const normName = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  function makeRow(R) {
    const e = el(R.pick(POOL)), A = Math.round(e.mass) + R.pick([-1, 0, 0, 1, 2]);
    const cands = [0, e.charge || 0, e.charge || 0, -1, 1, 2, -2].filter((c) => e.z - c > 0 && Math.abs(c) <= 3);
    const chg = R.pick(cands), given = R.pick(GIVENS);
    return { ans: { name: e.name + '-' + A, sym: e.sym, z: e.z, a: A, p: e.z, n: A - e.z, e: e.z - chg, chg }, given, A, e };
  }
  const showVal = (f, v) => (f === 'chg' ? sgn(v) : String(v));
  function checkField(f, val, ans, row) {
    val = String(val).trim(); if (val === '') return false;
    if (f === 'name') return normName(val) === normName(ans) || normName(val) === normName(row.e.sym + row.A);
    if (f === 'sym') return val.toLowerCase() === String(ans).toLowerCase();
    if (f === 'chg') return parseCharge(val) === ans;
    return /^\d+$/.test(val) && parseInt(val, 10) === ans;
  }
  function wTable(root, MG) {
    const { h, ctl } = MG;
    let rows = [], inputs = [];
    const holder = h('div', {}), msg = h('p', { class: 'note', 'aria-live': 'polite' });
    const checkRow = (i) => {
      let ok = 0, tot = 0;
      FIELDS.forEach(([f]) => {
        const inp = inputs[i][f]; if (!inp) return; tot++;
        const good = checkField(f, inp.value, rows[i].ans[f], rows[i]); inp.classList.toggle('ok', good); inp.classList.toggle('bad', !good && inp.value.trim() !== ''); if (good) ok++;
      });
      return [ok, tot];
    };
    const build = () => {
      inputs = rows.map(() => ({}));
      const tb = h('tbody');
      rows.forEach((r, i) => {
        const tr = h('tr');
        FIELDS.forEach(([f]) => {
          if (r.given.includes(f)) tr.appendChild(h('td', { html: '<b>' + showVal(f, r.ans[f]) + '</b>' }));
          else { const inp = h('input', { type: 'text', class: 'u2in' + (f === 'name' ? ' wide' : ''), 'aria-label': FIELDS.find((q) => q[0] === f)[1] + ', row ' + (i + 1), autocomplete: 'off' }); inputs[i][f] = inp; tr.appendChild(h('td', null, inp)); }
        });
        tr.appendChild(h('td', null, ctl.button('Check row', () => { const [ok, tot] = checkRow(i); msg.textContent = 'Row ' + (i + 1) + ': ' + ok + ' of ' + tot + ' blanks correct.'; }, 'small')));
        tb.appendChild(tr);
      });
      holder.innerHTML = '';
      holder.appendChild(h('div', { class: 'tablewrap' }, h('table', { class: 'dt u2tab' }, h('thead', null, h('tr', { html: FIELDS.map((f) => '<th>' + f[1] + '</th>').join('') + '<th></th>' })), tb)));
      msg.textContent = 'Bold values are given. Fill the blanks (charge like +2 or −1; name like Sodium-23).';
    };
    const fresh = () => { rows = []; for (let i = 0; i < 5; i++) rows.push(makeRow(MG.rand)); build(); };
    const all = () => { let ok = 0, tot = 0; rows.forEach((r, i) => { const q = checkRow(i); ok += q[0]; tot += q[1]; }); msg.textContent = 'Table: ' + ok + ' of ' + tot + ' blanks correct.' + (ok === tot ? ' Perfect!' : ' Red boxes need another look: use mass number = protons + neutrons, and charge = protons − electrons.'); };
    const reveal = () => { rows.forEach((r, i) => FIELDS.forEach(([f]) => { if (inputs[i][f]) { inputs[i][f].value = showVal(f, r.ans[f]); } })); all(); };
    root.appendChild(ctl.row(ctl.button('Check all', all, 'primary'), ctl.button('Show answers', reveal), ctl.button('New table', fresh, 'ghost')));
    root.appendChild(holder); root.appendChild(msg); fresh();
    root.__w = { fresh, reveal };
  }

  /* ---- 4. average atomic mass sliders ---- */
  const ISO = {
    B: [10, 10.0129, 11, 11.0093, 19.9], Li: [6, 6.0151, 7, 7.0160, 7.59], Cl: [35, 34.9689, 37, 36.9659, 75.76], Cu: [63, 62.9296, 65, 64.9278, 69.15],
    Br: [79, 78.9183, 81, 80.9163, 50.69], Ga: [69, 68.9256, 71, 70.9247, 60.11], Rb: [85, 84.9118, 87, 86.9092, 72.17], Ag: [107, 106.9051, 109, 108.9048, 51.84]
  };
  function wAverage(root, MG) {
    const { h, ctl } = MG;
    let sym = 'B', p1 = ISO.B[4]; let sl;
    const out = h('div', { class: 'dg' }), txt = h('div', {});
    const draw = () => {
      const d = ISO[sym], e = el(sym), p2 = 100 - p1, avg = (d[1] * p1 + d[3] * p2) / 100;
      const b = SV.make(640, 372, { title: 'Isotope abundance bars and the weighted average', desc: p1.toFixed(1) + ' percent of the lighter isotope' });
      const xl = 90, yb = 240, ys = (p) => yb - p * 2, c1 = 230, c2 = 450;
      b.line(xl, yb, 600, yb, { sw: 1.8 }); b.line(xl, yb, xl, 36, { sw: 1.8 });
      [0, 25, 50, 75, 100].forEach((p) => { b.line(xl - 6, ys(p), xl, ys(p), { sw: 1.4 }); b.text(xl - 10, ys(p) + 4, String(p), { size: 12.5, anchor: 'end' }); });
      b.text(22, 140, 'abundance (%)', { size: 13.5, fill: C.muted, rot: -90 });
      [[c1, p1, C.g, e.name + '-' + d[0]], [c2, p2, C.f, e.name + '-' + d[2]]].forEach((q) => {
        if (q[1] > 0.05) b.rect(q[0] - 42, ys(q[1]), 84, yb - ys(q[1]) - 2.5, { fill: q[2], stroke: C.none, op: 0.85 });
        b.text(q[0], ys(q[1]) - 8, q[1].toFixed(1) + '%', { size: 13.5, weight: 700 });
        b.text(q[0], yb + 22, q[3].toLowerCase(), { size: 13.5 });
      });
      const x1 = 130, x2 = 590, xm = x1 + (avg - d[1]) / (d[3] - d[1]) * (x2 - x1), ly = 322;
      b.line(x1 + 5, ly, x2 - 5, ly, { stroke: C.muted, sw: 2 });
      dot(b, x1, ly, C.g, 5); dot(b, x2, ly, C.f, 5);
      b.poly([[xm - 7, ly - 17], [xm + 7, ly - 17], [xm, ly - 6]], { fill: C.k, stroke: C.ink, sw: 1.2, close: true });
      b.text(Math.min(Math.max(xm, 90), 550), ly - 24, 'average ' + f2(avg) + ' amu', { size: 13.5, weight: 700, fill: C.k });
      b.text(x1, ly + 22, d[1].toFixed(2) + ' amu', { size: 13 }); b.text(x2, ly + 22, d[3].toFixed(2) + ' amu', { size: 13 });
      out.innerHTML = b.html();
      const near = Math.abs(avg - e.mass) < 0.03;
      txt.innerHTML = '<p><b>average = (' + d[1].toFixed(4) + ' × ' + (p1 / 100).toFixed(3) + ') + (' + d[3].toFixed(4) + ' × ' + (p2 / 100).toFixed(3) + ') = ' + f2(avg) + ' amu</b></p>' +
        '<p>Periodic table value for ' + e.name.toLowerCase() + ': <b>' + e.mass.toFixed(2) + ' amu</b>. ' + (near ? 'Your slider setting matches the real natural abundance.' : (avg < e.mass ? 'Too light: move the slider toward the heavier isotope.' : 'Too heavy: move the slider toward the lighter isotope.')) +
        '</p><p class="note">The average always sits between the two isotope masses and is pulled toward the more abundant one.</p>';
    };
    const sE = ctl.select('Element', Object.keys(ISO).map((s) => ({ v: s, t: el(s).name + ' (' + ISO[s][0] + ' and ' + ISO[s][2] + ')' })), 'B', (v) => { sym = v; p1 = ISO[v][4]; sl.input.value = p1; sl.querySelector('output').textContent = p1.toFixed(1) + '%'; draw(); });
    sl = ctl.slider('% of the lighter isotope', 0, 100, 0.1, p1, (v) => { p1 = v; draw(); }, (v) => v.toFixed(1) + '%');
    root.appendChild(ctl.row(sE, sl)); root.appendChild(out); root.appendChild(txt); draw();
    root.__w = { set(s, p) { sE.input.value = s; sym = s; p1 = p; sl.input.value = p; sl.querySelector('output').textContent = p.toFixed(1) + '%'; draw(); } };
  }

  /* ---- 5. density lab ---- */
  const MAT = [['Magnesium', 1.74], ['Aluminum', 2.70], ['Titanium', 4.51], ['Zinc', 7.14], ['Iron', 7.87], ['Nickel', 8.90], ['Copper', 8.96], ['Silver', 10.49], ['Lead', 11.34], ['Gold', 19.3], ['Ice', 0.917], ['Pine wood', 0.50]];
  function wDensity(root, MG) {
    const { h, ctl } = MG;
    let mat = 'Iron', L = 4, Wd = 3, Ht = 2;
    const out = h('div', { class: 'dg' }), txt = h('div', {});
    const draw = () => {
      const d = MAT.find((m) => m[0] === mat)[1], V = L * Wd * Ht, m = d * V;
      const floats = d < 1.0, sub = floats ? Math.min(1, d / 1.0) : 1;
      const bw = 70 + L * 8, bh = 16 + Ht * 9, b = SV.make(640, 300, { title: 'Float test in water', desc: mat + (floats ? ' floats' : ' sinks') });
      b.rect(131, 100, 378, 160, { fill: C.g, stroke: C.none, op: 0.28 });
      b.rect(130, 40, 380, 222, { fill: C.none, stroke: C.ink, sw: 2 });
      b.text(320, 290, 'water, 1.00 g/cm³', { size: 13.5, fill: C.muted });
      const bx = 320 - bw / 2, by = floats ? 100 - bh * (1 - sub) : 258 - bh;
      b.group((g) => { g.rect(bx, by, bw, bh, { fill: C.nn, stroke: C.ink, sw: 1.8, rx: 3 }); }, { ok: 'shape' });
      b.text(320, 28, mat.toLowerCase() + (floats ? ' floats' : ' sinks'), { size: 14, weight: 700 });
      out.innerHTML = b.html();
      txt.innerHTML = '<div class="tablewrap"><table class="dt u2tab"><tbody><tr><th scope="row">Volume</th><td>' + L + ' × ' + Wd + ' × ' + Ht + ' = <b>' + V + ' cm³</b></td></tr>' +
        '<tr><th scope="row">Density of ' + mat.toLowerCase() + '</th><td><b>' + d + ' g/cm³</b></td></tr>' +
        '<tr><th scope="row">Mass = D × V</th><td>' + d + ' × ' + V + ' = <b>' + MG.fmtText(m, 3) + ' g</b></td></tr>' +
        '<tr><th scope="row">Check: m ÷ V</th><td>' + MG.fmtText(m, 3) + ' ÷ ' + V + ' = ' + MG.fmtText(m / V, 3) + ' g/cm³ (the same number: density does not depend on block size)</td></tr></tbody></table></div>' +
        '<p><b>Float test:</b> ' + mat.toLowerCase() + ' (' + d + ' g/cm³) is ' + (floats ? 'less dense than water (1.00 g/cm³), so it <b>floats</b> with about ' + Math.round(sub * 100) + '% of the block under the surface.' : 'denser than water (1.00 g/cm³), so it <b>sinks</b>.') + '</p>';
    };
    const sM = ctl.select('Material', MAT.map((m) => ({ v: m[0], t: m[0] + ' (' + m[1] + ' g/cm³)' })), mat, (v) => { mat = v; draw(); });
    root.appendChild(ctl.row(sM, ctl.slider('Length (cm)', 1, 10, 1, L, (v) => { L = v; draw(); }), ctl.slider('Width (cm)', 1, 10, 1, Wd, (v) => { Wd = v; draw(); }), ctl.slider('Height (cm)', 1, 10, 1, Ht, (v) => { Ht = v; draw(); })));
    root.appendChild(out); root.appendChild(txt); draw();
    root.__w = { set(m, l, w, hh) { sM.input.value = m; mat = m; L = l; Wd = w; Ht = hh; draw(); } };
  }

  /* =============================== TOPICS =============================== */
  const W = (title, desc, fn, states) => ({ t: 'widget', title, desc, build: fn, states });
  const D = (caption, svg, id) => ({ t: 'diagram', caption, svg, id });
  const rowFor = (sym, A, chg) => { const e = el(sym), q = parts(e.z, A, chg); return { name: e.name + '-' + A, sym, z: e.z, a: A, p: q.p, n: q.n, e: q.e, chg }; };
  /* table row html; mask = list of fields to show as ? */
  const trow = (r, hide) => '<tr>' + FIELDS.map(([f]) => '<td>' + (hide.includes(f) ? '<span style="opacity:.5">?</span>' : f === 'sym' ? nuc(r.sym, r.a, r.z, r.chg) : f === 'chg' ? sgn(r.chg) : f === 'name' ? r.name : r[f]) + '</td>').join('') + '</tr>';
  const ttable = (rows, hides) => '<div class="tablewrap"><table class="dt u2tab"><thead><tr>' + FIELDS.map((f) => '<th>' + (f[0] === 'sym' ? 'Nuclear symbol' : f[1]) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r, i) => trow(r, hides ? hides[i] : [])).join('') + '</tbody></table></div>';
  const give = (all, shown) => all.filter((f) => !shown.includes(f));
  const ALL = FIELDS.map((f) => f[0]);

  /* ---------- Topic 1: history ---------- */
  const tHistory = {
    id: 'u2-history', title: 'History of the atom', summary: 'Democritus to the electron cloud: who found what, and the evidence.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p>Our picture of the atom was built slowly. Each scientist tested the old model with an <b>experiment</b>, found a result the model could not explain, and proposed a better model. On the test you need to know <b>who</b> did <b>what experiment</b>, <b>what they discovered</b>, and <b>what model</b> followed.</p>`,
        D('Seven milestones. Each new model had to explain the evidence that broke the one before it.', dgTimeline, 'u2-timeline'),
        { t: 'key', title: 'Who discovered what', items: [
          `<b>Democritus (c. 400 BCE):</b> matter is made of tiny, indivisible particles called <b>atomos</b>. This was an idea only, with no experiments.`,
          `<b>Dalton (1803):</b> atoms are solid spheres; atoms of one element are alike; compounds form from whole-number ratios of atoms.`,
          `<b>Thomson (1897):</b> cathode ray tube showed the <b>electron</b> (negative, tiny). Model: <b>plum pudding</b>.`,
          `<b>Rutherford (1911):</b> gold foil experiment showed a tiny, dense, positive <b>nucleus</b> and mostly empty space.`,
          `<b>Bohr (1913):</b> electrons move in <b>fixed energy levels</b> (orbits) around the nucleus.`,
          `<b>Quantum model (1926):</b> electrons are found in <b>orbitals</b>, regions of probability (an electron cloud).`,
          `<b>Chadwick (1932):</b> discovered the <b>neutron</b>, which explained why atoms are heavier than their protons alone.`
        ] },
        { t: 'table', caption: 'Scientists, experiments and evidence', head: ['Scientist', 'Experiment / evidence', 'What it showed', 'Model'], rowHead: true, rows: [
          ['Dalton', 'Masses of elements in reactions (mass is conserved; fixed ratios)', 'Each element is made of its own kind of atom', 'Solid sphere'],
          ['Thomson', 'Cathode ray tube: the ray bends toward a + plate and is the same for every metal', 'Every atom contains tiny negative <b>electrons</b>', 'Plum pudding'],
          ['Millikan', 'Oil drop experiment (1909)', 'The charge on one electron is 1.60 × 10<sup>−19</sup> C; with Thomson&apos;s data this gives the electron&apos;s tiny mass', '(refined Thomson)'],
          ['Rutherford', 'Gold foil: α particles fired at very thin gold', 'Atoms are mostly empty space with a tiny, dense, <b>positive nucleus</b>', 'Nuclear atom'],
          ['Bohr', 'Light given off by hydrogen gas (only certain colors)', 'Electrons have only certain allowed <b>energy levels</b>', 'Planetary orbits'],
          ['Schrödinger, Heisenberg', 'Mathematics of waves; uncertainty principle', 'You cannot know an electron&apos;s exact path, only where it is likely to be', 'Electron cloud'],
          ['Chadwick', 'Alpha particles hitting beryllium gave off neutral rays', 'The nucleus also holds neutral <b>neutrons</b>', '(completed the nucleus)']] },
        { t: 'h', html: 'Dalton&apos;s postulates (and what changed)' },
        { t: 'table', head: ['Dalton said...', 'Today we say...'], rows: [
          ['All matter is made of tiny, indivisible atoms.', 'Atoms <b>can</b> be divided: they contain protons, neutrons and electrons.'],
          ['All atoms of one element are identical in mass and properties.', 'Atoms of an element have the same number of protons but can have different masses (<b>isotopes</b>).'],
          ['Atoms are not created or destroyed in chemical reactions, only rearranged.', '<b>Still true</b> for chemical reactions. (Nuclear reactions can change atoms.)'],
          ['Compounds form when atoms combine in simple whole-number ratios.', '<b>Still true</b> (water is always H<sub>2</sub>O).']] }
      ] },
      { title: 'Models & gold foil', blocks: [
        D('The five models side by side. Each keeps what worked and fixes what failed.', dgModels, 'u2-models'),
        { t: 'warn', items: [
          `Thomson did not discover the <b>nucleus</b>; he discovered the <b>electron</b>. Rutherford discovered the nucleus (and Chadwick the neutron later).`,
          `Bohr&apos;s model has electrons in <b>fixed</b> orbits. The modern quantum model says only the <b>probability</b> of finding an electron can be known.`,
          `The plum pudding model has no nucleus. Positive charge is spread through the whole atom.`
        ] },
        `<p>In 1911 Rutherford&apos;s team fired positive <b>alpha (α) particles</b> at gold foil only a few hundred atoms thick. If Thomson were right, the heavy, fast α particles should plow straight through, bending only a tiny bit because the positive charge is spread thin.</p>`,
        D('Gold foil experiment. Blue lines in; colored lines out.', dgGoldFoil, 'u2-goldfoil'),
        { t: 'key', title: 'Observations and conclusions', items: [
          `<b>Most</b> α particles went straight through → the atom is mostly <b>empty space</b>.`,
          `A <b>few</b> were deflected at large angles → there is a small region of strong <b>positive</b> charge (like charges repel).`,
          `About <b>1 in 8000</b> bounced almost straight back → that positive region is also very <b>dense and heavy</b>: the <b>nucleus</b>.`,
          `The electrons are in the empty space <b>outside</b> the nucleus.`
        ] },
        D('Why the paths bend: a nucleus is positive and so is the α particle. A closer pass means a bigger bend.', dgNucleusPaths, 'u2-nucpaths'),
        { t: 'tip', items: [`If a question says &quot;most passed through&quot;, the answer is <b>mostly empty space</b>. If it says &quot;a few bounced back&quot;, the answer is a <b>small, dense, positive nucleus</b>.`] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Reading gold foil data', problem: `A simulation fires 24,000 α particles at a gold foil. 23,997 pass through with little or no bend, 2 are deflected at large angles and 1 bounces straight back. What fraction was strongly deflected, and what does the data show?`,
          steps: [
            { h: 'Count the strongly deflected particles', html: `Large angle + bounced back = ${MG.g('2')} + ${MG.g('1')} = ${MG.n('3')} particles.` },
            { h: 'Find the fraction', html: `${MG.frac('3', '24,000')} = ${MG.f('1 in 8000')} = 1.25 × 10<sup>−4</sup> = 0.0125%.`, why: 'This matches the real 1911 result of about 1 in 8000.' },
            { h: 'Interpret the numbers', html: `${MG.f('99.99%')} passed straight through, so the atom is mostly empty space. The tiny fraction that bounced shows that all the positive charge and nearly all the mass is packed into a very small <b>nucleus</b>.` },
            { h: 'Say which model fails', html: `The plum pudding model predicts no big deflections at all, so it cannot explain the 3 strongly deflected particles.` }],
          answer: `Strongly deflected: 3 of 24,000 = 1 in 8000 (0.0125%). Mostly empty space, tiny dense positive nucleus.` },
        { t: 'example', title: 'Cathode ray reasoning', problem: `Thomson saw a glowing beam in a vacuum tube bend toward the positive plate of an electric field. The beam was identical when the metal cathode was copper, iron or aluminum. What can he conclude?`,
          steps: [
            { h: 'Use the direction of the bend', html: `Opposite charges attract, and the beam bends toward the ${MG.n('positive')} plate, so the beam is made of <b>negatively charged</b> particles.` },
            { h: 'Use the different metals', html: `Different cathode metals gave the <b>same</b> beam, so the particles are part of <b>every</b> kind of atom.` },
            { h: 'Use the mass', html: `Thomson measured the bend and found the particles are about 1/1800 the mass of a hydrogen atom, so they are <b>much smaller than an atom</b>. Atoms are therefore divisible.` }],
          answer: `Atoms contain tiny negative particles (electrons). Dalton&apos;s solid, indivisible atom was wrong, and Thomson proposed the plum pudding model.` },
        { t: 'example', title: 'Which model does the evidence break?', problem: `Match each observation to the model it contradicts: (a) &quot;an α particle bounces straight back off a thin foil&quot;; (b) &quot;hydrogen gas gives off only a few exact colors of light&quot;.`,
          steps: [
            { h: '(a) Bounce back', html: `A particle can only bounce straight back if it hits something small, heavy and positive. The plum pudding model has no such object, so this evidence breaks <b>Thomson&apos;s model</b> and gives Rutherford&apos;s <b>nucleus</b>.` },
            { h: '(b) Exact colors', html: `A Rutherford electron could orbit at any distance and give off any color. Only certain colors means only certain energies are allowed, so this breaks <b>Rutherford&apos;s model</b> and gives Bohr&apos;s <b>energy levels</b>.` }],
          answer: `(a) breaks plum pudding → nuclear atom; (b) breaks the plain nuclear atom → Bohr model.` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Thomson&apos;s cathode ray beam bent toward the positive plate. This showed the beam was made of...', choices: ['positive particles from the metal', 'negative particles found in all matter', 'neutral particles', 'light waves'], answer: 1, why: 'Opposite charges attract, so a beam drawn toward + is negative. The same beam from every metal shows these electrons are in all atoms.' },
        { t: 'check', q: 'Most α particles passed straight through Rutherford&apos;s gold foil. What did this suggest?', choices: ['The nucleus is huge', 'The atom is mostly empty space', 'Electrons are heavy', 'Gold has no electrons'], answer: 1, why: 'Particles only pass freely if there is nothing in the way. Only a tiny nucleus is in the way.', explain: ['A huge nucleus would block many particles.', '', 'Electrons are very light and would barely affect an α particle.', ''] },
        { t: 'check', q: 'Which scientist proposed that electrons move in fixed energy levels?', choices: ['Thomson', 'Rutherford', 'Bohr', 'Dalton'], answer: 2, why: 'Bohr (1913) used the line spectrum of hydrogen to propose fixed energy levels.' },
        { t: 'check', q: 'Which part of Dalton&apos;s theory is still accepted today?', choices: ['Atoms cannot be divided', 'All atoms of an element are identical', 'Atoms are rearranged, not destroyed, in chemical reactions', 'Atoms are solid spheres'], answer: 2, why: 'Subatomic particles disprove indivisibility, and isotopes disprove &quot;identical&quot;. Conservation of atoms in chemical reactions still holds.' },
        { t: 'check', q: 'Which particle was discovered <b>last</b>?', choices: ['electron', 'proton', 'neutron', 'nucleus'], answer: 2, why: 'Chadwick found the neutron in 1932, after the electron (1897) and nucleus (1911).' },
        { t: 'drill', title: 'Gold foil numbers', make: (R) => { const k = R.int(3, 20), N = k * 8000; return { q: `If about 1 in 8000 α particles bounces back, how many of ${N.toLocaleString('en-US')} particles would you expect to bounce back?`, ans: k, show: `${N.toLocaleString('en-US')} ÷ 8000 = <b>${k}</b> particles.` }; } },
        W('Gold foil lab', 'Pick a model and fire α particles at one atom. Compare what the model predicts with what Rutherford observed.', wGoldFoil, [
          { name: 'plum pudding fired', set: (r) => { r.__w.set('plum'); r.__w.run(20); } },
          { name: 'nuclear fired', set: (r) => { r.__w.set('nuclear'); r.__w.run(20); r.__w.run(20); } },
          { name: 'nuclear aimed', set: (r) => { r.__w.set('nuclear'); r.__w.aim(); } }])
      ] }
    ]
  };

  /* ---------- Topic 2: subatomic particles and nuclear symbols ---------- */
  const tParticles = {
    id: 'u2-particles', title: 'Subatomic particles & nuclear symbols', summary: 'Protons, neutrons, electrons, atomic and mass number, and the symbol.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p>An atom has a tiny, dense <b>nucleus</b> made of protons and neutrons, and a cloud of electrons around it. The three particles differ in charge, mass and location.</p>`,
        { t: 'table', caption: 'The three subatomic particles', head: ['Particle', 'Charge', 'Mass (amu)', 'Location'], rowHead: true, rows: [
          ['Proton (' + P + ')', '+1', '1.0073 ≈ 1', 'in the nucleus'],
          ['Neutron (' + N + ')', '0', '1.0087 ≈ 1', 'in the nucleus'],
          ['Electron (' + E + ')', '−1', '0.00055 (about 1/1836 of a proton)', 'outside the nucleus, in the electron cloud']] , note: 'amu = atomic mass unit. A proton or neutron is about 1 amu.' },
        { t: 'key', items: [
          `<b>Atomic number (Z)</b> = number of <b>protons</b>. It sets the <b>identity</b> of the element (6 protons is always carbon).`,
          `<b>Mass number (A)</b> = protons + neutrons. It counts the particles in the nucleus.`,
          `<b>Neutrons</b> = A − Z. Neutrons change the <b>mass</b> but not the identity.`,
          `<b>Charge</b> = protons − electrons. A neutral atom has equal numbers.`,
          `<b>Electrons</b> = Z − charge. Electrons barely add mass; they control reactions.`,
          `Nearly all the atom&apos;s <b>mass</b> is in the nucleus; nearly all its <b>volume</b> is empty space with electrons.`
        ] },
        D('Nuclear symbol (isotope notation): A upper left, Z lower left, charge upper right.', dgSymbol, 'u2-symbol'),
        { t: 'warn', items: [
          `The <b>mass number</b> is a whole number counting particles. It is not the same as the (decimal) atomic mass on the periodic table.`,
          `Charge changes when <b>electrons</b> are gained or lost. Never change the number of protons to make an ion.`,
          `When asked for neutrons, subtract: A − Z. Do <b>not</b> use the atomic mass from the table without rounding.`
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'From the symbol to the counts', problem: `How many protons, neutrons and electrons are in ${nuc('Se', 80, 34, -2)}?`,
          steps: [
            { h: 'Protons = atomic number', html: `The lower number is ${MG.g('34')}, so <b>${MG.f('34')} protons</b> (selenium).` },
            { h: 'Neutrons = A − Z', html: `${MG.g('80')} − ${MG.g('34')} = <b>${MG.f('46')} neutrons</b>.` },
            { h: 'Electrons = Z − charge', html: `The charge is ${MG.g('2−')}, so the ion has 2 <b>extra</b> electrons: 34 − (−2) = <b>${MG.f('36')} electrons</b>.`, why: 'A negative charge means more electrons than protons.' }],
          answer: `34 protons, 46 neutrons, 36 electrons.` },
        { t: 'example', title: 'From the counts to the symbol', problem: `A particle has 26 protons, 30 neutrons and 24 electrons. Write its nuclear symbol and its name.`,
          steps: [
            { h: 'Identify the element', html: `Z = ${MG.g('26')} protons, so the element is <b>iron (Fe)</b>.` },
            { h: 'Mass number', html: `A = protons + neutrons = ${MG.g('26')} + ${MG.g('30')} = ${MG.f('56')}.` },
            { h: 'Charge', html: `Charge = protons − electrons = ${MG.g('26')} − ${MG.g('24')} = ${MG.f('+2')}.` }],
          answer: `${nuc('Fe', 56, 26, 2)}, named iron-56 (an Fe<sup>2+</sup> ion).` },
        { t: 'example', title: 'From the name to the counts', problem: `Find the protons, neutrons and electrons in a phosphorus-31 ion with a charge of 3−.`,
          steps: [
            { h: 'Look up Z', html: `Phosphorus is element ${MG.k('15')}, so 15 protons.` },
            { h: 'Neutrons', html: `The number in the name is the mass number: 31 − 15 = ${MG.f('16')} neutrons.` },
            { h: 'Electrons', html: `15 − (−3) = ${MG.f('18')} electrons (it gained 3).` }],
          answer: `15 protons, 16 neutrons, 18 electrons: ${nuc('P', 31, 15, -3)}.` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which particle determines the identity of an element?', choices: ['electron', 'neutron', 'proton', 'neutron and electron together'], answer: 2, why: 'The number of protons (atomic number) is what makes an atom carbon rather than nitrogen.' },
        { t: 'check', q: 'A particle has 20 protons, 20 neutrons and 18 electrons. What is its charge?', choices: ['0', '+2', '−2', '+20'], answer: 1, why: 'Charge = protons − electrons = 20 − 18 = +2.' },
        { t: 'check', q: 'Which particles make up most of the mass of an atom?', choices: ['protons and electrons', 'neutrons and electrons', 'protons and neutrons', 'electrons only'], answer: 2, why: 'Protons and neutrons are each about 1 amu; an electron is about 1/1836 amu.' },
        { t: 'check', q: 'For the symbol ' + nuc('Br', 81, 35, -1) + ', how many neutrons are there?', choices: ['35', '46', '81', '116'], answer: 1, why: '81 − 35 = 46. The charge changes electrons only, not neutrons.' },
        { t: 'drill', title: 'Count the neutrons', make: (R) => { const e = el(R.pick(POOL)), A = Math.round(e.mass) + R.pick([-1, 0, 1, 2]); return { q: `How many neutrons are in an atom of ${e.name.toLowerCase()}-${A}? (Use the periodic table for Z.)`, ans: A - e.z, hint: 'neutrons = mass number − atomic number', show: `${e.name} has Z = ${e.z}. Neutrons = ${A} − ${e.z} = <b>${A - e.z}</b>.` }; } },
        { t: 'drill', title: 'Count the electrons', make: (R) => { const e = el(R.pick(POOL)), A = Math.round(e.mass), c = R.pick([-2, -1, 1, 2, 3].filter((x) => e.z - x > 0)); return { q: `How many electrons are in the ion ${nuc(e.sym, A, e.z, c)}?`, ans: e.z - c, hint: 'electrons = protons − charge', show: `Protons = ${e.z}. Electrons = ${e.z} − (${sgn(c)}) = <b>${e.z - c}</b>.` }; } },
        W('Particle counter', 'Choose an element, a mass number and a charge. See the counts, the symbol and a drawing of the atom.', wParticles, [
          { name: 'carbon-12', set: (r) => r.__w.set('C', 12, 0) },
          { name: 'barium-137 2+ (6 shells)', set: (r) => r.__w.set('Ba', 137, 2) },
          { name: 'hydrogen ion (no electrons)', set: (r) => r.__w.set('H', 1, 1) },
          { name: 'oxygen-18 2-', set: (r) => r.__w.set('O', 18, -2) }])
      ] }
    ]
  };

  /* ---------- Topic 3: ions ---------- */
  const T3 = [rowFor('Na', 23, 1), rowFor('As', 75, -3), rowFor('I', 127, -1), rowFor('Ca', 40, 2), rowFor('S', 32, -2)];
  const T3S = [['name', 'chg'], ['sym'], ['a', 'p', 'chg'], ['p', 'n', 'e'], ['z', 'n', 'e']], T3H = T3S.map((s) => give(ALL, s));
  const tIons = {
    id: 'u2-ions', title: 'Ions', summary: 'Cations, anions, common charges, and completing tables.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p>An <b>ion</b> is an atom (or group of atoms) with a charge. Atoms become ions by <b>gaining or losing electrons</b>. The protons never change.</p>`,
        D('Sodium loses its one outer electron; chlorine gains one. In each case the protons stay the same.', dgIons, 'u2-ions'),
        { t: 'key', items: [
          `<b>Cation</b> = positive ion: the atom <b>lost</b> electrons (more protons than electrons). Metals form cations.`,
          `<b>Anion</b> = negative ion: the atom <b>gained</b> electrons (more electrons than protons). Nonmetals form anions.`,
          `Charge = protons − electrons, so electrons = protons − charge.`,
          `Cation names keep the element name (sodium ion); anion names end in <b>-ide</b> (chlor<b>ide</b>, ox<b>ide</b>, sulf<b>ide</b>).`,
          `Atoms gain or lose electrons to reach a full outer shell, like the nearest noble gas (8 outer electrons).`
        ] },
        D('Main-group elements make ions with a predictable charge.', dgGroups, 'u2-groups'),
        { t: 'warn', items: [
          `A 2− ion has <b>2 more</b> electrons than protons, not 2 fewer.`,
          `Transition metals often have more than one charge (Fe<sup>2+</sup> and Fe<sup>3+</sup>); the charge is then given in the question.`,
          `The ion has almost the same mass as the atom (electrons are almost massless), so the mass number does not change.`
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Complete the table', problem: `Fill in every blank. Only the highlighted facts are given.` +
          ttable(T3, T3H) ,
          steps: [
            { h: 'Row 1: sodium-23, 1+', html: `Sodium is Z = ${MG.k('11')}. A = 23 so neutrons = 23 − 11 = ${MG.f('12')}. Charge +1 means one electron lost: 11 − 1 = ${MG.f('10')} electrons.` },
            { h: 'Row 2: arsenic, 3−', html: `Z = ${MG.k('33')} (As), A = 75, so neutrons = 75 − 33 = ${MG.f('42')}. Charge −3 means 3 electrons gained: 33 + 3 = ${MG.f('36')}.` },
            { h: 'Row 3: A = 127, 53 protons, 1−', html: `Z = 53 is iodine (I). Neutrons = 127 − 53 = ${MG.f('74')}; electrons = 53 + 1 = ${MG.f('54')}.` },
            { h: 'Row 4: 20 p, 20 n, 18 e', html: `Z = 20 is calcium (Ca). A = 20 + 20 = ${MG.f('40')}. Charge = 20 − 18 = ${MG.f('+2')}.` },
            { h: 'Row 5: Z = 16, 16 n, 18 e', html: `Z = 16 is sulfur (S). A = 16 + 16 = ${MG.f('32')}. Charge = 16 − 18 = ${MG.f('−2')}.`, why: 'Work along each row: first find Z (the element), then use A = p + n and charge = p − e.' }],
          answer: ttable(T3, T3.map(() => [])) },
        { t: 'example', title: 'Same electrons, different atoms', problem: `How many electrons are in an Al<sup>3+</sup> ion, and which noble gas atom has the same number?`,
          steps: [
            { h: 'Start with the neutral atom', html: `Aluminum has Z = ${MG.k('13')}, so a neutral atom has 13 electrons.` },
            { h: 'Apply the charge', html: `3+ means 3 electrons were <b>lost</b>: 13 − 3 = ${MG.f('10')} electrons.` },
            { h: 'Compare with noble gases', html: `Neon (Z = 10) has 10 electrons. Al<sup>3+</sup> and neon have the same electron count (they are <b>isoelectronic</b>), but Al<sup>3+</sup> has 13 protons, so it is not neon.` }],
          answer: `10 electrons, the same number as neon.` },
        { t: 'example', title: 'Predict the ion charge', problem: `Predict the charge of the most common ion of (a) barium, (b) selenium, (c) gallium.`,
          steps: [
            { h: '(a) Barium, group 2', html: `Group 2 loses 2 electrons: ${MG.f('Ba<sup>2+</sup>')}.` },
            { h: '(b) Selenium, group 16', html: `Group 16 gains 2 electrons to fill the outer shell: ${MG.f('Se<sup>2−</sup>')} (selenide).` },
            { h: '(c) Gallium, group 13', html: `Group 13 loses 3 electrons: ${MG.f('Ga<sup>3+</sup>')}.` }],
          answer: `Ba<sup>2+</sup>, Se<sup>2−</sup>, Ga<sup>3+</sup>.` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'How many electrons are in a ' + MG.fm('Mg^2+') + ' ion (Mg: Z = 12)?', choices: ['14', '12', '10', '2'], answer: 2, why: 'A neutral Mg atom has 12 electrons; the 2+ ion lost 2: 12 − 2 = 10.', explain: ['This adds the electrons instead of removing them.', 'That is the neutral atom.', '', ''] },
        { t: 'check', q: 'Sulfur (group 16) usually forms which ion?', choices: ['S<sup>2+</sup>', 'S<sup>2−</sup>', 'S<sup>6−</sup>', 'S<sup>+</sup>'], answer: 1, why: 'Nonmetals gain electrons; group 16 needs 2 to fill its outer shell, so the ion is 2−.' },
        { t: 'check', q: 'A particle has 20 protons and 18 electrons. It is a...', choices: ['cation with charge +2', 'anion with charge −2', 'neutral atom', 'cation with charge +38'], answer: 0, why: 'More protons than electrons gives a positive charge: 20 − 18 = +2, a cation.' },
        { t: 'check', q: 'What is the correct name for the Cl<sup>−</sup> ion?', choices: ['chlorine ion', 'chlorate', 'chloride', 'chlorite'], answer: 2, why: 'Monatomic anions end in <b>-ide</b>: chloride.' },
        { t: 'check', q: 'How do Fe<sup>2+</sup> and Fe<sup>3+</sup> differ?', choices: ['number of protons', 'number of electrons', 'number of neutrons', 'the element'], answer: 1, why: 'Both are iron (26 protons). Fe<sup>3+</sup> lost one more electron than Fe<sup>2+</sup>.' },
        { t: 'drill', title: 'Predict the charge', make: (R) => { const g = { 1: 1, 2: 2, 13: 3, 15: -3, 16: -2, 17: -1 }; const e = el(R.pick(['Li', 'Na', 'K', 'Rb', 'Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Al', 'Ga', 'N', 'P', 'O', 'S', 'Se', 'F', 'Cl', 'Br', 'I'])); const ch = g[e.group]; const ch0 = ['1+', '2+', '3+', '1−', '2−', '3−']; const idx = ch0.indexOf(Math.abs(ch) + (ch > 0 ? '+' : '−')); return { q: `What is the charge on the most common ion of ${e.name.toLowerCase()} (group ${e.group})?`, choices: ch0, ans: idx, show: `Group ${e.group} → ${sgn(ch)} (${ch > 0 ? 'metals lose electrons' : 'nonmetals gain electrons'}).` }; } },
        { t: 'drill', title: 'Electrons in an ion', make: (R) => { const e = el(R.pick(POOL)), c = R.pick([-3, -2, -1, 1, 2, 3].filter((x) => e.z - x > 0)); return { q: `An ion of ${e.name.toLowerCase()} (Z = ${e.z}) has a charge of ${sgn(c)}. How many electrons does it have?`, ans: e.z - c, show: `${e.z} − (${sgn(c)}) = <b>${e.z - c}</b> electrons.` }; } },
        W('Fill-in-the-table practice', 'Each row shows a few facts in bold. Fill in the rest, then check. New tables have new numbers.', wTable, [
          { name: 'new table', set: (r) => r.__w.fresh() },
          { name: 'answers shown', set: (r) => r.__w.reveal() }])
      ] }
    ]
  };

  /* ---------- Topic 4: isotopes ---------- */
  const SPC = [['A', 16, 16, 16], ['B', 16, 18, 18], ['C', 18, 22, 18], ['D', 20, 20, 18]];
  const tIsotopes = {
    id: 'u2-isotopes', title: 'Isotopes', summary: 'Same protons, different neutrons: notation, naming and spotting isotopes.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p><b>Isotopes</b> are atoms of the <b>same element</b> (same number of protons) with <b>different numbers of neutrons</b>, so they have different mass numbers.</p>`,
        D('Three isotopes of carbon. The protons (and electrons) are identical; only the neutron count changes.', dgIsotopes, 'u2-isotopes'),
        { t: 'key', items: [
          `Same <b>atomic number Z</b> (protons), different <b>mass number A</b> (neutrons).`,
          `Two ways to name an isotope: <b>hyphen notation</b> (carbon-14, C-14) or <b>nuclear symbol</b> ${nuc('C', 14, 6, 0)}.`,
          `<b>Chemical properties are the same</b> because chemistry depends on electrons, and isotopes of an element have the same electron count.`,
          `Physical properties that depend on mass (density, how fast atoms move, how stable the nucleus is) differ slightly. Some isotopes are <b>radioactive</b>, such as carbon-14.`,
          `Isotopes are the reason periodic table masses are not whole numbers (next topic).`
        ] },
        { t: 'table', caption: 'Isotope examples', head: ['Isotope', 'Protons', 'Neutrons', 'Comment'], rowHead: true, rows: [
          ['hydrogen-1 (protium)', '1', '0', 'most hydrogen; no neutron'],
          ['hydrogen-2 (deuterium)', '1', '1', 'in &quot;heavy water&quot;'],
          ['hydrogen-3 (tritium)', '1', '2', 'radioactive'],
          ['carbon-12', '6', '6', 'the standard for atomic mass'],
          ['carbon-14', '6', '8', 'radioactive; used for dating']] },
        { t: 'warn', items: [
          `Same <b>mass number</b> but different protons is <b>not</b> an isotope pair. Argon-40 and calcium-40 are different elements.`,
          `A charged and a neutral particle of one isotope (Fe-56 and Fe<sup>2+</sup>-56) are the <b>same isotope</b>; electrons do not matter.`,
          `Isotopes are not &quot;ions&quot;: they differ in neutrons, not electrons.`
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Which two are isotopes?', problem: `Four particles have these counts of subatomic particles. Which two are isotopes of each other, and what is the charge of each?` +
          `<div class="tablewrap"><table class="dt u2tab"><thead><tr><th>Particle</th><th>Protons</th><th>Neutrons</th><th>Electrons</th></tr></thead><tbody>` + SPC.map((s) => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td><td>${s[3]}</td></tr>`).join('') + `</tbody></table></div>`,
          steps: [
            { h: 'Protons identify the element', html: `A and B both have ${MG.n('16')} protons (sulfur). C has 18 (argon) and D has 20 (calcium).` },
            { h: 'Compare the mass numbers', html: `A: 16 + 16 = ${MG.f('32')}. B: 16 + 18 = ${MG.f('34')}. C and D are both ${MG.f('40')}.`, why: 'C and D have the same mass number but different protons, so they are different elements, not isotopes.' },
            { h: 'Pick the pair', html: `A and B: same element, different neutrons (16 versus 18). <b>A and B are isotopes</b> (sulfur-32 and sulfur-34).` },
            { h: 'Charges', html: `Charge = protons − electrons: A: 16 − 16 = <b>0</b>; B: 16 − 18 = <b>−2</b>; C: 18 − 18 = <b>0</b>; D: 20 − 18 = <b>+2</b>.` }],
          answer: `A and B are isotopes. Charges: A 0, B −2, C 0, D +2.` },
        { t: 'example', title: 'Name and write an isotope', problem: `An atom has 38 protons, 50 neutrons and 38 electrons. Give its name, hyphen notation and nuclear symbol, and say how many neutrons strontium-84 has.`,
          steps: [
            { h: 'Element', html: `Z = ${MG.g('38')} is <b>strontium (Sr)</b>.` },
            { h: 'Mass number', html: `A = 38 + 50 = ${MG.f('88')}. Name: <b>strontium-88</b> (Sr-88).` },
            { h: 'Nuclear symbol', html: `${nuc('Sr', 88, 38, 0)} (no charge, because protons = electrons).` },
            { h: 'Strontium-84', html: `Same Z = 38, so neutrons = 84 − 38 = ${MG.f('46')}. It is an isotope of the atom above, with 4 fewer neutrons.` }],
          answer: `strontium-88, ${nuc('Sr', 88, 38, 0)}; strontium-84 has 46 neutrons.` },
        { t: 'example', title: 'Same chemistry, different mass', problem: `Bromine-79 and bromine-81 are both found in nature. How are they the same and different, and will they react differently with sodium?`,
          steps: [
            { h: 'Same', html: `Both have Z = ${MG.k('35')}: 35 protons and, as neutral atoms, 35 electrons.` },
            { h: 'Different', html: `Bromine-79 has 79 − 35 = ${MG.f('44')} neutrons; bromine-81 has 81 − 35 = ${MG.f('46')}. The second is heavier.` },
            { h: 'Chemical behavior', html: `Chemical reactions depend on the electrons (35 in each, in the same arrangement). Both react with sodium in the same way to give Br<sup>−</sup>.` }],
          answer: `Same protons and electrons, different neutrons; identical chemical behavior.` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Isotopes of an element have different...', choices: ['numbers of protons', 'numbers of neutrons', 'atomic numbers', 'chemical properties'], answer: 1, why: 'Isotopes have the same protons (same element) but different neutrons, so different mass numbers.' },
        { t: 'check', q: 'Which pair are isotopes of each other?', choices: ['<sup>14</sup><sub>6</sub>C and <sup>14</sup><sub>7</sub>N', '<sup>24</sup><sub>12</sub>Mg and <sup>26</sup><sub>12</sub>Mg', '<sup>35</sup><sub>17</sub>Cl and <sup>35</sup><sub>17</sub>Cl<sup>−</sup>', '<sup>16</sup><sub>8</sub>O and <sup>19</sup><sub>9</sub>F'], answer: 1, why: 'Only Mg-24 and Mg-26 have the same Z (12) and different A. C-14 and N-14 differ in Z, and the chloride pair is one isotope.' },
        { t: 'check', q: 'Why do isotopes of an element react in the same way?', choices: ['They have the same number of neutrons', 'They have the same number of electrons', 'They have the same mass', 'They are the same particle'], answer: 1, why: 'Chemical behavior depends on electrons; isotopes of an element have the same protons and so the same electron number.' },
        { t: 'check', q: 'How many neutrons does an atom of iodine-131 have? (I: Z = 53)', choices: ['53', '78', '131', '184'], answer: 1, why: '131 − 53 = 78.' },
        { t: 'check', q: 'Which statement about the isotope hydrogen-3 is correct?', choices: ['1 proton, 3 neutrons', '3 protons, 0 neutrons', '1 proton, 2 neutrons', '2 protons, 1 neutron'], answer: 2, why: 'Hydrogen always has 1 proton; mass number 3 means 3 − 1 = 2 neutrons.' },
        { t: 'drill', title: 'Which two are isotopes?', make: (R) => {
          const e = el(R.pick(POOL)), o = MGE.byZ[e.z + R.pick([-2, -1, 1, 2])], o2 = MGE.byZ[e.z + R.pick([3, 4])] || MGE.byZ[e.z - 3];
          const A1 = Math.round(e.mass) + R.pick([-1, 0]), A2 = A1 + R.pick([1, 2, 3]);
          const raw = [{ z: e.z, a: A1, c: R.pick([0, 0, 1]) }, { z: e.z, a: A2, c: R.pick([0, 0, -1]) }, { z: o.z, a: A1, c: 0 }, { z: o2.z, a: A2 + 2, c: 0 }].map((s, i) => Object.assign(s, { id: i }));
          const order = R.shuffle(raw), L = 'ABCD';
          order.forEach((s, i) => { s.L = L[i]; });
          const pr = (a, b) => [a.L, b.L].sort().join(' and ');
          const ans = pr(raw[0], raw[1]), cand = [ans, pr(raw[0], raw[2]), pr(raw[1], raw[3]), pr(raw[2], raw[3])];
          const ch = R.shuffle(cand);
          const rows = order.map((s) => `<tr><td>${s.L}</td><td>${s.z}</td><td>${s.a - s.z}</td><td>${s.z - s.c}</td></tr>`).join('');
          return { q: `Which two particles are isotopes of each other?<div class="tablewrap"><table class="dt u2tab"><thead><tr><th>Particle</th><th>Protons</th><th>Neutrons</th><th>Electrons</th></tr></thead><tbody>${rows}</tbody></table></div>`, choices: ch, ans: ch.indexOf(ans), show: `Isotopes have the <b>same protons</b> and different neutrons. ${ans} both have ${e.z} protons (${e.name.toLowerCase()}) with ${A1 - e.z} and ${A2 - e.z} neutrons. The pair ${pr(raw[0], raw[2])} has the same mass number but different elements.` };
        } },
        { t: 'drill', title: 'Mass number of an isotope', make: (R) => { const e = el(R.pick(POOL)), A = Math.round(e.mass) + R.pick([-1, 0, 1, 2]); return { q: `An isotope of ${e.name.toLowerCase()} has ${A - e.z} neutrons. What is its mass number?`, ans: A, hint: 'mass number = protons + neutrons', show: `${e.name} has ${e.z} protons. A = ${e.z} + ${A - e.z} = <b>${A}</b> (${e.name.toLowerCase()}-${A}).` }; } }
      ] }
    ]
  };

  /* ---------- Topic 5: average atomic mass ---------- */
  const AVG = (L) => L.reduce((s, q) => s + q[0] * q[1] / 100, 0);
  const tAverage = {
    id: 'u2-average', title: 'Average atomic mass', summary: 'Weighted averages from percent abundance, and finding unknowns.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p>An element in nature is a <b>mixture of isotopes</b>. The atomic mass on the periodic table is the <b>weighted average</b> of their masses, where each isotope counts in proportion to its natural abundance. That is why it is not a whole number.</p>`,
        { t: 'rule', title: 'Weighted average', html: MG.eq(`average atomic mass = (mass₁ × fraction₁) + (mass₂ × fraction₂) + ...`) + `<p>fraction = percent ÷ 100. The fractions must add to 1 (percents to 100%).</p>` },
        D('A mass spectrum of boron: 19.9% boron-10 and 80.1% boron-11. The average (10.81) is pulled toward the more abundant isotope.', dgSpectrum, 'u2-spectrum'),
        { t: 'key', items: [
          `Convert each percent to a decimal (divide by 100), multiply by its mass, then <b>add</b>.`,
          `The average must lie <b>between</b> the lightest and heaviest isotope masses, and sits <b>closer to the more abundant</b> one.`,
          `The periodic-table mass of an element is <b>not</b> the mass of any single atom.`,
          `To identify an element from its average mass, find the nearest atomic mass on the periodic table.`,
          `<b>Unknown abundance:</b> let x = fraction of one isotope, the other is (1 − x), then solve x·m<sub>1</sub> + (1 − x)·m<sub>2</sub> = average.`
        ] },
        { t: 'tip', items: [`Estimate first. If isotopes of mass 20 and 22 have an average of 20.2, the lighter isotope must be far more abundant. A calculated answer of 21.6 would be wrong.`] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Two isotopes, identify the element', problem: `An unknown element X has two naturally occurring isotopes: X-69 (60.11%) and X-71 (39.89%). Calculate its average atomic mass and identify it.`,
          steps: [
            { h: 'Percent to decimal', html: `${MG.g('60.11')}% → 0.6011 and ${MG.g('39.89')}% → 0.3989 (sum = 1.0000).` },
            { h: 'Multiply each mass by its fraction', html: `69 × 0.6011 = ${MG.n('41.476')}<br>71 × 0.3989 = ${MG.n('28.322')}` },
            { h: 'Add', html: `41.476 + 28.322 = ${MG.f('69.80')} amu`, why: 'Check: 69.80 is between 69 and 71, and closer to 69 (the more abundant isotope). ✓' },
            { h: 'Identify', html: `The periodic table has ${MG.k('69.72')} for <b>gallium (Ga)</b>, the closest value.` }],
          answer: `${fx(AVG([[69, 60.11], [71, 39.89]]), 2)} amu → gallium (Ga).` },
        { t: 'example', title: 'Three isotopes', problem: `Magnesium has three isotopes: Mg-24 (78.99%), Mg-25 (10.00%) and Mg-26 (11.01%). Calculate the average atomic mass.`,
          steps: [
            { h: 'Check the percents', html: `78.99 + 10.00 + 11.01 = 100.00 ✓` },
            { h: 'Multiply', html: `24 × 0.7899 = ${MG.n('18.958')}<br>25 × 0.1000 = ${MG.n('2.500')}<br>26 × 0.1101 = ${MG.n('2.863')}` },
            { h: 'Add', html: `18.958 + 2.500 + 2.863 = ${MG.f('24.32')} amu`, why: 'The result is close to 24 because Mg-24 is by far the most abundant. Table value: 24.31.' }],
          answer: `${fx(AVG([[24, 78.99], [25, 10.00], [26, 11.01]]), 2)} amu (magnesium, 24.31).` },
        { t: 'example', title: 'Find the unknown abundance', problem: `An element has two isotopes, X-20 and X-22, and the average atomic mass is 20.18 amu. Find the percent abundance of each.`,
          steps: [
            { h: 'Set up with x', html: `Let x = fraction of X-20, so X-22 is (1 − x).` },
            { h: 'Weighted average equation', html: `${MG.eq('20x + 22(1 − x) = ' + MG.g('20.18'))}` },
            { h: 'Solve', html: `22 − 2x = 20.18 → 2x = 1.82 → x = ${MG.f('0.91')}` },
            { h: 'Convert to percents', html: `X-20: <b>91%</b>; X-22: 1 − 0.91 = 0.09 → <b>9%</b>.`, why: 'Check: 20(0.91) + 22(0.09) = 18.2 + 1.98 = 20.18 ✓. The lighter isotope is more abundant, as the average is near 20.' }],
          answer: `X-20 is 91% and X-22 is 9% (this is neon).` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Why is the atomic mass of chlorine on the periodic table 35.45 instead of a whole number?', choices: ['Chlorine atoms contain fractions of neutrons', 'It is the weighted average of its isotopes', 'Electrons add extra mass', 'Chlorine&apos;s mass is measured poorly'], answer: 1, why: 'Natural chlorine is a mixture of chlorine-35 and chlorine-37; the table gives their weighted average.' },
        { t: 'check', q: 'An element has isotopes of mass 10 and 11. Its average mass is 10.8. Which isotope is more abundant?', choices: ['mass 10', 'mass 11', 'both equally', 'cannot tell'], answer: 1, why: '10.8 is much closer to 11, so the heavier isotope dominates.' },
        { t: 'check', q: 'Which could be the average atomic mass of an element with isotopes of mass 63 and 65?', choices: ['62.0', '63.5', '65.5', '128'], answer: 1, why: 'The average must be between 63 and 65.' },
        { t: 'check', q: 'An isotope has an abundance of 24.23%. What decimal do you multiply by its mass?', choices: ['24.23', '2.423', '0.2423', '0.02423'], answer: 2, why: 'Divide the percent by 100: 24.23% = 0.2423.' },
        { t: 'check', q: 'Two isotopes make 78.99% and 11.01% of an element. What is the abundance of the third?', choices: ['10.00%', '90.00%', '11.01%', '1.00%'], answer: 0, why: 'The total must be 100%: 100 − 78.99 − 11.01 = 10.00%.' },
        { t: 'drill', title: 'Average of two isotopes', make: (R) => {
          const s = R.pick(['Li', 'B', 'Ga', 'Br', 'Rb', 'Cl', 'Cu', 'Ag']), d = ISO[s];
          const p1 = Math.min(97, Math.max(3, Math.round((d[4] + R.int(-8, 8)) * 100) / 100)), p2 = Math.round((100 - p1) * 100) / 100, avg = (d[0] * p1 + d[2] * p2) / 100;
          const nr = nearest(avg);
          return { q: `An element has two isotopes: X-${d[0]} (${p1}%) and X-${d[2]} (${p2}%). Calculate the average atomic mass (amu).`, ans: avg, unit: 'amu', hint: 'fractions = percent ÷ 100; multiply, then add',
            show: `${d[0]} × ${(p1 / 100).toFixed(4)} + ${d[2]} × ${(p2 / 100).toFixed(4)} = ${(d[0] * p1 / 100).toFixed(3)} + ${(d[2] * p2 / 100).toFixed(3)} = <b>${f2(avg)} amu</b>. The closest periodic-table value is ${nr.name.toLowerCase()} (${nr.mass.toFixed(2)}).` };
        } },
        { t: 'drill', title: 'Find the abundance', make: (R) => {
          const m1 = R.int(6, 100), dm = R.pick([1, 2]), m2 = m1 + dm, x = R.int(20, 90), avg = m2 - x / 100 * dm;
          return { q: `An element has two isotopes: X-${m1} and X-${m2}. Its average atomic mass is ${f2(avg)} amu. What is the percent abundance of X-${m1}?`, ans: x, unit: '%', hint: `let x = fraction of X-${m1}: ${m1}x + ${m2}(1 − x) = ${f2(avg)}`,
            show: `${m1}x + ${m2}(1 − x) = ${f2(avg)} → ${m2} − ${dm}x = ${f2(avg)} → x = ${(x / 100).toFixed(2)}. X-${m1} is <b>${x}%</b> and X-${m2} is ${100 - x}%.` };
        } },
        { t: 'drill', title: 'Three isotopes', make: (R) => {
          const base = R.int(20, 70), pA = R.int(60, 90), pB = R.int(4, 100 - pA - 3), pC = 100 - pA - pB, avg = (base * pA + (base + 1) * pB + (base + 2) * pC) / 100;
          return { q: `An element has three isotopes: X-${base} (${pA}%), X-${base + 1} (${pB}%) and X-${base + 2} (${pC}%). What is the average atomic mass?`, ans: avg, unit: 'amu', show: `${base}(${pA / 100}) + ${base + 1}(${pB / 100}) + ${base + 2}(${pC / 100}) = <b>${f2(avg)} amu</b>.` };
        } },
        W('Average mass lab', 'Slide the abundance of the lighter isotope and watch the weighted average move. Find the setting that matches the periodic table.', wAverage, [
          { name: 'boron natural', set: (r) => r.__w.set('B', 19.9) },
          { name: 'all light isotope', set: (r) => r.__w.set('Li', 100) },
          { name: 'all heavy isotope', set: (r) => r.__w.set('Br', 0) },
          { name: 'gallium 50/50', set: (r) => r.__w.set('Ga', 50) }])
      ] }
    ]
  };

  /* ---------- Topic 6: density ---------- */
  const DENS = [['magnesium', 1.74], ['aluminum', 2.70], ['titanium', 4.51], ['zinc', 7.14], ['iron', 7.87], ['nickel', 8.90], ['copper', 8.96], ['silver', 10.49], ['lead', 11.34], ['gold', 19.3]];
  const nearMetal = (d) => DENS.reduce((a, q) => (Math.abs(q[1] - d) < Math.abs(a[1] - d) ? q : a));
  const tDensity = {
    id: 'u2-density', title: 'Density', summary: 'mass ÷ volume, displacement, floating, and identifying a metal.',
    sections: [
      { title: 'Learn it', blocks: [
        `<p><b>Density</b> tells how much mass is packed into a given volume. It is a property of the <b>substance</b>, not of the size of the sample: a pin and a bar of iron have the same density.</p>`,
        { t: 'rule', title: 'Density', html: MG.eq(`density = ${MG.frac('mass', 'volume')}  or  D = ${MG.frac('m', 'V')}`) + `<p>Rearranged: <b>m = D × V</b> and <b>V = m ÷ D</b>.</p>` },
        { t: 'key', items: [
          `Units: solids <b>g/cm³</b>, liquids <b>g/mL</b>. Since <b>1 mL = 1 cm³</b>, g/mL and g/cm³ are the same size. Water is 1.00 g/mL.`,
          `<b>Regular solid:</b> volume = length × width × height. <b>Irregular solid:</b> use <b>water displacement</b>.`,
          `Water displacement: <b>V(solid) = V(final) − V(initial)</b> (the solid must sink and be fully under water).`,
          `<b>Floats</b> if its density is less than the liquid&apos;s, <b>sinks</b> if it is greater. Water is 1.00 g/cm³.`,
          `Density identifies a substance: compare a measured value with a table of known densities.`
        ] },
        D('Water displacement: the water level rises by exactly the volume of the solid.', dgDisplace, 'u2-displace'),
        { t: 'table', caption: 'Densities at room temperature', head: ['Substance', 'Density (g/cm³)', 'Substance', 'Density (g/cm³)'], rows: [
          ['water', '1.00', 'iron', '7.87'], ['ice', '0.92', 'nickel', '8.90'], ['magnesium', '1.74', 'copper', '8.96'], ['aluminum', '2.70', 'silver', '10.49'], ['titanium', '4.51', 'lead', '11.34'], ['zinc', '7.14', 'gold', '19.3']] }
      ] },
      { title: 'Floating & sig figs', blocks: [
        D('The same water, two outcomes. Less dense floats; more dense sinks.', dgFloat, 'u2-float'),
        { t: 'key', title: 'Sig fig rules for density', items: [
          `Dividing: the answer has the same number of sig figs as the <b>least precise</b> measurement (mass or volume).`,
          `Displacement uses subtraction first: 35.4 mL − 21.0 mL = 14.4 mL (<b>3</b> sig figs: keep the decimal places, then count digits).`,
          `Report the final answer only after all steps, rounding once at the end.`
        ] },
        { t: 'warn', items: [
          `Do not use the <b>final</b> volume as the volume of the solid. Subtract the starting water volume.`,
          `A heavy object can float (a steel ship) and a light object can sink. <b>Density</b>, not mass, decides.`,
          `Density does not change if you cut the sample in half: mass and volume both halve.`
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Density by displacement', problem: `A student finds the mass of an unknown metal sample: <b>129.0 g</b>. She adds it to a graduated cylinder holding <b>21.0 mL</b> of water; the level rises to <b>35.4 mL</b>. Calculate the density and identify the metal using the table.`,
          steps: [
            { h: 'Volume of the solid', html: `V = final − initial = ${MG.g('35.4')} − ${MG.g('21.0')} = ${MG.f('14.4')} mL = 14.4 cm³.` },
            { h: 'Density = mass ÷ volume', html: `${MG.frac(MG.g('129.0') + ' g', MG.g('14.4') + ' cm³')} = ${MG.f('8.96 g/cm³')}`, why: 'Both numbers have 3 or more sig figs, so the answer keeps 3.' },
            { h: 'Compare with the table', html: `The table lists ${MG.k('copper')} as 8.96 g/cm³ (nickel is 8.90, a close second).` }],
          answer: `${MG.fmtText(129.0 / 14.4, 3)} g/cm³: the metal is copper.` },
        { t: 'example', title: 'Density of a block', problem: `A rectangular block measures 2.50 cm × 4.00 cm × 1.50 cm and has a mass of 40.2 g. Find its density and say whether it floats in water.`,
          steps: [
            { h: 'Volume = L × W × H', html: `2.50 × 4.00 × 1.50 = ${MG.f('15.0')} cm³.` },
            { h: 'Density', html: `${MG.frac('40.2 g', '15.0 cm³')} = ${MG.f('2.68 g/cm³')}` },
            { h: 'Identify and test', html: `2.68 is closest to <b>aluminum</b> (2.70). It is greater than 1.00, so it <b>sinks</b>.` }],
          answer: `2.68 g/cm³ (aluminum); it sinks.` },
        { t: 'example', title: 'Use density as a conversion', problem: `A student needs 250.0 g of ethanol (density 0.789 g/mL). What volume should she measure?`,
          steps: [
            { h: 'Rearrange', html: `V = m ÷ D` },
            { h: 'Substitute', html: `V = ${MG.frac(MG.g('250.0') + ' g', MG.k('0.789') + ' g/mL')} = ${MG.f('317 mL')}`, why: '0.789 has 3 sig figs, so 3 are kept (316.9 rounds to 317).' }],
          answer: `317 mL of ethanol.` },
        { t: 'example', title: 'Float or sink?', problem: `A piece of wax has a mass of 12.5 g and a volume of 14.0 mL. Will it float in water?`,
          steps: [
            { h: 'Density', html: `12.5 ÷ 14.0 = ${MG.f('0.893 g/mL')}` },
            { h: 'Compare with water', html: `0.893 < 1.00 g/mL, so the wax is less dense than water.` }],
          answer: `It floats, with about 89% of its volume under water.` }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'A 20.0 g sample has a volume of 4.0 cm³. What is its density?', choices: ['5.0 g/cm³', '5.00 g/cm³', '0.20 g/cm³', '80 g/cm³'], answer: 0, why: '20.0 ÷ 4.0 = 5.0; the volume has only 2 sig figs, so the answer is 5.0 g/cm³.' },
        { t: 'check', q: 'A solid is added to 40.0 mL of water and the level rises to 52.5 mL. What is the volume of the solid?', choices: ['40.0 mL', '52.5 mL', '12.5 mL', '92.5 mL'], answer: 2, why: 'Volume = 52.5 − 40.0 = 12.5 mL.' },
        { t: 'check', q: 'An object has a density of 0.85 g/mL. In water it will...', choices: ['sink', 'float', 'dissolve', 'stay at the bottom, then rise'], answer: 1, why: '0.85 is less than water&apos;s 1.00 g/mL, so it floats.' },
        { t: 'check', q: 'A piece of copper is cut in half. What happens to its density?', choices: ['It doubles', 'It halves', 'It stays the same', 'It becomes zero'], answer: 2, why: 'Mass and volume both halve, so the ratio is unchanged.' },
        { t: 'check', q: 'Which metal has the highest density of these?', choices: ['aluminum', 'iron', 'copper', 'lead'], answer: 3, why: 'Lead is 11.34 g/cm³, higher than copper 8.96, iron 7.87 and aluminum 2.70.' },
        { t: 'drill', title: 'Density from displacement', make: (R) => {
          const m = R.pick(DENS.slice(1)), V = R.num(4, 18, 3), i = R.num(20, 40, 3), mass = MG.round(m[1] * V, 3), fin = Math.round((i + V) * 10) / 10, vv = fin - Math.round(i * 10) / 10, d = mass / vv, nm = nearMetal(d);
          return { q: `A ${mass} g metal is lowered into ${Math.round(i * 10) / 10} mL of water. The water rises to ${fin} mL. Find the density (g/cm³).`, ans: d, unit: 'g/cm³', hint: 'volume = final − initial', show: `V = ${fin} − ${Math.round(i * 10) / 10} = ${fx(vv, 1)} mL. D = ${mass} ÷ ${fx(vv, 1)} = <b>${MG.fmtText(d, 3)} g/cm³</b>. Closest metal in the table: ${nm[0]} (${nm[1]} g/cm³).` };
        } },
        { t: 'drill', title: 'Mass from density', make: (R) => { const m = R.pick(DENS), V = R.num(5, 60, 3); const mass = m[1] * V; return { q: `What is the mass of ${V} cm³ of ${m[0]} (density ${m[1]} g/cm³)?`, ans: mass, unit: 'g', hint: 'm = D × V', show: `m = ${m[1]} × ${V} = <b>${MG.fmtText(mass, 3)} g</b>.` }; } },
        { t: 'drill', title: 'Identify the metal', make: (R) => { const m = R.pick(DENS), V = R.num(8, 40, 3), mass = MG.round(m[1] * V, 3), d = mass / V, ch = R.shuffle([m[0]].concat(R.pickN(DENS.filter((x) => x[0] !== m[0]).map((x) => x[0]), 3))); return { q: `A sample of metal has a mass of ${mass} g and a volume of ${V} cm³. Which metal is it? (Use the table above.)`, choices: ch, ans: ch.indexOf(m[0]), show: `D = ${mass} ÷ ${V} = ${MG.fmtText(d, 3)} g/cm³, which matches <b>${m[0]}</b> (${m[1]} g/cm³).` }; } },
        W('Density lab', 'Pick a material and the size of a block. See the mass, volume and density, and whether it floats in water.', wDensity, [
          { name: 'iron block', set: (r) => r.__w.set('Iron', 4, 3, 2) },
          { name: 'ice floats', set: (r) => r.__w.set('Ice', 6, 5, 4) },
          { name: 'big gold block', set: (r) => r.__w.set('Gold', 10, 10, 10) },
          { name: 'tiny pine wood', set: (r) => r.__w.set('Pine wood', 1, 1, 1) }])
      ] }
    ]
  };

  MG.registerUnit({
    id: 'u2', num: 2, short: 'Atoms', title: 'Atomic History, Structure and Isotopes', color: '#0a8a7a',
    tagline: 'How we found out what atoms are made of, how to count their particles, and how mass and density are measured.',
    skills: [
      'Describe the experiments and discoveries of Dalton, Thomson, Rutherford, Bohr and the quantum model',
      'Explain what the gold foil experiment showed about the nucleus',
      'State the charge, mass and location of protons, neutrons and electrons',
      'Write and read nuclear (isotope) symbols and hyphen notation',
      'Find protons, neutrons and electrons for atoms and ions, and complete tables',
      'Identify isotopes and explain why they behave alike chemically',
      'Calculate average atomic mass from percent abundance and find unknown abundances',
      'Calculate density, use water displacement, and decide if an object floats or sinks'
    ],
    topics: [tHistory, tParticles, tIons, tIsotopes, tAverage, tDensity]
  });
})();
