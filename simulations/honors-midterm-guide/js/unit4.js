/* Unit 4: Chemical bonding, Lewis structures, molecular shape and nomenclature */
(function () {
  'use strict';
  const { fm, g, f, k, n } = MG, C = SV.C, E = MGE, h = MG.h;
  const val = (s) => E.valence(E.bySym[s].z);
  const en = (s) => E.bySym[s].en;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => a * b / gcd(a, b);
  const MINUS = '−';
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const normAns = (s) => String(s).toLowerCase().replace(/\s+/g, '');

  /* ================= Lewis dot drawing ================= */
  // dots on the four sides of an atom symbol: n valence electrons -> {N,E,S,W} counts
  function sideCounts(num) {
    const c = { N: 0, E: 0, S: 0, W: 0 };
    if (num === 1) { c.E = 1; return c; }
    c.N = Math.min(2, num); let r = num - c.N;
    ['E', 'S', 'W'].forEach((s) => { if (r > 0) { c[s] = 1; r--; } });
    ['E', 'S', 'W'].forEach((s) => { if (r > 0) { c[s] = 2; r--; } });
    return c;
  }
  function dotsAt(b, cx, cy, side, num, hw) {
    if (!num) return;
    const vert = side === 'N' || side === 'S', d = vert ? 17 : hw + 9;
    const ax = side === 'E' ? d : side === 'W' ? -d : 0, ay = side === 'S' ? d : side === 'N' ? -d : 0;
    (num === 1 ? [0] : [-4.5, 4.5]).forEach((o) => b.circle(cx + ax + (vert ? o : 0), cy + ay + (vert ? 0 : o), 2.4, { fill: C.ink, stroke: 'none', sw: 0 }));
  }
  function lewisAtom(b, cx, cy, sym, num, sideOverride) {
    const hw = SV.tw(sym, 20, 700) / 2;
    b.text(cx, cy + 7, sym, { size: 20, weight: 700 });
    const c = sideCounts(num);
    if (sideOverride && num === 1) { c.E = 0; c[sideOverride] = 1; }
    ['N', 'E', 'S', 'W'].forEach((s) => dotsAt(b, cx, cy, s, c[s], hw));
    return hw;
  }
  // an ion in brackets with its charge. num = dots shown inside (8 for an anion, 0 for a cation)
  function lewisIon(b, cx, cy, sym, num, charge) {
    const hw = SV.tw(sym, 20, 700) / 2, half = hw + (num ? 22 : 13);
    lewisAtom(b, cx, cy, sym, num);
    const t = 5, y1 = cy - 27, y2 = cy + 27;
    b.poly([[cx - half + t, y1], [cx - half, y1], [cx - half, y2], [cx - half + t, y2]], { sw: 1.8 });
    b.poly([[cx + half - t, y1], [cx + half, y1], [cx + half, y2], [cx + half - t, y2]], { sw: 1.8 });
    b.text(cx + half + 6, cy - 17, charge, { size: 15, anchor: 'start', weight: 700 });
  }
  const chg = (q) => (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : MINUS);

  /* ---- charges of main-group ions from the group number ---- */
  const MET = ['Li', 'Na', 'K', 'Rb', 'Cs', 'Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Al'];
  const NONM = ['N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I'];
  const mCharge = (s) => { const gr = E.bySym[s].group; return gr <= 2 ? gr : gr - 10; };
  const xCharge = (s) => E.bySym[s].group - 18;
  const ANION_ROOT = { N: 'nitride', P: 'phosphide', O: 'oxide', S: 'sulfide', F: 'fluoride', Cl: 'chloride', Br: 'bromide', I: 'iodide' };
  const ELNAME = (s) => E.bySym[s].name.toLowerCase();
  function pairFormula(m, x) {
    const c = mCharge(m), d = -xCharge(x), L = lcm(c, d), a = L / c, bb = L / d;
    return { c, d, L, a, b: bb, formula: m + (a > 1 ? a : '') + x + (bb > 1 ? bb : ''), name: cap(ELNAME(m)) + ' ' + ANION_ROOT[x] };
  }
  // the electron-transfer Lewis diagram for a metal M and a nonmetal X
  function transferSvg(m, x) {
    const P = pairFormula(m, x), W = 680, H = 236, step = 96, gap = 44;
    const cols = P.a + P.b, total = cols * step + gap, x0 = (W - total) / 2 + step / 2;
    const px = (i) => x0 + i * step + (i >= P.a ? gap : 0);
    const bd = SV.make(W, H, { title: 'Electron transfer: ' + m + ' and ' + x, desc: P.a + ' ' + m + ' atoms give electrons to ' + P.b + ' ' + x + ' atoms, making ions with full outer shells.' });
    bd.text(14, 84, 'Before', { anchor: 'start', size: 14, weight: 700, fill: C.muted });
    bd.text(14, 204, 'After', { anchor: 'start', size: 14, weight: 700, fill: C.muted });
    for (let i = 0; i < cols; i++) {
      const isM = i < P.a, sym = isM ? m : x;
      lewisAtom(bd, px(i), 78, sym, isM ? P.c : 8 + xCharge(x));
      bd.line(px(i), 114, px(i), 152, { arrow: 'end', stroke: C.accent });
      lewisIon(bd, px(i), 198, sym, isM ? 0 : 8, chg(isM ? P.c : xCharge(x)));
    }
    const xa = px(P.a - 1) + 36, xb = px(P.a) - 36;
    bd.line(xa, 78, xb, 78, { arrow: 'end', stroke: C.k, sw: 2 });
    bd.text((xa + xb) / 2, 66, 'e' + '^{-}', { size: 14, fill: C.k, weight: 700 });
    return bd.html();
  }

  /* ---- Lewis structures of molecules ---- */
  // d = {f, name, atoms:[[sym,x,y]], bonds:[[i,j]], conv:[[i,j]] (move a lone pair of j into a bond with i), central:index}
  const MOLS = {
    H2O: { f: 'H2O', name: 'water', atoms: [['O', 0, 0], ['H', -1, 0], ['H', 1, 0]], bonds: [[0, 1], [0, 2]] },
    NH3: { f: 'NH3', name: 'ammonia', atoms: [['N', 0, 0], ['H', -1, 0], ['H', 1, 0], ['H', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3]] },
    CH4: { f: 'CH4', name: 'methane', atoms: [['C', 0, 0], ['H', -1, 0], ['H', 1, 0], ['H', 0, -1], ['H', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    CO2: { f: 'CO2', name: 'carbon dioxide', atoms: [['C', 0, 0], ['O', -1, 0], ['O', 1, 0]], bonds: [[0, 1], [0, 2]], conv: [[0, 1], [0, 2]] },
    O2: { f: 'O2', name: 'oxygen', atoms: [['O', -0.5, 0], ['O', 0.5, 0]], bonds: [[0, 1]], conv: [[1, 0]] },
    N2: { f: 'N2', name: 'nitrogen', atoms: [['N', -0.5, 0], ['N', 0.5, 0]], bonds: [[0, 1]], conv: [[1, 0], [1, 0]] },
    HF: { f: 'HF', name: 'hydrogen fluoride', atoms: [['H', -0.5, 0], ['F', 0.5, 0]], bonds: [[0, 1]] },
    HCN: { f: 'HCN', name: 'hydrogen cyanide', atoms: [['C', 0, 0], ['H', -1, 0], ['N', 1, 0]], bonds: [[0, 1], [0, 2]], conv: [[0, 2], [0, 2]] },
    CH3OH: { f: 'CH3OH', name: 'methanol', atoms: [['C', 0, 0], ['H', 0, -1], ['H', 0, 1], ['H', -1, 0], ['O', 1, 0], ['H', 2, 0]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5]] },
    SO2: { f: 'SO2', name: 'sulfur dioxide', atoms: [['S', 0, 0], ['O', -1, 0], ['O', 1, 0]], bonds: [[0, 1], [0, 2]], conv: [[0, 1]] },
    C2H4: { f: 'C2H4', name: 'ethene', atoms: [['C', 0, 0], ['C', 1, 0], ['H', 0, -1], ['H', 0, 1], ['H', 1, -1], ['H', 1, 1]], bonds: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5]], conv: [[1, 0]] },
    C2H2: { f: 'C2H2', name: 'ethyne', atoms: [['C', 0, 0], ['C', 1, 0], ['H', -1, 0], ['H', 2, 0]], bonds: [[0, 1], [0, 2], [1, 3]], conv: [[1, 0], [1, 0]] },
    CH2O: { f: 'CH2O', name: 'methanal (formaldehyde)', atoms: [['C', 0, 0], ['O', 1, 0], ['H', 0, -1], ['H', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3]], conv: [[0, 1]] },
    CCl4: { f: 'CCl4', name: 'carbon tetrachloride', atoms: [['C', 0, 0], ['Cl', -1, 0], ['Cl', 1, 0], ['Cl', 0, -1], ['Cl', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    PCl3: { f: 'PCl3', name: 'phosphorus trichloride', atoms: [['P', 0, 0], ['Cl', -1, 0], ['Cl', 1, 0], ['Cl', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3]] },
    H2S: { f: 'H2S', name: 'hydrogen sulfide', atoms: [['S', 0, 0], ['H', -1, 0], ['H', 1, 0]], bonds: [[0, 1], [0, 2]] },
    COCl2: { f: 'COCl2', name: 'phosgene', atoms: [['C', 0, 0], ['O', 0, -1], ['Cl', -1, 0], ['Cl', 1, 0]], bonds: [[0, 1], [0, 2], [0, 3]], conv: [[0, 1]] },
    NF3: { f: 'NF3', name: 'nitrogen trifluoride', atoms: [['N', 0, 0], ['F', -1, 0], ['F', 1, 0], ['F', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3]] },
    BF3: { f: 'BF3', name: 'boron trifluoride (an exception)', atoms: [['B', 0, 0], ['F', -1, 0], ['F', 1, 0], ['F', 0, 1]], bonds: [[0, 1], [0, 2], [0, 3]], note: 'Boron is happy with only 6 electrons: BF3 is an octet exception, so nothing more is moved.' }
  };
  // the five stages of building a Lewis structure, computed from the skeleton
  function stagesOf(d) {
    const A = d.atoms.map((a) => ({ s: a[0], x: a[1], y: a[2] })), deg = A.map(() => 0);
    d.bonds.forEach(([i, j]) => { deg[i]++; deg[j]++; });
    const T = A.reduce((t, a) => t + val(a.s), 0), nb = d.bonds.length;
    let P = (T - 2 * nb) / 2; const left2 = P, lp3 = A.map(() => 0);
    A.forEach((a, i) => { if (deg[i] === 1 && a.s !== 'H') { const t = Math.min(3, P); lp3[i] = t; P -= t; } });
    const left3 = P, lp4 = lp3.slice();
    A.forEach((a, i) => { if (deg[i] > 1 && a.s !== 'H') { const t = Math.min(Math.max(0, (8 - 2 * deg[i]) / 2), P); lp4[i] += t; P -= t; } });
    const ord = d.bonds.map(() => 1), lp5 = lp4.slice();
    (d.conv || []).forEach(([i, j]) => { const q = d.bonds.findIndex(([a, c]) => (a === i && c === j) || (a === j && c === i)); ord[q]++; lp5[j]--; });
    const around = (lp, od) => A.map((a, i) => 2 * lp[i] + 2 * d.bonds.reduce((t, bd, q) => t + ((bd[0] === i || bd[1] === i) ? od[q] : 0), 0));
    return { A, T, nb, left2, left3, left4: P, lp3, lp4, lp5, ord, one: d.bonds.map(() => 1), around };
  }
  // draw a molecule: atoms [{s,x,y}], bonds [[i,j]], orders, lone pairs per atom
  function drawMol(b, A, bonds, ords, lps, o) {
    o = o || {}; const u = o.u || 70, ox = o.ox || 0, oy = o.oy || 0, size = 22;
    const Pp = A.map((a) => ({ x: ox + a.x * u, y: oy + a.y * u, hw: SV.tw(a.s, size, 700) / 2 }));
    const used = A.map(() => ({}));
    bonds.forEach(([i, j], q) => {
      const dx = Pp[j].x - Pp[i].x, dy = Pp[j].y - Pp[i].y, horiz = Math.abs(dx) > Math.abs(dy);
      const sg = horiz ? Math.sign(dx) : Math.sign(dy);
      used[i][horiz ? (sg > 0 ? 'E' : 'W') : (sg > 0 ? 'S' : 'N')] = 1; used[j][horiz ? (sg > 0 ? 'W' : 'E') : (sg > 0 ? 'N' : 'S')] = 1;
      const gi = horiz ? Pp[i].hw + 8 : 15, gj = horiz ? Pp[j].hw + 8 : 15, od = ords[q];
      (od === 1 ? [0] : od === 2 ? [-3.5, 3.5] : [-5, 0, 5]).forEach((off) => {
        if (horiz) b.line(Pp[i].x + sg * gi, Pp[i].y + off, Pp[j].x - sg * gj, Pp[j].y + off, { sw: 2 });
        else b.line(Pp[i].x + off, Pp[i].y + sg * gi, Pp[j].x + off, Pp[j].y - sg * gj, { sw: 2 });
      });
    });
    A.forEach((a, i) => {
      b.text(Pp[i].x, Pp[i].y + 8, a.s, { size, weight: 700 });
      const free = ['N', 'S', 'W', 'E'].filter((s) => !used[i][s]);
      for (let t = 0; t < (lps[i] || 0) && t < free.length; t++) dotsAt(b, Pp[i].x, Pp[i].y + 1, free[t], 2, Pp[i].hw);
    });
  }
  function molSvg(d, stage) {
    const S = stagesOf(d), u = 70, xs = S.A.map((a) => a.x), ys = S.A.map((a) => a.y);
    const W = 520, H = Math.max(190, (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * u + 120);
    const ox = W / 2 - (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2 * u, oy = H / 2 - (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2 * u;
    const bd = SV.make(W, H, { title: 'Lewis structure of ' + d.f + ' (step ' + stage + ')', desc: 'Atoms, bonds and lone pairs of ' + d.name });
    const bonds = stage >= 2 ? d.bonds : [];
    const ords = stage >= 5 ? S.ord : S.one, lps = stage >= 5 ? S.lp5 : stage >= 4 ? S.lp4 : stage >= 3 ? S.lp3 : S.A.map(() => 0);
    drawMol(bd, S.A, bonds, ords, lps, { u, ox, oy });
    return bd.html();
  }
  // a few finished structures side by side
  function gallerySvg(keys, W, H, title) {
    const bd = SV.make(W, H, { title, desc: 'Finished Lewis structures with bonds and lone pairs' }), cw = W / keys.length;
    keys.forEach((kk, i) => {
      const d = MOLS[kk], S = stagesOf(d), xs = S.A.map((a) => a.x), ys = S.A.map((a) => a.y), u = 62;
      const ox = cw * (i + 0.5) - (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2 * u, oy = H / 2 - 8 - (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2 * u;
      drawMol(bd, S.A, d.bonds, S.ord, S.lp5, { u, ox, oy });
      bd.text(cw * (i + 0.5), H - 14, d.f.replace(/(\d)/g, '_{$1}'), { size: 15, weight: 700, fill: C.muted });
    });
    return bd.html();
  }

  /* ---- VSEPR shapes ---- */
  const SHAPES = {
    linear: { name: 'linear', ang: '180°', dom: 2, lig: [[-1, 0, 'l'], [1, 0, 'l']], lps: [] },
    trigplanar: { name: 'trigonal planar', ang: '120°', dom: 3, lig: [[0, -1, 'l'], [-0.866, 0.5, 'l'], [0.866, 0.5, 'l']], lps: [] },
    bent3: { name: 'bent', ang: 'a little less than 120°', dom: 3, lig: [[-0.866, 0.5, 'l'], [0.866, 0.5, 'l']], lps: [0] },
    tetra: { name: 'tetrahedral', ang: '109.5°', dom: 4, lig: [[0, -1, 'l'], [-0.866, 0.5, 'l'], [0.866, 0.5, 'w'], [0.95, -0.3, 'd']], lps: [] },
    pyramid: { name: 'trigonal pyramidal', ang: 'a little less than 109.5° (about 107°)', dom: 4, lig: [[-0.8, 0.6, 'l'], [0.8, 0.6, 'd'], [0, 1, 'w']], lps: [0] },
    bent4: { name: 'bent', ang: 'less than 109.5° (about 104.5°)', dom: 4, lig: [[-0.79, 0.61, 'l'], [0.79, 0.61, 'l']], lps: [-38, 38] }
  };
  // draw a ball-and-stick shape centred at (cx, cy)
  function shapeFig(b, cx, cy, key, cen, ligs) {
    const S = SHAPES[key], L = 58, rc = 17, rl = 15;
    S.lig.forEach((v, i) => {
      const len = Math.hypot(v[0], v[1]), ux = v[0] / len, uy = v[1] / len, ex = cx + ux * L, ey = cy + uy * L;
      const sx = cx + ux * rc, sy = cy + uy * rc, tx = cx + ux * (L - rl), ty = cy + uy * (L - rl);
      if (v[2] === 'w') b.poly([[sx, sy], [tx - uy * 5, ty + ux * 5], [tx + uy * 5, ty - ux * 5]], { close: true, fill: C.ink, stroke: 'none', sw: 0 });
      else if (v[2] === 'd') b.line(sx, sy, tx, ty, { sw: 2, dash: '4 3' });
      else b.line(sx, sy, tx, ty, { sw: 2 });
      b.circle(ex, ey, rl, { fill: C.panel, stroke: C.ink, sw: 1.5 });
      b.text(ex, ey + 5, ligs[i] || '', { size: 14, weight: 700 });
    });
    b.circle(cx, cy, rc, { fill: C.panel2, stroke: C.accent, sw: 2 });
    b.text(cx, cy + 5, cen, { size: 15, weight: 700 });
    const lpAng = S.lps.length ? S.lps : [];
    lpAng.forEach((ang) => {
      const a = ang * Math.PI / 180, r = 28, mx = cx + r * Math.sin(a), my = cy - r * Math.cos(a), px = Math.cos(a), py = Math.sin(a);
      [-4.5, 4.5].forEach((o) => b.circle(mx + px * o, my + py * o, 2.4, { fill: C.k, stroke: 'none', sw: 0 }));
    });
  }
  function shapesSvg() {
    const bd = SV.make(690, 484, { title: 'The six basic VSEPR shapes', desc: 'Linear, trigonal planar, bent, tetrahedral, trigonal pyramidal and bent molecules with bond angles' });
    const P = [
      ['linear', 'CO_{2}', 'C', ['O', 'O'], 'Linear · 180°', '2 bonded groups, 0 lone pairs'],
      ['trigplanar', 'BF_{3}', 'B', ['F', 'F', 'F'], 'Trigonal planar · 120°', '3 bonded groups, 0 lone pairs'],
      ['bent3', 'SO_{2}', 'S', ['O', 'O'], 'Bent · about 119°', '2 bonds + 1 lone pair'],
      ['tetra', 'CH_{4}', 'C', ['H', 'H', 'H', 'H'], 'Tetrahedral · 109.5°', '4 bonds, 0 lone pairs'],
      ['pyramid', 'NH_{3}', 'N', ['H', 'H', 'H'], 'Trigonal pyramidal · 107°', '3 bonds + 1 lone pair'],
      ['bent4', 'H_{2}O', 'O', ['H', 'H'], 'Bent · 104.5°', '2 bonds + 2 lone pairs']
    ];
    P.forEach((p, i) => {
      const cx = 115 + (i % 3) * 230, y0 = Math.floor(i / 3) * 224;
      bd.text(cx, y0 + 22, p[1] + ': ' + p[4].split(' · ')[0], { size: 15, weight: 700 });
      shapeFig(bd, cx, y0 + 100, p[0], p[2], p[3]);
      bd.text(cx, y0 + 206, p[4].split(' · ')[1], { size: 14, weight: 700, fill: C.accent });
      bd.text(cx, y0 + 224, p[5], { size: 12.5, fill: C.muted });
    });
    bd.text(345, 476, 'Orange dots = lone pairs. Solid wedge = bond toward you. Dashed bond = away from you.', { size: 12.5, fill: C.muted });
    return bd.html();
  }

  /* ================= ions, formulas and names ================= */
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const cat = (fx, q, name, o) => Object.assign({ f: fx, q, name }, o);
  const CATS = [
    cat('Li', 1, 'lithium'), cat('Na', 1, 'sodium'), cat('K', 1, 'potassium'), cat('Ag', 1, 'silver'), cat('Mg', 2, 'magnesium'), cat('Ca', 2, 'calcium'),
    cat('Sr', 2, 'strontium'), cat('Ba', 2, 'barium'), cat('Zn', 2, 'zinc'), cat('Al', 3, 'aluminum'), cat('NH4', 1, 'ammonium', { poly: 1 }),
    cat('Fe', 2, 'iron', { rom: 1 }), cat('Fe', 3, 'iron', { rom: 1 }), cat('Cu', 1, 'copper', { rom: 1 }), cat('Cu', 2, 'copper', { rom: 1 }),
    cat('Pb', 2, 'lead', { rom: 1 }), cat('Pb', 4, 'lead', { rom: 1 }), cat('Sn', 2, 'tin', { rom: 1 }), cat('Sn', 4, 'tin', { rom: 1 }),
    cat('Co', 2, 'cobalt', { rom: 1 }), cat('Co', 3, 'cobalt', { rom: 1 }), cat('Cr', 3, 'chromium', { rom: 1 }), cat('Mn', 2, 'manganese', { rom: 1 }), cat('Ni', 2, 'nickel', { rom: 1 })
  ];
  const an = (fx, q, name, o) => Object.assign({ f: fx, q, name }, o);
  const MONO = [an('F', -1, 'fluoride'), an('Cl', -1, 'chloride'), an('Br', -1, 'bromide'), an('I', -1, 'iodide'), an('O', -2, 'oxide'), an('S', -2, 'sulfide'), an('N', -3, 'nitride'), an('P', -3, 'phosphide')];
  const POLY = [
    an('NH4', 1, 'ammonium', { poly: 1, cation: 1 }), an('OH', -1, 'hydroxide', { poly: 1 }), an('NO3', -1, 'nitrate', { poly: 1 }), an('NO2', -1, 'nitrite', { poly: 1 }),
    an('SO4', -2, 'sulfate', { poly: 1 }), an('SO3', -2, 'sulfite', { poly: 1 }), an('PO4', -3, 'phosphate', { poly: 1 }), an('PO3', -3, 'phosphite', { poly: 1 }),
    an('CO3', -2, 'carbonate', { poly: 1 }), an('HCO3', -1, 'hydrogen carbonate (bicarbonate)', { poly: 1 }), an('HSO4', -1, 'hydrogen sulfate (bisulfate)', { poly: 1 }),
    an('H2PO4', -1, 'dihydrogen phosphate', { poly: 1 }), an('HPO4', -2, 'hydrogen phosphate', { poly: 1 }), an('C2H3O2', -1, 'acetate', { poly: 1 }),
    an('ClO4', -1, 'perchlorate', { poly: 1 }), an('ClO3', -1, 'chlorate', { poly: 1 }), an('ClO2', -1, 'chlorite', { poly: 1 }), an('ClO', -1, 'hypochlorite', { poly: 1 }),
    an('CrO4', -2, 'chromate', { poly: 1 }), an('Cr2O7', -2, 'dichromate', { poly: 1 }), an('MnO4', -1, 'permanganate', { poly: 1 }), an('CN', -1, 'cyanide', { poly: 1 }),
    an('O2', -2, 'peroxide', { poly: 1 }), an('C2O4', -2, 'oxalate', { poly: 1 }), an('SCN', -1, 'thiocyanate', { poly: 1 }), an('S2O3', -2, 'thiosulfate', { poly: 1 })
  ];
  const ANS = MONO.concat(POLY.filter((p) => !p.cation));
  const ionTxt = (i) => fm(i.f + '^' + (Math.abs(i.q) > 1 ? Math.abs(i.q) : '') + (i.q > 0 ? '+' : '-'));
  const catName = (c) => c.name + (c.rom ? '(' + ROM[c.q] + ')' : '');
  function buildIonic(c, a) {
    const A = -a.q, L = lcm(c.q, A), nc = L / c.q, na = L / A;
    const part = (i, cnt) => (cnt > 1 && i.poly ? '(' + i.f + ')' + cnt : i.f + (cnt > 1 ? cnt : ''));
    return { nc, na, L, formula: part(c, nc) + part(a, na), name: catName(c) + ' ' + a.name.replace(/ \(.*\)/, '') };
  }
  const findCat = (fx, q) => CATS.find((c) => c.f === fx && c.q === q);
  const findAn = (fx) => ANS.find((a) => a.f === fx);
  const ionic = (cf, cq, af) => buildIonic(findCat(cf, cq), findAn(af));

  /* molecular compounds */
  const PRE = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
  const ELM = { H: ['hydrogen', 'hydride'], B: ['boron', 'boride'], C: ['carbon', 'carbide'], N: ['nitrogen', 'nitride'], O: ['oxygen', 'oxide'], F: ['fluorine', 'fluoride'], Si: ['silicon', 'silicide'], P: ['phosphorus', 'phosphide'], S: ['sulfur', 'sulfide'], Cl: ['chlorine', 'chloride'], As: ['arsenic', 'arsenide'], Se: ['selenium', 'selenide'], Br: ['bromine', 'bromide'], I: ['iodine', 'iodide'], Xe: ['xenon', 'xenon'] };
  function molName(a, na, b, nb) {
    let p2 = PRE[nb], r = ELM[b][1];
    if (/[ao]$/.test(p2) && /^[ao]/.test(r)) p2 = p2.slice(0, -1);
    return (na > 1 ? PRE[na] : '') + ELM[a][0] + ' ' + p2 + r;
  }
  const molFormula = (a, na, b, nb) => a + (na > 1 ? na : '') + b + (nb > 1 ? nb : '');
  const MOLC = [['N', 2, 'O', 4], ['N', 2, 'O', 5], ['N', 1, 'O', 2], ['N', 2, 'O', 3], ['N', 2, 'O', 1], ['P', 1, 'Cl', 3], ['P', 1, 'Cl', 5], ['S', 1, 'F', 6], ['S', 1, 'O', 3], ['S', 1, 'O', 2], ['C', 1, 'S', 2], ['C', 1, 'Cl', 4],
    ['Si', 1, 'O', 2], ['Si', 1, 'Cl', 4], ['Xe', 1, 'F', 4], ['P', 4, 'O', 10], ['Cl', 2, 'O', 7], ['Cl', 2, 'O', 1], ['B', 1, 'F', 3], ['S', 2, 'Cl', 2], ['N', 1, 'F', 3], ['I', 1, 'F', 7], ['Br', 1, 'F', 5], ['As', 1, 'Cl', 3], ['O', 1, 'F', 2], ['P', 4, 'S', 3], ['C', 1, 'Br', 4], ['Se', 1, 'O', 2]];
  /* acids */
  const ACIDS = [['HF', 'hydrofluoric'], ['HCl', 'hydrochloric'], ['HBr', 'hydrobromic'], ['HI', 'hydroiodic'], ['H2S', 'hydrosulfuric'], ['HCN', 'hydrocyanic'], ['HNO3', 'nitric'], ['HNO2', 'nitrous'], ['H2SO4', 'sulfuric'], ['H2SO3', 'sulfurous'],
    ['H3PO4', 'phosphoric'], ['H3PO3', 'phosphorous'], ['H2CO3', 'carbonic'], ['HC2H3O2', 'acetic'], ['HClO4', 'perchloric'], ['HClO3', 'chloric'], ['HClO2', 'chlorous'], ['HClO', 'hypochlorous'], ['H2CrO4', 'chromic'], ['H2C2O4', 'oxalic'], ['HMnO4', 'permanganic']];
  const ACID_FROM = { HF: 'F^-', HCl: 'Cl^-', HBr: 'Br^-', HI: 'I^-', H2S: 'S^2-', HCN: 'CN^-', HNO3: 'NO3^-', HNO2: 'NO2^-', H2SO4: 'SO4^2-', H2SO3: 'SO3^2-', H3PO4: 'PO4^3-', H3PO3: 'PO3^3-', H2CO3: 'CO3^2-', HC2H3O2: 'C2H3O2^-', HClO4: 'ClO4^-', HClO3: 'ClO3^-', HClO2: 'ClO2^-', HClO: 'ClO^-', H2CrO4: 'CrO4^2-', H2C2O4: 'C2O4^2-', HMnO4: 'MnO4^-' };
  const ANION_NAME = { 'F^-': 'fluoride', 'Cl^-': 'chloride', 'Br^-': 'bromide', 'I^-': 'iodide', 'S^2-': 'sulfide', 'CN^-': 'cyanide' };
  const anionOf = (fx) => { const a = ACID_FROM[fx]; return ANION_NAME[a] || (findAn(a.split('^')[0]) || {}).name; };

  /* ================= diagrams ================= */
  function dotRow(b, x1, y, num, style) { for (let i = 0; i < num; i++) b.circle(x1 + i * 10, y, 2.4, style); }
  // period-2 Lewis dot symbols
  function dotSymbolsSvg() {
    const bd = SV.make(680, 180, { title: 'Lewis dot symbols for period 2', desc: 'Dots equal the valence electrons: 1 to 8 across the period' });
    const row = [['Li', 1], ['Be', 2], ['B', 3], ['C', 4], ['N', 5], ['O', 6], ['F', 7], ['Ne', 8]];
    row.forEach((r, i) => {
      const x = 48 + i * 84;
      lewisAtom(bd, x, 60, r[0], r[1]);
      bd.text(x, 118, 'Group ' + E.bySym[r[0]].group, { size: 12.5, fill: C.muted });
      bd.text(x, 140, r[1] + ' valence e^{-}', { size: 13, weight: 700 });
    });
    return bd.html();
  }
  // the bond-type picture: ionic = transfer, covalent = sharing
  function transferVsShareSvg() {
    const bd = SV.make(680, 268, { title: 'Transfer versus sharing', desc: 'Left: sodium gives one electron to chlorine. Right: two hydrogen atoms share a pair of electrons.' });
    bd.text(170, 24, 'Ionic: electrons are transferred', { size: 15, weight: 700 });
    bd.text(510, 24, 'Covalent: electrons are shared', { size: 15, weight: 700 });
    lewisAtom(bd, 90, 88, 'Na', 1); lewisAtom(bd, 250, 88, 'Cl', 7);
    bd.line(128, 88, 192, 88, { arrow: 'end', stroke: C.k, sw: 2 }); bd.text(160, 76, 'e^{-}', { size: 14, weight: 700, fill: C.k });
    bd.line(90, 124, 90, 160, { arrow: 'end', stroke: C.accent }); bd.line(250, 124, 250, 160, { arrow: 'end', stroke: C.accent });
    lewisIon(bd, 90, 204, 'Na', 0, '+'); lewisIon(bd, 250, 204, 'Cl', 8, MINUS);
    bd.text(170, 258, 'Opposite charges attract: an ionic bond', { size: 13, fill: C.muted });
    lewisAtom(bd, 450, 88, 'H', 1); lewisAtom(bd, 570, 88, 'H', 1, 'W');
    bd.line(510, 112, 510, 160, { arrow: 'end', stroke: C.accent });
    bd.text(450, 210, 'H', { size: 20, weight: 700 }); bd.text(570, 210, 'H', { size: 20, weight: 700 });
    bd.circle(505, 204, 2.4, { fill: C.ink, stroke: 'none', sw: 0 }); bd.circle(515, 204, 2.4, { fill: C.ink, stroke: 'none', sw: 0 });
    bd.text(510, 258, 'A shared pair holds both nuclei: a covalent bond', { size: 13, fill: C.muted });
    return bd.html();
  }
  // electronegativity-difference scale; dEN = null draws only the scale
  function enScaleSvg(dEN) {
    const bd = SV.make(640, 150, { title: 'Electronegativity difference scale', desc: 'Below 0.4 nonpolar covalent, 0.4 to 1.7 polar covalent, above 1.7 ionic' });
    const x0 = 50, sc = 540 / 3.4, y = 62, hgt = 38, X = (v) => x0 + v * sc;
    [[0, 0.4, C.f, 'Nonpolar\ncovalent'], [0.4, 1.7, C.g, 'Polar covalent'], [1.7, 3.4, C.k, 'Ionic (metal + nonmetal)']].forEach((z) => {
      bd.rect(X(z[0]) + 1, y, (z[1] - z[0]) * sc - 2, hgt, { fill: z[2], op: 0.28, stroke: 'none', sw: 0 });
      z[3].split('\n').forEach((l, i, arr) => bd.text((X(z[0]) + X(z[1])) / 2, y + hgt / 2 + 4.5 - (arr.length - 1) * 7 + i * 14, l, { size: 12.5, weight: 700 }));
    });
    [0, 0.4, 1.7, 3.4].forEach((v) => bd.text(X(v), y + hgt + 20, String(v), { size: 12.5, fill: C.muted }));
    bd.text(X(1.7), y + hgt + 40, 'electronegativity difference (ΔEN)', { size: 12.5, fill: C.muted });
    if (dEN !== null && isFinite(dEN)) {
      const mx = X(Math.min(dEN, 3.4));
      bd.poly([[mx - 7, y - 16], [mx + 7, y - 16], [mx, y - 4]], { close: true, fill: C.ink, stroke: 'none', sw: 0 });
      bd.text(mx, y - 24, 'ΔEN = ' + dEN.toFixed(2), { size: 13, weight: 700 });
    }
    return bd.html();
  }
  // metallic bonding: cations in a sea of electrons
  function metallicSvg() {
    const bd = SV.make(640, 210, { title: 'Metallic bonding', desc: 'Positive metal ions in a sea of freely moving valence electrons' });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
      const x = 60 + c * 70, y = 50 + r * 55;
      bd.circle(x, y, 17, { fill: C.panel2, stroke: C.g, sw: 1.5 }); bd.text(x, y + 5, '+', { size: 15, weight: 700 });
      if (c < 6) { bd.circle(x + 35, y, 3.2, { fill: C.e, stroke: 'none', sw: 0 }); if (r < 2) bd.circle(x + 35, y + 27.5, 3.2, { fill: C.e, stroke: 'none', sw: 0 }); }
      if (r < 2) bd.circle(x, y + 27.5, 3.2, { fill: C.e, stroke: 'none', sw: 0 });
    }
    bd.text(320, 202, 'Blue dots = mobile valence electrons shared by all the metal ions', { size: 13, fill: C.muted });
    return bd.html();
  }
  // ionic lattice and molecular solid
  function latticeSvg() {
    const bd = SV.make(680, 296, { title: 'Ionic lattice and molecular solid', desc: 'An ionic solid has ions locked in a lattice by strong attractions. A molecular solid has separate molecules held by weak forces.' });
    bd.text(150, 24, 'Ionic solid (lattice)', { size: 15, weight: 700 }); bd.text(510, 24, 'Molecular solid (CO_{2})', { size: 15, weight: 700 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const pos = (r + c) % 2 === 0, x = 62 + c * 46, y = 62 + r * 46;
      bd.circle(x, y, pos ? 14 : 17, { fill: C.panel2, stroke: pos ? C.g : C.f, sw: 1.8 });
      bd.text(x, y + 5.5, pos ? '+' : MINUS, { size: 15, weight: 700 });
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const x = 380 + c * 74, y = 62 + r * 56;
      bd.rect(x, y, 56, 30, { fill: C.panel2, stroke: C.ink, sw: 1.5, rx: 8 }); bd.text(x + 28, y + 20, 'CO_{2}', { size: 13.5, weight: 700 });
      if (c < 2) bd.line(x + 56, y + 15, x + 74, y + 15, { dash: '3 3', stroke: C.muted });
      if (r < 2) bd.line(x + 28, y + 30, x + 28, y + 56, { dash: '3 3', stroke: C.muted });
    }
    bd.text(150, 252, 'Every ion is pulled by strong electrostatic', { size: 13, fill: C.muted }); bd.text(150, 270, 'attractions in all directions', { size: 13, fill: C.muted });
    bd.text(510, 252, 'Dashed lines: weak attractions between molecules.', { size: 13, fill: C.muted }); bd.text(510, 270, 'Only these are overcome when it melts.', { size: 13, fill: C.muted });
    return bd.html();
  }
  // light-bulb conductivity testers
  function testerSvg() {
    const bd = SV.make(690, 310, { title: 'Conductivity tester', desc: 'Solid KCl does not light the bulb, KCl dissolved in water does, sugar dissolved in water does not.' });
    const panels = [
      { cx: 115, title: 'Solid KCl', lit: false, sub: ['Ions locked in place:', 'bulb stays off'], ions: [[-44, 196, 1], [-22, 196, 0], [0, 196, 1], [22, 196, 0], [44, 196, 1], [-44, 218, 0], [-22, 218, 1], [0, 218, 0], [22, 218, 1], [44, 218, 0]] },
      { cx: 345, title: 'KCl in water', lit: true, sub: ['Free ions carry the current:', 'bulb lights'], ions: [[-64, 135, 1], [-26, 128, 0], [0, 150, 1], [26, 132, 0], [64, 150, 0], [-64, 185, 0], [-26, 170, 1], [0, 196, 0], [26, 178, 1], [64, 205, 1], [-26, 212, 0], [26, 216, 1]] },
      { cx: 575, title: 'Sugar in water', lit: false, sub: ['Neutral molecules only:', 'bulb stays off'], pills: [[0, 140], [0, 170], [0, 200]] }
    ];
    panels.forEach((p) => {
      const cx = p.cx;
      bd.text(cx, 22, p.title, { size: 15, weight: 700 });
      bd.path('M ' + (cx - 82) + ' 108 L ' + (cx - 82) + ' 234 L ' + (cx + 82) + ' 234 L ' + (cx + 82) + ' 108', { sw: 2.2 });
      [-46, 46].forEach((dx) => bd.line(cx + dx, 74, cx + dx, 172, { sw: 5, stroke: C.muted, cap: 'butt' }));
      bd.line(cx - 46, 74, cx - 16, 74, { sw: 2 }); bd.line(cx + 46, 74, cx + 16, 74, { sw: 2 });
      bd.circle(cx, 74, 15, { fill: p.lit ? C.k : C.panel2, stroke: C.ink, sw: 2, op: 1 });
      if (p.lit) [-90, -60, -120, -30, -150].forEach((a) => { const r = a * Math.PI / 180; bd.line(cx + 21 * Math.cos(r), 74 + 21 * Math.sin(r), cx + 30 * Math.cos(r), 74 + 30 * Math.sin(r), { stroke: C.k, sw: 2.5, cap: 'round' }); });
      (p.ions || []).forEach((q) => { bd.circle(cx + q[0], q[1], 9, { fill: C.panel2, stroke: q[2] ? C.g : C.f, sw: 1.6 }); bd.text(cx + q[0], q[1] + 4.5, q[2] ? '+' : MINUS, { size: 13, weight: 700 }); });
      (p.pills || []).forEach((q, i) => { bd.rect(cx + q[0] - 24 + (i % 2 ? 12 : -12), q[1] - 9, 48, 18, { fill: C.panel2, stroke: C.ink, sw: 1.4, rx: 8 }); bd.text(cx + q[0] + (i % 2 ? 12 : -12), q[1] + 4, 'sugar', { size: 12 }); });
      bd.text(cx, 258, p.sub[0], { size: 13 }); bd.text(cx, 276, p.sub[1], { size: 13, weight: 700, fill: p.lit ? C.k : C.muted });
    });
    bd.text(345, 300, 'Blue + = cation, teal ' + MINUS + ' = anion. Water molecules are not drawn.', { size: 12.5, fill: C.muted });
    return bd.html();
  }
  // crisscross picture for Al3+ and O2-
  function crissSvg() {
    const bd = SV.make(560, 230, { title: 'Crisscross method', desc: 'The charge number of each ion becomes the subscript of the other ion' });
    bd.text(130, 64, 'Al', { size: 28, weight: 700 }); bd.text(160, 50, '3+', { size: 18, weight: 700, anchor: 'start', fill: C.g });
    bd.text(300, 64, 'O', { size: 28, weight: 700 }); bd.text(321, 50, '2' + MINUS, { size: 18, weight: 700, anchor: 'start', fill: C.f });
    bd.group(() => { bd.line(166, 62, 318, 150, { arrow: 'end', stroke: C.g, sw: 1.8 }); bd.line(334, 62, 186, 150, { arrow: 'end', stroke: C.f, sw: 1.8 }); }, { ok: 'shape' });
    bd.text(130, 184, 'Al', { size: 28, weight: 700 }); bd.text(160, 190, '2', { size: 18, weight: 700, anchor: 'start', fill: C.f });
    bd.text(300, 184, 'O', { size: 28, weight: 700 }); bd.text(322, 190, '3', { size: 18, weight: 700, anchor: 'start', fill: C.g });
    bd.text(440, 98, 'Drop the signs.', { size: 14, fill: C.muted }); bd.text(440, 120, 'Swap the numbers.', { size: 14, fill: C.muted }); bd.text(440, 190, 'Al_{2}O_{3}', { size: 20, weight: 700 });
    return bd.html();
  }
  // ozone resonance
  function resonanceSvg() {
    const bd = SV.make(640, 190, { title: 'Resonance in ozone', desc: 'Two equivalent Lewis structures of O3 with the double bond on either side' });
    const A = [{ s: 'O', x: -1, y: 0 }, { s: 'O', x: 0, y: 0 }, { s: 'O', x: 1, y: 0 }], B = [[0, 1], [1, 2]];
    drawMol(bd, A, B, [2, 1], [2, 1, 3], { u: 62, ox: 150, oy: 82 });
    drawMol(bd, A, B, [1, 2], [3, 1, 2], { u: 62, ox: 490, oy: 82 });
    bd.line(262, 82, 378, 82, { arrow: 'both', stroke: C.accent, sw: 2.5 });
    bd.text(320, 66, 'resonance', { size: 13, fill: C.accent, weight: 700 });
    bd.text(320, 160, 'The real O' + '_{3}' + ' is a blend: both O' + MINUS + 'O bonds are identical (bond order 1.5).', { size: 13, fill: C.muted });
    return bd.html();
  }
  // polar vs nonpolar pictures
  function polaritySvg() {
    const bd = SV.make(680, 270, { title: 'Bond dipoles and molecular polarity', desc: 'In CO2 the two bond dipoles cancel. In H2O they add to a net dipole.' });
    bd.text(170, 24, 'CO_{2}: nonpolar', { size: 15, weight: 700 }); bd.text(500, 24, 'H_{2}O: polar', { size: 15, weight: 700 });
    // CO2
    const y = 118, xs = [75, 170, 265];
    bd.line(xs[0] + 15, y - 3, xs[1] - 17, y - 3, { sw: 2 }); bd.line(xs[0] + 15, y + 3, xs[1] - 17, y + 3, { sw: 2 });
    bd.line(xs[1] + 17, y - 3, xs[2] - 15, y - 3, { sw: 2 }); bd.line(xs[1] + 17, y + 3, xs[2] - 15, y + 3, { sw: 2 });
    xs.forEach((x, i) => { bd.circle(x, y, i === 1 ? 17 : 15, { fill: i === 1 ? C.panel2 : C.panel, stroke: i === 1 ? C.accent : C.ink, sw: 1.8 }); bd.text(x, y + 5, i === 1 ? 'C' : 'O', { size: 15, weight: 700 }); });
    bd.line(160, 74, 90, 74, { arrow: 'end', stroke: C.k, sw: 2.2 }); bd.line(180, 74, 250, 74, { arrow: 'end', stroke: C.k, sw: 2.2 });
    bd.text(170, 58, 'bond dipoles point to O', { size: 12.5, fill: C.muted });
    bd.text(170, 176, 'equal and opposite: they cancel', { size: 13 }); bd.text(170, 196, 'net dipole = 0', { size: 14, weight: 700, fill: C.f });
    bd.text(170, 232, 'δ' + MINUS + ' on each O, δ+ on C, symmetric', { size: 12.5, fill: C.muted });
    // H2O
    const ox = 480, oy = 100, hx = 44, hy = 34;
    [[-1, 'H'], [1, 'H']].forEach((q) => { const tx = ox + q[0] * hx, ty = oy + hy, d = Math.hypot(hx, hy), ux = q[0] * hx / d, uy = hy / d; bd.line(ox + ux * 17, oy + uy * 17, tx - ux * 14, ty - uy * 14, { sw: 2 }); bd.circle(tx, ty, 14, { fill: C.panel, stroke: C.ink, sw: 1.8 }); bd.text(tx, ty + 5, 'H', { size: 15, weight: 700 }); });
    bd.circle(ox, oy, 17, { fill: C.panel2, stroke: C.accent, sw: 1.8 }); bd.text(ox, oy + 5, 'O', { size: 15, weight: 700 });
    bd.line(ox - 8, oy + 98, ox - 8, oy + 56, { arrow: 'end', stroke: C.k, sw: 3 });
    bd.line(ox + 8, oy + 98, ox + 8, oy + 56, { arrow: 'end', stroke: C.k, sw: 3 });
    bd.text(500, 232, 'Bent shape: the dipoles do not cancel', { size: 13 }); bd.text(500, 252, 'net dipole toward O: polar', { size: 14, weight: 700, fill: C.k });
    return bd.html();
  }
  // decision flowchart: ionic, molecular or acid
  function flowSvg() {
    const bd = SV.make(700, 372, { title: 'Ionic, molecular or acid?', desc: 'Decision chart for naming a compound' });
    const q = (x, y, w, hh, lines) => { bd.rect(x, y, w, hh, { fill: C.panel2, stroke: C.ink, sw: 1.8, rx: 8 }); lines.forEach((l, i) => bd.text(x + w / 2, y + hh / 2 + 4.5 + (i - (lines.length - 1) / 2) * 17, l, { size: 14, weight: 700 })); };
    const r = (x, y, w, hh, col, head, lines) => { bd.rect(x, y, w, hh, { fill: col, op: 0.22, stroke: 'none', sw: 0, rx: 8 }); bd.rect(x, y, w, hh, { fill: 'none', stroke: col, sw: 2, rx: 8 }); bd.text(x + w / 2, y + 24, head, { size: 15, weight: 700 }); lines.forEach((l, i) => bd.text(x + w / 2, y + 48 + i * 18, l, { size: 13 })); };
    q(205, 12, 290, 54, ['Does the formula start with H?', 'Examples: HCl, H_{2}SO_{4}']);
    bd.line(350, 66, 350, 132, { arrow: 'end' }); bd.text(362, 104, 'No', { size: 13, anchor: 'start', weight: 700 });
    q(225, 132, 250, 54, ['Is there a metal or NH_{4}^{+}?']);
    bd.path('M 205 39 L 120 39 L 120 252', { arrow: 'end' }); bd.text(160, 31, 'Yes', { size: 13, weight: 700 });
    bd.line(350, 186, 350, 252, { arrow: 'end' }); bd.text(362, 224, 'Yes', { size: 13, anchor: 'start', weight: 700 });
    bd.path('M 475 159 L 585 159 L 585 252', { arrow: 'end' }); bd.text(530, 151, 'No', { size: 13, weight: 700 });
    r(15, 252, 210, 108, C.n, 'ACID', ['-ide: hydro___ic acid', '-ate: ___ic acid', '-ite: ___ous acid']);
    r(245, 252, 210, 108, C.g, 'IONIC', ['name the cation, then', 'the anion; Roman numeral', 'if the metal varies']);
    r(475, 252, 210, 108, C.f, 'MOLECULAR', ['Greek prefixes + -ide', 'no mono- on the first', 'element: N_{2}O_{4}']);
    return bd.html();
  }

  /* ================= bond-type logic ================= */
  const isMetal = (e) => ['alkali', 'alkaline', 'transition', 'metal'].includes(e.kind);
  function describeBond(a, b) {
    const A = E.bySym[a], B = E.bySym[b];
    const kind = (e) => (isMetal(e) ? 'a metal' : e.kind === 'noble' ? 'a noble gas' : e.kind === 'metalloid' ? 'a metalloid (it bonds like a nonmetal)' : 'a nonmetal');
    const L = ['<b>' + A.name + '</b> is ' + kind(A) + ' and <b>' + B.name + '</b> is ' + kind(B) + '.'];
    if (A.kind === 'noble' || B.kind === 'noble') return { type: 'none', label: 'No bond expected', dEN: null, html: '<p><b>No bond expected.</b></p><ul><li>' + L[0] + '</li><li>A noble gas already has a full outer shell, so it has no need to gain, lose or share electrons.</li></ul>' };
    const d = Math.abs(A.en - B.en), dTxt = 'Electronegativities: ' + a + ' = ' + A.en.toFixed(2) + ', ' + b + ' = ' + B.en.toFixed(2) + ', so ΔEN = <b>' + d.toFixed(2) + '</b>.';
    const mA = isMetal(A), mB = isMetal(B);
    let type, label, why;
    if (mA && mB) { type = 'metallic'; label = 'Metallic bond'; why = 'Two metals: their valence electrons are not held tightly, so they form a shared "sea" of mobile electrons around positive ions (metallic bonding).'; }
    else if (mA !== mB) { type = 'ionic'; label = 'Ionic bond'; why = 'Metal + nonmetal: the metal gives up its valence electrons and the nonmetal takes them. Oppositely charged ions attract.' + (d < 1.7 ? ' (ΔEN is below 1.7, so this bond has a lot of covalent character, but on this course "metal + nonmetal" is treated as ionic.)' : ''); }
    else if (d < 0.4) { type = 'nonpolar'; label = 'Nonpolar covalent bond'; why = 'Two nonmetals share electrons. ΔEN is below 0.4, so the sharing is (almost) equal.'; }
    else { type = 'polar'; label = 'Polar covalent bond'; why = 'Two nonmetals share electrons, but ΔEN is between 0.4 and 1.7, so the more electronegative atom pulls harder: it gets a partial negative charge (δ' + MINUS + '), the other a partial positive charge (δ+).' + (d >= 1.7 ? ' ΔEN is very large, but both are nonmetals, so the electrons are still shared (a very polar covalent bond).' : ''); }
    return { type, label, dEN: d, html: '<p><b>' + label + '</b></p><ul><li>' + L[0] + '</li><li>' + dTxt + '</li><li>' + why + '</li></ul>' };
  }
  const setSels = (root, vals) => { const s = root.querySelectorAll('select'); vals.forEach((v, i) => { s[i].value = v; s[i].dispatchEvent(new Event('change')); }); };
  const ul = (a) => '<ul>' + a.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
  const symText = (s) => fm(s);

  /* ================= TOPIC 1: ionic vs covalent ================= */
  const T1 = {
    id: 'u4-types', title: 'Ionic vs covalent bonding', summary: 'Transfer or share? Using electronegativity to decide the bond type.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'A <b>chemical bond</b> is an attraction that holds atoms together. Atoms bond because the bonded arrangement has <b>lower energy</b> and gives each atom a full outer shell (8 valence electrons, or 2 for H and He). There are only three ways to get there.' },
        { t: 'key', items: [
          '<b>Ionic bond</b>: electrons are <b>transferred</b> from a metal to a nonmetal. The result is a positive cation and a negative anion held together by electrostatic attraction.',
          '<b>Covalent bond</b>: a pair of electrons is <b>shared</b> between two nonmetals (metalloids such as B and Si also bond covalently).',
          '<b>Metallic bond</b>: metal cations surrounded by a "sea" of shared, mobile valence electrons.',
          'Quick rule: metal + nonmetal = ionic; nonmetal + nonmetal = covalent; metal + metal = metallic.',
          '<b>Electronegativity</b> (EN) is how strongly an atom pulls on bonding electrons. The <b>difference (ΔEN)</b> is a guide: below 0.4 nonpolar covalent, 0.4 to 1.7 polar covalent, above 1.7 ionic.',
          'A compound with a <b>polyatomic ion</b> (such as ' + fm('NaNO3') + ' or ' + fm('(NH4)2SO4') + ') has <b>both</b>: ionic bonds between the ions and covalent bonds inside each polyatomic ion.'] },
        { t: 'diagram', svg: transferVsShareSvg, caption: 'Left: sodium has one valence electron and chlorine needs one, so the electron moves and two ions result. Right: neither hydrogen atom can take the other\'s electron, so they share a pair.' },
        { t: 'h', html: 'Electronegativity decides how the electrons are shared' },
        { t: 'p', html: 'Fluorine has the highest electronegativity (3.98), cesium and francium the lowest. EN increases going <b>up</b> a group and <b>right</b> across a period (the same trend as ionization energy). In a bond between two different nonmetals the electrons spend more time near the atom with the higher EN. That uneven sharing makes a <b>polar</b> bond with partial charges δ+ and δ' + MINUS + '.' },
        { t: 'diagram', svg: () => enScaleSvg(null), caption: 'The three zones of electronegativity difference. The cut-offs 0.4 and 1.7 are a guide; always check whether the elements are metals or nonmetals first.' },
        { t: 'table', caption: 'The three kinds of bonding', head: ['', 'Ionic', 'Covalent', 'Metallic'], rowHead: true, rows: [
          ['Between', 'metal + nonmetal', 'nonmetal + nonmetal', 'metal + metal'],
          ['Electrons', 'transferred (ions form)', 'shared in pairs', 'delocalized "sea"'],
          ['Typical ΔEN', 'large (about 1.7 or more)', 'less than about 1.7', 'small'],
          ['Example', fm('KBr'), fm('HCl') + ', ' + fm('CH4'), 'Cu, Fe, brass']] },
        { t: 'warn', items: [
          'Ionic bonds do not "share a little": the transfer is essentially complete, and the bond is the <b>attraction between the ions</b>, not a pair of electrons.',
          '"Ionic = contains a metal" is almost, but not exactly, right. ' + fm('NH4Cl') + ' contains no metal and is ionic (it has the ' + fm('NH4^+') + ' ion). ' + fm('BF3') + ' and ' + fm('SiO2') + ' contain a metalloid and are covalent.',
          'Polar does not mean ionic. In ' + fm('HF') + ' the electrons are still shared, only unequally.'] },
        { t: 'more', title: 'Go deeper: metallic bonding', blocks: [
          { t: 'p', html: 'Metals hold their valence electrons loosely, so the electrons are shared among all the atoms and move freely. The positive cations sit in a fixed pattern in this electron "sea". This explains why metals conduct electricity as solids, are shiny, and are malleable (the layers slide without breaking the bonding).' },
          { t: 'diagram', svg: metallicSvg, caption: 'Metal cations in a sea of mobile valence electrons.' }] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Rank bonds by polarity', problem: 'Use electronegativities (C 2.55, H 2.20, Cl 3.16, O 3.44, K 0.82, Br 2.96) to rank these bonds from least to most polar and label each: C–H, C–Cl, O–H, K–Br.',
          steps: [{ h: 'Find each ΔEN', html: 'C–H: ' + g('2.55') + ' − ' + g('2.20') + ' = ' + f('0.35') + '<br>C–Cl: ' + g('3.16') + ' − ' + g('2.55') + ' = ' + f('0.61') + '<br>O–H: ' + g('3.44') + ' − ' + g('2.20') + ' = ' + f('1.24') + '<br>K–Br: ' + g('2.96') + ' − ' + g('0.82') + ' = ' + f('2.14') },
            { h: 'Sort and label', html: '0.35 < 0.61 < 1.24 < 2.14. C–H is below 0.4 (nonpolar covalent); C–Cl and O–H are between 0.4 and 1.7 (polar covalent); K–Br is above 1.7 and is a metal + nonmetal (ionic).', why: 'The size of the difference tells you how far from equal sharing the bond is.' }],
          answer: 'Least to most polar: C–H (nonpolar covalent) < C–Cl (polar) < O–H (polar) < K–Br (ionic).' },
        { t: 'example', title: 'Both kinds of bond in one compound', problem: 'Identify every type of bond in calcium hydroxide, ' + fm('Ca(OH)2') + ', and say how many of each there are per formula unit.',
          steps: [{ h: 'Split into ions', html: 'The formula has a metal (Ca) and a polyatomic ion in parentheses: one ' + n(fm('Ca^2+')) + ' and two ' + n(fm('OH^-')) + ' ions.' },
            { h: 'Bonds between the ions', html: 'Metal cation + polyatomic anion: <b>ionic</b>. The ' + fm('Ca^2+') + ' attracts both ' + fm('OH^-') + ' ions (2 ionic attractions per formula unit).' },
            { h: 'Bonds inside each ion', html: 'Within ' + fm('OH^-') + ', O and H are nonmetals: a <b>covalent</b> O–H bond. ΔEN = 3.44 − 2.20 = 1.24, so it is polar covalent. Two hydroxide ions give <b>2 covalent O–H bonds</b>.' }],
          answer: 'Ionic bonds between ' + fm('Ca^2+') + ' and each ' + fm('OH^-') + '; polar covalent O–H bonds inside each hydroxide ion (2 per formula unit).' },
        { t: 'example', title: 'Decide from the periodic table alone', problem: 'Classify each pair: Sr and Br, N and Cl, Zn and Cu.',
          steps: [{ h: 'Sr and Br', html: 'Metal (group 2) + nonmetal (group 17): <b>ionic</b>. Check: ΔEN = 2.96 − 0.95 = ' + f('2.01') + ' (above 1.7).' },
            { h: 'N and Cl', html: 'Both nonmetals, so covalent. ΔEN = 3.16 − 3.04 = ' + f('0.12') + ', below 0.4: <b>nonpolar covalent</b>, even though the atoms are different.', why: 'Different elements can still share almost equally if their EN values are close.' },
            { h: 'Zn and Cu', html: 'Two metals: <b>metallic</b> (they form an alloy, brass).' }],
          answer: 'Sr–Br ionic; N–Cl nonpolar covalent; Zn–Cu metallic.' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Pick two elements, see the bond', desc: 'Choose any two elements from H to Ba. The page shows the classes of the elements, the electronegativity difference, the bond type and the reasoning.',
          build(root, MGx) {
            const out = h('div'); let A = 'Na', B = 'Cl';
            const draw = () => { const r = describeBond(A, B); out.innerHTML = r.html + '<div class="dg">' + enScaleSvg(r.dEN) + '</div>'; };
            const opts = E.list.map((e) => ({ v: e.sym, t: e.sym + ' – ' + e.name }));
            root.appendChild(MGx.ctl.row(MGx.ctl.select('First element', opts, A, (v) => { A = v; draw(); }), MGx.ctl.select('Second element', opts, B, (v) => { B = v; draw(); })));
            root.appendChild(out); draw();
          },
          states: [['Na', 'Cl'], ['C', 'H'], ['Fe', 'Cu'], ['He', 'F'], ['H', 'F'], ['Al', 'Cl'], ['O', 'O']].map((p) => ({ name: p.join('-'), set(root) { setSels(root, p); } })) }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which pair of elements is most likely to form an ionic bond?', choices: ['C and S', 'Ba and Cl', 'N and Br', 'Si and O'], answer: 1, why: 'Barium is a metal and chlorine a nonmetal, so electrons are transferred. The other pairs are all nonmetal/metalloid pairs, which share electrons.' },
        { t: 'check', q: 'In a polar covalent bond between atoms X and Y, where Y is more electronegative,', choices: ['an electron is transferred from X to Y', 'the electrons are shared equally', 'the shared electrons spend more time near Y, giving Y a partial negative charge', 'both atoms end up with a full positive charge'], answer: 2, why: 'Polar means unequal sharing. Transfer is ionic; equal sharing is nonpolar.' },
        { t: 'check', q: 'Which statement about potassium nitrate, ' + fm('KNO3') + ', is correct?', choices: ['It has only ionic bonds', 'It has only covalent bonds', 'It has ionic bonds between ions and covalent bonds inside the nitrate ion', 'It has metallic bonds between K and N'], answer: 2, why: 'K+ and NO3- are held by an ionic bond; N and O inside nitrate share electrons (covalent).' },
        { t: 'check', q: 'A bond has ΔEN = 0.2. It is most likely', choices: ['ionic', 'polar covalent', 'nonpolar covalent', 'metallic'], answer: 2, why: 'Below 0.4 the sharing is nearly equal: nonpolar covalent.' },
        { t: 'drill', title: 'Name the bond', make(R) {
          const pool = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'H', 'C', 'N', 'O', 'F', 'P', 'S', 'Cl', 'Br', 'I']; let a, b, r;
          do { [a, b] = R.pickN(pool, 2); r = describeBond(a, b); } while (r.type !== 'metallic' && (Math.abs(r.dEN - 0.4) < 0.07 || Math.abs(r.dEN - 1.7) < 0.1 || (r.type === 'ionic' && r.dEN < 1.7)));
          const types = ['ionic', 'polar', 'nonpolar', 'metallic'];
          return { q: 'What kind of bond forms between <b>' + a + '</b> and <b>' + b + '</b>?', choices: ['Ionic', 'Polar covalent', 'Nonpolar covalent', 'Metallic'], ans: types.indexOf(r.type), show: r.html };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 2: properties ================= */
  const ionTotal = (c, a) => c.nc + a.na;
  const T2 = {
    id: 'u4-props', title: 'Properties of ionic and covalent substances', summary: 'Melting point, hardness, conductivity: explain each with the particles.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Every property comes back to <b>what the particles are</b> and <b>what holds them together</b>. An ionic solid is a giant <b>lattice</b>: a repeating 3-D pattern of cations and anions. A molecular (covalent) solid is a collection of separate <b>molecules</b>.' },
        { t: 'key', items: [
          '<b>Melting point</b>: melting means pulling the particles apart enough to move. Ionic: break strong electrostatic attractions between ions in the lattice, so the melting point is <b>high</b> (hundreds of °C). Molecular: only the <b>weak forces between molecules</b> are overcome, so it is <b>low</b>. The covalent bonds <i>inside</i> the molecules do not break when a molecular substance melts or boils.',
          '<b>Hard but brittle</b>: ionic crystals are hard (strong attractions) yet shatter when struck. A blow shifts a layer so like charges face each other; repulsion splits the crystal.',
          '<b>Conductivity</b> needs charged particles that are <b>free to move</b>. Solid ionic: no (ions locked in place). Molten or dissolved ionic: yes (mobile ions). Molecular compounds: no (neutral molecules), in the solid, liquid or solution.',
          'Why <b>all</b> dissolved ionic compounds conduct: an ionic compound is made of ions; when it dissolves the water pulls the lattice apart into separate, mobile cations and anions. Free ions carry the charge between the electrodes.',
          'Higher ion charges and smaller ions give stronger attraction (Coulomb\'s law) and a higher melting point: MgO (2+/2−) melts much higher than KBr (1+/1−).'] },
        { t: 'diagram', svg: latticeSvg, caption: 'Why ionic solids melt high and molecular solids melt low: the forces that must be overcome are very different in strength.' },
        { t: 'h', html: 'The light-bulb conductivity tester' },
        { t: 'p', html: 'Two electrodes dip into the sample and are wired to a battery and a bulb. The bulb lights only if charges can flow through the sample.' },
        { t: 'diagram', svg: testerSvg, caption: 'Solid KCl cannot conduct (fixed ions). Dissolved KCl can (mobile ions). Dissolved sugar cannot (neutral molecules, no ions).' },
        { t: 'table', caption: 'Ionic compounds vs molecular compounds', head: ['Property', 'Ionic', 'Molecular (covalent)'], rowHead: true, rows: [
          ['Particles', 'cations and anions in a lattice', 'separate molecules'],
          ['Attractions overcome on melting', 'strong ionic (electrostatic) attractions', 'weak forces between molecules'],
          ['Melting / boiling point', 'high', 'low'],
          ['State at room temperature', 'solid', 'solid, liquid or gas'],
          ['Hardness', 'hard but brittle', 'soft solids (waxy), or liquids and gases'],
          ['Conduct as a solid?', 'no', 'no'],
          ['Conduct when molten?', 'yes', 'no'],
          ['Conduct in water solution?', 'yes (if it dissolves)', 'no (a few, like acids, form ions)']] },
        { t: 'warn', items: [
          'Never say melting a molecular substance "breaks the covalent bonds". Water boils and the molecules stay H–O–H. Only the weak attractions <i>between</i> molecules are overcome.',
          'Do not say the ions "carry electrons". The ions themselves move; that moving charge is the current.',
          'An ionic <b>solid</b> does not conduct, but the <b>same compound melted or dissolved</b> does. Always state the phase.',
          '"Strong bonds" and "high melting point" must be linked in your answer: name the particles, name the attraction that is overcome, then say strong or weak.'] },
        { t: 'tip', html: 'A model free-response answer: "NaF is ionic, so its lattice is held by strong electrostatic attractions between ' + fm('Na^+') + ' and ' + fm('F^-') + '. A lot of energy is needed to overcome them, so the melting point is high. Methanol is molecular, so only weak forces between molecules must be overcome."' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Rank by melting point', problem: 'Rank KBr, MgO, ' + fm('CCl4') + ' and ' + fm('I2') + ' from lowest to highest melting point and explain.',
          steps: [{ h: 'Sort ionic from molecular', html: 'KBr and MgO are ionic (metal + nonmetal). ' + fm('CCl4') + ' and ' + fm('I2') + ' are molecular.' },
            { h: 'Molecules first (lowest)', html: 'Only weak forces between molecules are overcome, so both melt low. Iodine molecules are much larger than ' + fm('CCl4') + ' molecules, so the forces between them are stronger: ' + fm('CCl4') + ' (−23 °C) &lt; ' + fm('I2') + ' (114 °C).' },
            { h: 'Ionic compounds (highest)', html: 'Strong electrostatic attraction between ions. Coulomb\'s law: attraction grows with the charges and as the ions get smaller. MgO has charges 2+ and 2− and small ions; KBr has 1+ and 1− and larger ions. So KBr (734 °C) &lt; MgO (2852 °C).' }],
          answer: fm('CCl4') + ' &lt; ' + fm('I2') + ' &lt; KBr &lt; MgO' },
        { t: 'example', title: 'Which solution lights the bulb brightest?', problem: 'Four 0.10 M solutions are tested: ' + fm('Na3PO4') + ', ' + fm('CaCl2') + ', KCl and ethanol, ' + fm('C2H5OH') + '. Rank them from brightest to dimmest.',
          steps: [{ h: 'Is it ionic?', html: 'The first three are ionic and release ions; ethanol is molecular and stays as neutral molecules: <b>no ions, no light</b>.' },
            { h: 'Count the ions released', html: fm('Na3PO4') + ' → 3 ' + fm('Na^+') + ' + 1 ' + fm('PO4^3-') + ' = ' + n('4 ions') + ' per formula unit<br>' + fm('CaCl2') + ' → 1 ' + fm('Ca^2+') + ' + 2 ' + fm('Cl^-') + ' = ' + n('3 ions') + '<br>KCl → ' + n('2 ions') },
            { h: 'Multiply by 0.10 M', html: 'Ion concentration: ' + f('0.40 M') + ', ' + f('0.30 M') + ', ' + f('0.20 M') + ' and 0 M. More free ions carry more charge, so a brighter bulb.', why: 'The bulb brightness follows how many mobile charges there are, not the formula mass.' }],
          answer: fm('Na3PO4') + ' &gt; ' + fm('CaCl2') + ' &gt; KCl &gt; ethanol (does not light).' },
        { t: 'example', title: 'Conductivity in three phases', problem: 'Sodium nitrate, ' + fm('NaNO3') + ', and glucose, ' + fm('C6H12O6') + ', are each tested as a solid and dissolved in water. Predict each result.',
          steps: [{ h: 'Solids', html: 'Neither conducts: in solid ' + fm('NaNO3') + ' the ions are locked in the lattice, and glucose has neutral molecules.' },
            { h: 'Dissolved', html: fm('NaNO3') + ' (ionic) separates into free ' + fm('Na^+') + ' and ' + fm('NO3^-') + ' ions: <b>conducts</b>. Glucose dissolves as whole neutral molecules: <b>does not conduct</b>.' },
            { h: 'Bonds inside nitrate', html: 'The ' + fm('NO3^-') + ' ion stays together as a unit because its N–O bonds are covalent. Only the ionic bond is broken by dissolving.' }],
          answer: 'Solids: neither conducts. In water: ' + fm('NaNO3') + ' conducts; glucose does not.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which best explains why NaCl has a much higher melting point than ' + fm('H2O') + '?', choices: ['The covalent bonds in water are weaker than the ionic bonds in NaCl', 'Melting NaCl must overcome strong attractions between ions, but melting water only overcomes weak attractions between molecules', 'NaCl molecules are heavier than water molecules', 'NaCl has covalent bonds, which are stronger than ionic bonds'], answer: 1, why: 'Compare the forces overcome in the change of state. The O–H covalent bonds in water are not broken on melting.' },
        { t: 'check', q: 'Why does a crystal of an ionic compound shatter when hit with a hammer?', choices: ['The covalent bonds snap', 'Layers shift so like charges line up and repel', 'The electrons escape from the lattice', 'The ions melt'], answer: 1, why: 'Moving a layer by one ion puts cations next to cations; repulsion splits the crystal.' },
        { t: 'check', q: 'A solid does not conduct, but its water solution does. The solid is probably', choices: ['a metal', 'an ionic compound', 'a nonpolar molecular compound', 'sugar'], answer: 1, why: 'Ions are fixed in the solid but free in solution. A metal conducts as a solid; sugar and nonpolar molecules do not conduct in solution.' },
        { t: 'check', q: 'Which explains why <i>every</i> soluble ionic compound conducts when dissolved?', choices: ['Water molecules donate electrons to the compound', 'Dissolving separates the compound into free cations and anions that can move', 'Dissolving turns ionic bonds into covalent bonds', 'The solid already contains free electrons'], answer: 1, why: 'Every ionic compound is made of ions. Dissolving frees them, and mobile ions carry charge.' },
        { t: 'drill', title: 'Total ion concentration', make(R) {
          const c = R.pick(CATS.filter((x) => !x.rom && x.f !== 'Ag')), a = R.pick(ANS.filter((x) => !['peroxide', 'thiocyanate'].includes(x.name))), B = buildIonic(c, a), M = R.num(0.05, 0.40, 2), tot = ionTotal(B, B);
          const Bn = B.nc + B.na;
          return { q: 'A <b>' + M + ' M</b> solution of ' + fm(B.formula) + ' dissolves completely. What is the total concentration of ions (mol/L)?', ans: M * Bn, unit: 'M', tol: 0.02, hint: 'Count the ions per formula unit. A polyatomic ion counts as one ion.',
            show: fm(B.formula) + ' gives ' + B.nc + ' cation(s) + ' + B.na + ' anion(s) = ' + Bn + ' ions per formula unit.<br>' + M + ' M × ' + Bn + ' = <b>' + MG.fmtText(M * Bn, 2) + ' M</b>' };
        } },
        { t: 'drill', title: 'Compare the melting points', make(R) {
          const ion = R.pick([['NaCl', 'sodium chloride'], ['MgO', 'magnesium oxide'], ['KBr', 'potassium bromide'], ['CaF2', 'calcium fluoride'], ['LiI', 'lithium iodide']]), mol = R.pick([['CH4', 'methane'], ['CO2', 'carbon dioxide'], ['H2O', 'water'], ['CCl4', 'carbon tetrachloride'], ['NH3', 'ammonia'], ['C2H6', 'ethane']]);
          const swap = R.int(0, 1) === 1, A = swap ? mol : ion, Bq = swap ? ion : mol;
          return { q: 'Which has the higher melting point: <b>' + A[1] + '</b> (' + fm(A[0]) + ') or <b>' + Bq[1] + '</b> (' + fm(Bq[0]) + ')?', choices: [A[1], Bq[1]], ans: swap ? 1 : 0, show: fm(ion[0]) + ' is ionic: strong ionic attractions hold a lattice together. ' + fm(mol[0]) + ' is molecular: only weak forces between molecules. So <b>' + ion[1] + '</b> has the higher melting point.' };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 3: Lewis structures of ions ================= */
  const T3 = {
    id: 'u4-ionlewis', title: 'Lewis structures of ions and ionic compounds', summary: 'Dot symbols, electron transfer, brackets and formula units.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'A <b>Lewis dot symbol</b> shows an atom\'s <b>valence electrons</b> (the outer-shell electrons) as dots around its symbol. The number of valence electrons equals the <b>group number</b> for groups 1 and 2, and the group number minus 10 for groups 13 to 18.' },
        { t: 'diagram', svg: dotSymbolsSvg, caption: 'Dot symbols across period 2. Place single dots on four sides before pairing up; helium and the other noble gases are full.' },
        { t: 'key', items: [
          'Valence electrons: group 1 → 1, group 2 → 2, group 13 → 3, 14 → 4, 15 → 5, 16 → 6, 17 → 7, 18 → 8 (He has 2).',
          'Metals <b>lose</b> their valence electrons and become <b>cations</b> (Na → ' + fm('Na^+') + ', Mg → ' + fm('Mg^2+') + ', Al → ' + fm('Al^3+') + '). Nonmetals <b>gain</b> electrons to reach 8 and become <b>anions</b> (Cl → ' + fm('Cl^-') + ', O → ' + fm('O^2-') + ', N → ' + fm('N^3-') + ').',
          'Drawing an ion: a cation is the symbol with <b>no dots</b> (its outer shell is empty) and an anion has <b>8 dots</b>; both go in <b>square brackets</b> with the <b>charge at the upper right</b>.',
          'Charges must balance. The <b>formula unit</b> is the smallest whole-number ratio of ions: Mg and N give ' + fm('Mg3N2') + ' (three 2+ and two 3− add to zero).',
          'Electrons lost = electrons gained. The total number of electrons transferred per formula unit is (metal atoms × metal charge).'] },
        { t: 'diagram', svg: () => transferSvg('Ca', 'F'), caption: 'Calcium has 2 valence electrons; each fluorine needs 1. Two fluorine atoms are needed, so the formula unit is ' + 'CaF2' + '.' },
        { t: 'warn', items: [
          'Do not draw an ionic bond as a line or a shared pair. Ions are drawn separately, each in brackets.',
          'The bracketed cation has no dots, not the original valence electrons. The electrons moved to the anion.',
          'The charge goes <b>outside</b> the bracket, upper right, as 2+ not +2.',
          'Do not write ' + fm('CaF') + ' or ' + fm('Ca2F2') + '. Show one calcium and two fluorides: ' + fm('CaF2') + '.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Potassium and sulfur', problem: 'Draw the electron-transfer Lewis diagram for the compound formed from potassium and sulfur and give its formula.',
          steps: [{ h: 'Valence electrons', html: 'K is in group 1: ' + g('1 valence electron') + '. S is in group 16: ' + g('6 valence electrons') + ' (it needs 2 more).' },
            { h: 'Charges', html: 'K loses 1 e<sup>−</sup> → ' + n(fm('K^+')) + '. S gains 2 e<sup>−</sup> → ' + n(fm('S^2-')) + ' with 8 dots.' },
            { h: 'Balance', html: 'Each S needs 2 electrons but each K gives only 1, so use <b>two K for one S</b>: 2(+1) + (−2) = 0.' },
            { h: 'Draw', html: 'Two K atoms each with one dot, one S with six dots; arrows send each K electron to the S. After: [K]<sup>+</sup>, [K]<sup>+</sup> and [S with 8 dots]<sup>2−</sup>.' }],
          answer: fm('K2S') + ': two ' + fm('K^+') + ' ions and one ' + fm('S^2-') + ' ion (2 electrons transferred in total).' },
        { t: 'diagram', svg: () => transferSvg('K', 'S'), caption: 'The finished electron-transfer diagram for ' + 'K2S' + '.' },
        { t: 'example', title: 'Magnesium and nitrogen', problem: 'Predict the formula of the compound of magnesium and nitrogen, and say how many electrons are transferred per formula unit.',
          steps: [{ h: 'Ion charges from the groups', html: 'Mg (group 2) → ' + n(fm('Mg^2+')) + '. N (group 15) needs 3 electrons → ' + n(fm('N^3-')) + '.' },
            { h: 'Least common multiple', html: 'The least common multiple of 2 and 3 is ' + k('6') + ': we need 6 positive and 6 negative charges. That is ' + k('3') + ' Mg (3 × 2+ = 6+) and ' + k('2') + ' N (2 × 3− = 6−).' },
            { h: 'Electrons moved', html: 'Each of the 3 Mg atoms gives 2 e<sup>−</sup>: ' + f('6 electrons') + ', and each of the 2 N atoms takes 3 e<sup>−</sup>: 6 electrons. The numbers match.' }],
          answer: fm('Mg3N2') + '; 6 electrons are transferred per formula unit.' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Electron-transfer Lewis diagram maker', desc: 'Pick a main-group metal and a nonmetal. The diagram shows the dots before and the ions after, and the page works out the formula.',
          build(root, MGx) {
            const out = h('div'); let M = 'Na', X = 'Cl';
            const draw = () => {
              const P = pairFormula(M, X);
              out.innerHTML = '<div class="dg">' + transferSvg(M, X) + '</div>' +
                ul(['<b>' + M + '</b> (group ' + E.bySym[M].group + ') has ' + P.c + ' valence electron' + (P.c > 1 ? 's' : '') + ' and loses them: ' + fm(M + '^' + (P.c > 1 ? P.c : '') + '+') + '.',
                  '<b>' + X + '</b> (group ' + E.bySym[X].group + ') has ' + (8 - P.d) + ' valence electrons and gains ' + P.d + ': ' + fm(X + '^' + (P.d > 1 ? P.d : '') + '-') + '.',
                  'Balance the charges: ' + P.a + ' × (+' + P.c + ') + ' + P.b + ' × (−' + P.d + ') = ' + (P.a * P.c - P.b * P.d) + '. Electrons transferred: ' + P.a + ' × ' + P.c + ' = ' + P.a * P.c + '.',
                  '<b>Formula: ' + fm(P.formula) + '</b>, named <b>' + P.name + '</b>.']);
            };
            root.appendChild(MGx.ctl.row(MGx.ctl.select('Metal', MET.map((s) => ({ v: s, t: s + ' – ' + ELNAME(s) })), M, (v) => { M = v; draw(); }), MGx.ctl.select('Nonmetal', NONM.map((s) => ({ v: s, t: s + ' – ' + ELNAME(s) })), X, (v) => { X = v; draw(); })));
            root.appendChild(out); draw();
          },
          states: [['Na', 'Cl'], ['Mg', 'N'], ['Al', 'O'], ['Ba', 'F'], ['Li', 'N'], ['Al', 'S']].map((p) => ({ name: p.join('-'), set(root) { setSels(root, p); } })) }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'How many dots are in the Lewis dot symbol of phosphorus?', choices: ['3', '5', '7', '15'], answer: 1, why: 'P is in group 15, so it has 5 valence electrons.' },
        { t: 'check', q: 'Which is the correct Lewis picture of a magnesium ion?', choices: ['Mg with 2 dots', '[Mg]<sup>2+</sup> with no dots', '[Mg] with 8 dots and a 2− charge', '[Mg]<sup>2−</sup> with no dots'], answer: 1, why: 'Magnesium loses its two valence electrons, so the ion has none, and it is written in brackets with 2+.' },
        { t: 'check', q: 'What is the formula of the compound of aluminum and sulfur?', choices: ['AlS', ('Al<sub>2</sub>S<sub>3</sub>'), ('Al<sub>3</sub>S<sub>2</sub>'), ('Al<sub>3</sub>S<sub>3</sub>')], answer: 1, why: 'Al<sup>3+</sup> and S<sup>2−</sup>: the least common multiple of 3 and 2 is 6, so 2 Al (6+) and 3 S (6−).' },
        { t: 'drill', title: 'Predict the formula', make(R) {
          const m = R.pick(MET), x = R.pick(NONM), P = pairFormula(m, x);
          return { q: 'Write the formula of the compound formed from <b>' + ELNAME(m) + '</b> (' + m + ') and <b>' + ELNAME(x) + '</b> (' + x + ').', ans: [P.formula, P.formula.toUpperCase()], hint: 'Charges come from the group numbers; balance them with the least common multiple. Type the formula like Al2O3.',
            show: m + ' forms ' + fm(m + '^' + (P.c > 1 ? P.c : '') + '+') + ' and ' + x + ' forms ' + fm(x + '^' + (P.d > 1 ? P.d : '') + '-') + '. ' + P.a + ' × ' + P.c + ' = ' + P.b + ' × ' + P.d + ' = ' + P.L + '. Formula: <b>' + fm(P.formula) + '</b>.' };
        } },
        { t: 'drill', title: 'Electrons transferred', make(R) {
          const m = R.pick(MET), x = R.pick(NONM), P = pairFormula(m, x);
          return { q: 'How many electrons are transferred in total when one formula unit of ' + fm(P.formula) + ' forms from its atoms?', ans: P.a * P.c, hint: 'Metal atoms in the formula × the charge of the metal ion.',
            show: P.a + ' ' + m + ' atom(s) each give ' + P.c + ' electron(s): ' + P.a + ' × ' + P.c + ' = <b>' + P.a * P.c + '</b> (the nonmetal atoms take the same number).' };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 4: Lewis structures of molecules ================= */
  function totalVal(fx, charge) { let t = 0; fx.replace(/([A-Z][a-z]?)(\d*)/g, (m, s, c) => { t += val(s) * (c ? +c : 1); return m; }); return t - (charge || 0); }
  function builderText(d, S, step) {
    const cnt = {}; S.A.forEach((a) => { cnt[a.s] = (cnt[a.s] || 0) + 1; });
    const nm = (i) => S.A[i].s + (S.A.filter((a) => a.s === S.A[i].s).length > 1 ? ' #' + (S.A.slice(0, i + 1).filter((a) => a.s === S.A[i].s).length) : '');
    if (step === 1) return '<b>Step 1: count the valence electrons.</b> ' + Object.keys(cnt).map((s) => cnt[s] + ' × ' + s + ' (' + val(s) + ' each) = ' + cnt[s] * val(s)).join('; ') + '. <b>Total = ' + S.T + ' electrons</b> (' + S.T / 2 + ' pairs). Atoms are placed with the least electronegative atom (never H) in the middle.';
    if (step === 2) return '<b>Step 2: skeleton and single bonds.</b> ' + S.nb + ' single bonds use ' + 2 * S.nb + ' electrons. Electrons left: ' + S.T + ' − ' + 2 * S.nb + ' = <b>' + 2 * S.left2 + '</b>.';
    if (step === 3) { const used = 2 * (S.left2 - S.left3); return '<b>Step 3: octets for the outer atoms.</b> ' + (used ? 'Each outer atom except H gets lone pairs until it has 8 electrons (2 in the bond + 6 as lone pairs). That uses ' + used + ' electrons. Electrons left: <b>' + 2 * S.left3 + '</b>.' : 'The outer atoms are all hydrogen, which needs only its bond (2 electrons). Electrons left: <b>' + 2 * S.left3 + '</b>.'); }
    if (step === 4) return '<b>Step 4: leftover electrons go on the central atom(s).</b> ' + (S.left3 ? 'The ' + 2 * S.left3 + ' remaining electrons (' + S.left3 + ' pair' + (S.left3 > 1 ? 's' : '') + ') become lone pairs on the central atom(s).' : 'No electrons are left over, so nothing is added.');
    const a4 = S.around(S.lp4, S.one), short = S.A.map((a, i) => ({ i, e: a4[i] })).filter((o) => S.A[o.i].s !== 'H' && o.e < 8);
    let s = '<b>Step 5: check every octet.</b> ';
    if ((d.conv || []).length) s += short.map((o) => nm(o.i) + ' has only ' + o.e).join(' and ') + '. Move a lone pair from a neighboring atom into a bond: <b>' + d.conv.length + ' lone pair' + (d.conv.length > 1 ? 's' : '') + ' become bonding pairs</b>, making ' + S.ord.map((o, q) => ({ o, q })).filter((x) => x.o > 1).map((x) => (x.o === 2 ? 'a double' : 'a triple') + ' bond between ' + nm(d.bonds[x.q][0]) + ' and ' + nm(d.bonds[x.q][1])).join(' and ') + '. ';
    else s += d.note || 'Every atom already has an octet (hydrogen has 2).';
    const fin = S.around(S.lp5, S.ord);
    s += '<br>Electrons around each atom: ' + S.A.map((a, i) => nm(i) + ' = ' + fin[i]).join(', ') + '. Total in the picture: ' + (S.nb * 2 + S.lp5.reduce((t, x) => t + 2 * x, 0) + S.ord.reduce((t, o) => t + 2 * (o - 1), 0)) + ' = ' + S.T + ' valence electrons.';
    return s;
  }
  const T4 = {
    id: 'u4-lewis', title: 'Lewis structures of molecules', summary: 'Octet rule, the step method, multiple bonds, bond length and energy.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'A <b>Lewis structure</b> shows how the valence electrons of a molecule are arranged: a line is a <b>bonding pair</b> (2 shared electrons) and a pair of dots is a <b>lone pair</b> (not shared). Most atoms follow the <b>octet rule</b>: they end up surrounded by 8 electrons (shared + lone). Hydrogen follows the <b>duet</b> rule: 2.' },
        { t: 'key', title: 'The five-step method', items: [
          '<b>1. Count valence electrons</b> of all atoms (add 1 per negative charge, subtract 1 per positive charge).',
          '<b>2. Skeleton</b>: put the least electronegative atom (not H) in the center, the other atoms around it, join them with single bonds. Hydrogen is always on the outside.',
          '<b>3. Octets for outer atoms</b>: add lone pairs to the outer atoms until each has 8 (H gets none).',
          '<b>4. Leftover electrons</b> go on the central atom as lone pairs.',
          '<b>5. Check octets</b>. If the central atom has fewer than 8, move lone pairs from outer atoms into bonds to make <b>double or triple bonds</b>.'] },
        { t: 'diagram', svg: () => gallerySvg(['H2O', 'NH3', 'CH4', 'HF'], 680, 190, 'Lewis structures with single bonds'), caption: 'Single-bond molecules. The picture is flat: a Lewis structure shows which atoms are bonded and where the lone pairs are, not the 3-D shape.' },
        { t: 'diagram', svg: () => gallerySvg(['CO2', 'O2', 'N2', 'HCN'], 680, 190, 'Lewis structures with double and triple bonds'), caption: 'Multiple bonds: CO2 has two double bonds, O2 a double bond, N2 and HCN a triple bond.' },
        { t: 'h', html: 'Bond order, length and strength' },
        { t: 'p', html: 'The <b>bond order</b> is the number of shared pairs between two atoms (1, 2 or 3). More shared pairs pull the nuclei closer and hold them more tightly.' },
        { t: 'table', caption: 'Typical values (the trend matters, not the exact numbers)', head: ['Bond', 'Order', 'Length (pm)', 'Energy to break (kJ/mol)'], rows: [
          [fm('C–C'), '1', '154', '347'], [fm('C=C'), '2', '134', '614'], [fm('C≡C'), '3', '120', '839'],
          [fm('O–O'), '1', '148', '146'], [fm('O=O'), '2', '121', '495'], [fm('N–N'), '1', '145', '160'], [fm('N=N'), '2', '125', '418'], [fm('N≡N'), '3', '110', '941']] },
        { t: 'key', title: 'Bond order, length and energy', items: [
          'Single < double < triple in <b>strength</b> and <b>bond energy</b>; single > double > triple in <b>length</b>.',
          fm('N2') + ' (triple bond) has a stronger, shorter bond than ' + fm('O2') + ' (double bond), so <b>more energy is needed to break</b> the bond in ' + fm('N2') + '. That is why nitrogen gas is so unreactive.',
          '<b>Bond energy</b> is the energy needed to break one mole of the bond in the gas phase. Breaking bonds absorbs energy; making bonds releases it.'] },
        { t: 'h', html: 'Exceptions to the octet rule' },
        { t: 'table', head: ['Exception', 'What happens', 'Example'], rows: [
          ['Hydrogen', 'only 2 electrons (one bond)', fm('H2O')], ['Boron (and Be)', 'stable with 6 (or 4) around the central atom', fm('BF3')],
          ['Expanded octet', 'central atom in period 3 or below can hold more than 8', fm('PCl5') + ', ' + fm('SF6')], ['Odd-electron molecules', 'an odd number of valence electrons: one atom has 7', 'NO']] },
        { t: 'more', title: 'Go deeper: resonance', blocks: [
          { t: 'p', html: 'Sometimes you can draw the double bond in more than one place. Ozone, ' + fm('O3') + ', has 18 valence electrons. Both structures below are correct and equivalent; they are called <b>resonance structures</b>. The real molecule is a blend (a <b>resonance hybrid</b>): both bonds are the same length, in between a single and a double. ' + fm('SO2') + ' and the nitrate ion behave the same way.' },
          { t: 'diagram', svg: resonanceSvg, caption: 'Resonance structures of ozone are joined by a double-headed arrow. They are not two molecules changing back and forth.' }] },
        { t: 'warn', items: [
          'Count electrons first. If your final picture has a different number of electrons than you counted, something is wrong.',
          'Do not put H in the center, and do not give H a lone pair.',
          'Lone pairs count toward the octet: each double bond (4 e<sup>−</sup>) plus 2 lone pairs (4 e<sup>−</sup>) is 8, as in ' + fm('CO2') + ' for each O.',
          'Carbon almost always makes <b>4 bonds</b>, nitrogen 3, oxygen 2, hydrogen and the halogens 1. Use this as a check.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Nitrogen trifluoride, NF₃', problem: 'Draw the Lewis structure of ' + fm('NF3') + '.',
          steps: [{ h: 'Count electrons', html: 'N: ' + k('5') + '; F: 3 × ' + k('7') + ' = 21. Total = ' + f('26') + ' electrons (13 pairs).' },
            { h: 'Skeleton', html: 'N is less electronegative than F, so N is central with 3 single bonds to F: 3 × 2 = 6 electrons used, 20 left.' },
            { h: 'Outer atoms', html: 'Each F gets 3 lone pairs (6 e<sup>−</sup>): 18 electrons used, <b>2 left</b>.' },
            { h: 'Central atom', html: 'The last 2 electrons are one lone pair on N.', why: 'N now has 3 bonds + 1 lone pair = 8 electrons, so no multiple bonds are needed.' }],
          answer: 'N in the center with three single bonds to F and one lone pair; each F has three lone pairs. (' + fm('NF3') + ' is drawn like ' + fm('NH3') + ' but with fluorine.)' },
        { t: 'diagram', svg: () => molSvg(MOLS.NF3, 5), caption: 'The finished structure of NF3.' },
        { t: 'example', title: 'Phosgene, COCl₂', problem: 'Draw the Lewis structure of phosgene, ' + fm('COCl2') + ', with C in the center.',
          steps: [{ h: 'Count electrons', html: 'C ' + k('4') + ' + O ' + k('6') + ' + 2 Cl (2 × ' + k('7') + ' = 14) = ' + f('24') + ' electrons.' },
            { h: 'Skeleton and outer atoms', html: '3 single bonds (6 e<sup>−</sup>); O and both Cl get 3 lone pairs each (18 e<sup>−</sup>). That is all 24, <b>none left</b>.' },
            { h: 'Check the octets', html: 'Each outer atom has 8, but C has only 3 bonds = ' + n('6 electrons') + '.' },
            { h: 'Make a double bond', html: 'Move one lone pair from O into a C=O bond. Now C has 2 + 2 + 2 + 2 = 8, O has a double bond (4) + 2 lone pairs (4) = 8.', why: 'Move the pair from O, not Cl: oxygen is the one that readily forms double bonds (it has 2 bonds in most compounds).' }],
          answer: 'C=O double bond and two C–Cl single bonds; O has 2 lone pairs, each Cl has 3, C has none.' },
        { t: 'diagram', svg: () => molSvg(MOLS.COCl2, 5), caption: 'Finished structure of phosgene.' },
        { t: 'example', title: 'Ethyne (acetylene), C₂H₂', problem: 'Draw the Lewis structure of ' + fm('C2H2') + ' (H–C–C–H skeleton) and say how many bonds join the carbons.',
          steps: [{ h: 'Count electrons', html: '2 × ' + k('4') + ' + 2 × ' + k('1') + ' = ' + f('10') + ' electrons.' },
            { h: 'Skeleton', html: 'H–C–C–H uses 3 single bonds = 6 electrons. 4 electrons are left.' },
            { h: 'Place the leftovers', html: 'Put the 4 electrons on carbon as lone pairs. One carbon then has 8 but the other has only 4 electrons around it.' },
            { h: 'Share the lone pairs', html: 'Move both lone pairs into the C–C bond. It becomes a <b>triple bond</b> and each carbon has 4 bonds = 8 electrons, with no lone pairs left.', why: 'Carbon wants four bonds: one to H and three to the other C.' }],
          answer: 'H–C≡C–H: a triple bond between the carbons (6 shared electrons), and no lone pairs anywhere.' },
        { t: 'diagram', svg: () => molSvg(MOLS.C2H2, 5), caption: 'Ethyne: a triple bond means a short, strong C–C bond.' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Build the Lewis structure step by step', desc: 'Pick a molecule, then move the slider through the five steps. Each step explains what was done and counts the electrons.',
          build(root, MGx) {
            const out = h('div'); let key = 'H2O', step = 1;
            const draw = () => { const d = MOLS[key], S = stagesOf(d); out.innerHTML = '<div class="dg">' + molSvg(d, step) + '</div><p>' + builderText(d, S, step) + '</p>'; };
            const sl = MGx.ctl.slider('Step', 1, 5, 1, 1, (v) => { step = v; draw(); });
            const sel = MGx.ctl.select('Molecule', Object.keys(MOLS).map((q) => ({ v: q, t: MOLS[q].f + ' – ' + MOLS[q].name })), key, (v) => { key = v; draw(); });
            root.appendChild(MGx.ctl.row(sel, sl)); root.appendChild(out); draw();
          },
          states: [['H2O', 1], ['CO2', 3], ['CO2', 5], ['N2', 4], ['N2', 5], ['CH3OH', 5], ['SO2', 5], ['BF3', 5], ['C2H4', 5], ['HCN', 2]].map((p) => ({ name: p.join('-'), set(root) { setSels(root, [p[0]]); const r = root.querySelector('input[type=range]'); r.value = p[1]; r.dispatchEvent(new Event('input')); } })) }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'How many valence electrons must appear in the Lewis structure of ' + fm('CH3OH') + '?', choices: ['12', '14', '16', '18'], answer: 1, why: 'C 4 + 4 H (1 each) + O 6 = 4 + 4 + 6 = 14.' },
        { t: 'check', q: 'Which bond is the <b>shortest</b>?', choices: ['C–C', 'C=C', 'C≡C', 'They are all the same length'], answer: 2, why: 'More shared pairs pull the atoms closer: triple < double < single in length.' },
        { t: 'check', q: 'Which molecule has a triple bond in its Lewis structure?', choices: [fm('O2'), fm('CO2'), fm('N2'), fm('H2O')], answer: 2, why: 'N2 has 10 valence electrons; the only way to give both N atoms an octet is a triple bond.' },
        { t: 'check', q: 'Which statement about ' + fm('N2') + ' and ' + fm('O2') + ' is correct?', choices: ['O2 has the stronger bond because oxygen is more electronegative', 'N2 needs more energy to break because its bond order is 3', 'They have the same bond energy', 'Neither has a multiple bond'], answer: 1, why: 'Bond order 3 (N≡N) is stronger than bond order 2 (O=O), so more energy is needed to break N2.' },
        { t: 'check', q: 'In the best Lewis structure of ' + fm('BF3') + ', the boron atom has', choices: ['8 electrons and a double bond', '6 electrons and three single bonds', '6 electrons and a lone pair', '2 electrons'], answer: 1, why: 'Boron is an exception: it is stable with 6 electrons. Giving it an octet would need a double B=F bond, which fluorine (very electronegative, one bond only) does not make.' },
        { t: 'drill', title: 'Count the valence electrons', make(R) {
          const L = [['H2O', 0], ['NH3', 0], ['CO2', 0], ['PCl3', 0], ['CH3OH', 0], ['HCN', 0], ['SO2', 0], ['C2H4', 0], ['CH2Cl2', 0], ['H2S', 0], ['NH4', 1], ['NO3', -1], ['SO4', -2], ['CO3', -2], ['OH', -1], ['CN', -1], ['ClO3', -1], ['PO4', -3]];
          const [fx, q] = R.pick(L), ion = q !== 0, t = totalVal(fx, q);
          return { q: 'How many valence electrons must be shown in the Lewis structure of ' + fm(fx + (ion ? '^' + (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-') : '')) + '?', ans: t, hint: ion ? 'Add one electron for each unit of negative charge; subtract one for each unit of positive charge.' : 'Add the group number of each atom.',
            show: fx.replace(/([A-Z][a-z]?)(\d*)/g, (m, s, c) => (c ? c + ' × ' : '') + s + ' (' + val(s) + ') + ').replace(/ \+ $/, '') + (ion ? ', then ' + (q < 0 ? '+' + (-q) + ' for the ' + (-q) + '− charge' : '−' + q + ' for the ' + q + '+ charge') : '') + ' = <b>' + t + '</b>.' };
        } },
        { t: 'drill', title: 'Lone pairs on the central atom', make(R) {
          const kk = R.pick(['H2O', 'NH3', 'CH4', 'CO2', 'HCN', 'SO2', 'PCl3', 'H2S', 'COCl2', 'NF3', 'CH2O', 'CCl4']), d = MOLS[kk], S = stagesOf(d);
          return { q: 'How many lone pairs are on the central atom (' + d.atoms[0][0] + ') of ' + fm(d.f) + ' in its best Lewis structure?', ans: S.lp5[0], hint: 'Count the valence electrons, subtract the bonding electrons and the outer atoms\' lone pairs, and check for multiple bonds.', show: 'Total ' + S.T + ' electrons. After bonds and outer-atom lone pairs, the central atom ' + d.atoms[0][0] + ' ends with <b>' + S.lp5[0] + '</b> lone pair(s).' };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 5: molecular shape ================= */
  const shapeKey = (nl, lp) => (nl + lp === 2 ? 'linear' : nl + lp === 3 ? (lp ? 'bent3' : 'trigplanar') : lp === 0 ? 'tetra' : lp === 1 ? 'pyramid' : 'bent4');
  const SHP = [
    ['H2O', 'O', ['H', 'H'], 2, true, 'Bent, so the two polar O–H dipoles do not cancel (they add toward O).'],
    ['NH3', 'N', ['H', 'H', 'H'], 1, true, 'Pyramidal with a lone pair on N: the bond dipoles and the lone pair do not cancel.'],
    ['CH4', 'C', ['H', 'H', 'H', 'H'], 0, false, 'Perfectly symmetric tetrahedron of identical bonds (and C–H is almost nonpolar): no net dipole.'],
    ['CCl4', 'C', ['Cl', 'Cl', 'Cl', 'Cl'], 0, false, 'The C–Cl bonds are polar, but four identical bonds in a symmetric tetrahedron cancel exactly.'],
    ['CH2Cl2', 'C', ['Cl', 'Cl', 'H', 'H'], 0, true, 'Tetrahedral, but the four atoms are not all the same, so the dipoles do not cancel.'],
    ['CH3Cl', 'C', ['Cl', 'H', 'H', 'H'], 0, true, 'One polar C–Cl bond and three nearly nonpolar C–H bonds: not symmetric.'],
    ['SiCl4', 'Si', ['Cl', 'Cl', 'Cl', 'Cl'], 0, false, 'Four identical polar bonds in a symmetric tetrahedron cancel.'],
    ['CO2', 'C', ['O', 'O'], 0, false, 'Linear and symmetric: two equal dipoles point in opposite directions and cancel.'],
    ['CS2', 'C', ['S', 'S'], 0, false, 'Linear and symmetric, and the C–S bond is essentially nonpolar.'],
    ['BeCl2', 'Be', ['Cl', 'Cl'], 0, false, 'Linear and symmetric (Be is an octet exception with only 4 electrons around it).'],
    ['HCN', 'C', ['H', 'N'], 0, true, 'Linear, but the two ends are different atoms, so the dipoles do not cancel.'],
    ['BF3', 'B', ['F', 'F', 'F'], 0, false, 'Flat triangle of three identical polar bonds: the dipoles cancel.'],
    ['CH2O', 'C', ['O', 'H', 'H'], 0, true, 'Flat, but the C=O dipole is much larger than the C–H ones: net dipole toward O.'],
    ['SO2', 'S', ['O', 'O'], 1, true, 'Bent because of the lone pair on S: the two S–O dipoles do not cancel.'],
    ['PCl3', 'P', ['Cl', 'Cl', 'Cl'], 1, true, 'Pyramidal with a lone pair on P: net dipole.'],
    ['NF3', 'N', ['F', 'F', 'F'], 1, true, 'Pyramidal with a lone pair: net dipole.'],
    ['OF2', 'O', ['F', 'F'], 2, true, 'Bent: the two O–F dipoles do not cancel.']
  ];
  const SHAPE_NAME = (key) => (key === 'bent3' || key === 'bent4' ? 'bent' : SHAPES[key].name);
  const T5 = {
    id: 'u4-shape', title: 'Molecular shape (VSEPR) and polarity', summary: 'Electron domains, the six basic shapes, angles and polar molecules.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'The Lewis structure is flat, but molecules are 3-D. <b>VSEPR</b> (valence shell electron-pair repulsion) says: regions of negative charge repel, so they spread as far apart as possible. A region of electrons around the central atom is an <b>electron domain</b>: each <b>bond</b> (single, double or triple counts as <b>one</b> domain) and each <b>lone pair</b> is one domain.' },
        { t: 'key', items: [
          'Shape from the Lewis structure: (1) count <b>domains</b> on the central atom (bonded atoms + lone pairs); (2) that sets the arrangement; (3) the <b>shape</b> is named by where the <b>atoms</b> are, ignoring the lone pairs.',
          '2 domains: linear 180°. 3 domains: trigonal planar 120° (0 lone pairs) or bent about 119° (1 lone pair). 4 domains: tetrahedral 109.5° (0 lone pairs), trigonal pyramidal about 107° (1 lone pair), bent about 104.5° (2 lone pairs).',
          'Lone pairs take more room than bonding pairs, so they squeeze the bond angles a little below the ideal value (109.5° → 107° → 104.5°).',
          'A molecule is <b>polar</b> if it has polar bonds <b>and</b> a shape in which the bond dipoles do not cancel. If it is symmetric (identical outer atoms, no lone pair on the center) the dipoles cancel and it is <b>nonpolar</b>.'] },
        { t: 'diagram', svg: shapesSvg, caption: 'The six shapes you need. Look at the central atom: count its bonded atoms and its lone pairs.' },
        { t: 'table', caption: 'Domains to shape', head: ['Bonded atoms', 'Lone pairs', 'Domains', 'Shape', 'Angle', 'Example'], rows: [
          ['2', '0', '2', 'linear', '180°', fm('CO2')], ['3', '0', '3', 'trigonal planar', '120°', fm('BF3')], ['2', '1', '3', 'bent', 'about 119°', fm('SO2')],
          ['4', '0', '4', 'tetrahedral', '109.5°', fm('CH4')], ['3', '1', '4', 'trigonal pyramidal', 'about 107°', fm('NH3')], ['2', '2', '4', 'bent', 'about 104.5°', fm('H2O')]] },
        { t: 'h', html: 'Is the molecule polar?' },
        { t: 'p', html: 'Each polar bond is a small arrow (a <b>dipole</b>) pointing toward the more electronegative atom. Add the arrows like forces. If they cancel the molecule is nonpolar; if they leave a net push it is polar. Polar molecules attract each other more strongly, and a polar molecule has a partly positive end and a partly negative end.' },
        { t: 'diagram', svg: polaritySvg, caption: 'Same kind of polar bonds, different result: the linear shape of CO2 cancels the dipoles, the bent shape of H2O does not.' },
        { t: 'warn', items: [
          'The shape name comes from the <b>atoms</b>. Water has 4 domains but is called <b>bent</b>, not tetrahedral. Ammonia is <b>trigonal pyramidal</b>.',
          'A double bond is <b>one</b> domain: ' + fm('CO2') + ' has 2 domains (linear), not 4.',
          '"Polar bonds" does not mean "polar molecule". ' + fm('CO2') + ', ' + fm('CCl4') + ' and ' + fm('BF3') + ' have polar bonds but are nonpolar molecules.',
          'A lone pair on the central atom almost always makes the molecule polar (unless it is symmetric, as in xenon compounds you will not need here).'] },
        { t: 'tip', html: 'On a multiple-choice question: draw the Lewis structure fast, count lone pairs on the <b>central</b> atom, and use the table: <b>0 lone pairs</b> → the shape name has no "bent" or "pyramidal"; <b>1 lone pair</b> → pyramidal (4 domains) or bent (3 domains); <b>2 lone pairs</b> → bent.' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Shape and polarity of PCl₃', problem: 'Predict the shape, the approximate bond angle and the polarity of ' + fm('PCl3') + '.',
          steps: [{ h: 'Lewis structure', html: 'P ' + k('5') + ' + 3 Cl (3 × ' + k('7') + ') = ' + f('26') + ' electrons. P is central with 3 single bonds; each Cl has 3 lone pairs (18 e<sup>−</sup>); the last 2 electrons are a lone pair on P.' },
            { h: 'Count domains on P', html: '3 bonded atoms + 1 lone pair = ' + n('4 domains') + '. The domains point to the corners of a tetrahedron.' },
            { h: 'Name the shape', html: 'Only 3 corners hold atoms, the 4th holds a lone pair: <b>trigonal pyramidal</b>, with an angle a little below 109.5° (the real angle is about 100°).' },
            { h: 'Polarity', html: 'P–Cl bonds are polar (ΔEN = 3.16 − 2.19 = 0.97) and the pyramid is not symmetric, so the dipoles do not cancel: <b>polar</b>.' }],
          answer: 'Trigonal pyramidal, bond angle below 109.5°, polar.' },
        { t: 'example', title: 'Same shape, different polarity', problem: 'Both ' + fm('SiCl4') + ' and ' + fm('SiHCl3') + ' are tetrahedral. Which is polar?',
          steps: [{ h: 'Shape of each', html: 'Each has 4 bonded atoms and no lone pairs on Si: tetrahedral, 109.5°.' },
            { h: 'SiCl₄', html: 'All four bonds are identical Si–Cl bonds (ΔEN = 3.16 − 1.90 = ' + f('1.26') + '). Equal dipoles in a symmetric tetrahedron cancel: <b>nonpolar</b>.' },
            { h: 'SiHCl₃', html: 'One Si–H (ΔEN 0.30, nearly nonpolar) replaces a Si–Cl. The three Si–Cl dipoles are no longer balanced, leaving a net dipole toward the Cl side: <b>polar</b>.', why: 'Symmetry is what matters: replace one identical outer atom with a different one and the symmetry is lost.' }],
          answer: fm('SiCl4') + ' is nonpolar; ' + fm('SiHCl3') + ' is polar.' },
        { t: 'example', title: 'Methanal (formaldehyde), CH₂O', problem: 'Give the shape around carbon and the polarity of ' + fm('CH2O') + '.',
          steps: [{ h: 'Lewis structure', html: 'C 4 + 2 H 2 + O 6 = ' + f('12') + ' electrons. C central with single bonds to O, H, H uses 6; O gets 3 lone pairs (6): none left. C has only 6, so make a C=O double bond (O keeps 2 lone pairs).' },
            { h: 'Domains on C', html: 'C=O (1 domain, double bond counts once) + 2 C–H = ' + n('3 domains') + ', 0 lone pairs on C.' },
            { h: 'Shape and polarity', html: '<b>Trigonal planar</b>, about 120°. The C=O dipole is large and the two C–H dipoles are tiny, so the molecule is <b>polar</b> (negative end at O).' }],
          answer: 'Trigonal planar, about 120°, polar.' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Pick a molecule: domains, shape, angle, polarity', desc: 'Choose a molecule. The picture shows the central atom, the bonded atoms and the lone pairs (orange dots).',
          build(root, MGx) {
            const out = h('div'); let cur = 'H2O';
            const draw = () => {
              const m = SHP.find((q) => q[0] === cur), nl = m[2].length, lp = m[3], key = shapeKey(nl, lp), S = SHAPES[key];
              const bd = SV.make(360, 250, { title: 'Shape of ' + m[0], desc: SHAPE_NAME(key) + ' molecule' });
              shapeFig(bd, 180, 128, key, m[1], m[2]);
              out.innerHTML = '<div class="dg">' + bd.html() + '</div>' + ul([
                'Electron domains on ' + m[1] + ': ' + nl + ' bonded atom' + (nl > 1 ? 's' : '') + ' + ' + lp + ' lone pair' + (lp === 1 ? '' : 's') + ' = <b>' + (nl + lp) + ' domains</b>.',
                'Arrangement of the domains: ' + ['', '', 'linear', 'trigonal planar', 'tetrahedral'][nl + lp] + '.',
                'Molecular shape: <b>' + SHAPE_NAME(key) + '</b>' + (key === 'bent3' || key === 'bent4' || key === 'pyramid' ? ' (the lone pair' + (lp > 1 ? 's are' : ' is') + ' not part of the shape name)' : '') + '. Bond angle: <b>' + S.ang + '</b>.',
                'Polarity: <b>' + (m[4] ? 'polar' : 'nonpolar') + '</b>. ' + m[5]]);
            };
            root.appendChild(MGx.ctl.row(MGx.ctl.select('Molecule', SHP.map((q) => ({ v: q[0], t: q[0] })), cur, (v) => { cur = v; draw(); })));
            root.appendChild(out); draw();
          },
          states: ['H2O', 'NH3', 'CH4', 'CO2', 'BF3', 'SO2', 'CH2Cl2', 'HCN'].map((s) => ({ name: s, set(root) { setSels(root, [s]); } })) }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'What is the shape of the ' + fm('H2S') + ' molecule?', choices: ['linear', 'bent', 'trigonal pyramidal', 'tetrahedral'], answer: 1, why: 'S has 2 bonds and 2 lone pairs (4 domains): bent, like water.' },
        { t: 'check', q: 'A molecule has a central atom with 3 bonded atoms and no lone pairs. The shape and angle are', choices: ['trigonal pyramidal, 107°', 'trigonal planar, 120°', 'bent, 120°', 'tetrahedral, 109.5°'], answer: 1, why: 'Three domains and no lone pairs give a flat triangle with 120°.' },
        { t: 'check', q: 'Why is ' + fm('CO2') + ' nonpolar although each C=O bond is polar?', choices: ['The C=O bonds are actually nonpolar', 'The molecule is linear, so the two equal dipoles cancel', 'Carbon has a lone pair', 'Carbon dioxide is ionic'], answer: 1, why: 'The bond dipoles are equal and opposite in a symmetric linear molecule.' },
        { t: 'check', q: 'Which molecule is polar?', choices: [fm('CCl4'), fm('BF3'), fm('NH3'), fm('CO2')], answer: 2, why: 'NH3 is trigonal pyramidal (lone pair on N), so the dipoles do not cancel. The other three are symmetric.' },
        { t: 'check', q: 'Why is the H–O–H angle in water (104.5°) smaller than the tetrahedral angle 109.5°?', choices: ['Hydrogen atoms repel each other', 'The two lone pairs repel more strongly than bonding pairs and squeeze the bond angle', 'Oxygen has only two electrons', 'Water is linear'], answer: 1, why: 'A lone pair is held by only one nucleus, so it spreads out and pushes the bonding pairs closer together.' },
        { t: 'drill', title: 'Name the shape', make(R) {
          const m = R.pick(SHP), key = shapeKey(m[2].length, m[3]), names = ['linear', 'trigonal planar', 'bent', 'trigonal pyramidal', 'tetrahedral'];
          return { q: 'What is the molecular shape of <b>' + fm(m[0]) + '</b>? (central atom ' + m[1] + ')', choices: names, ans: names.indexOf(SHAPE_NAME(key)), show: m[1] + ' has ' + m[2].length + ' bonded atoms and ' + m[3] + ' lone pair(s): ' + (m[2].length + m[3]) + ' domains → <b>' + SHAPE_NAME(key) + '</b>.' };
        } },
        { t: 'drill', title: 'Polar or nonpolar?', make(R) {
          const m = R.pick(SHP);
          return { q: 'Is a molecule of <b>' + fm(m[0]) + '</b> polar or nonpolar?', choices: ['polar', 'nonpolar'], ans: m[4] ? 0 : 1, show: '<b>' + (m[4] ? 'Polar' : 'Nonpolar') + '</b>. ' + m[5] };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 6: naming ionic compounds ================= */
  const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const chargeUni = (q) => (Math.abs(q) > 1 ? String(Math.abs(q)).split('').map((c) => SUPD[+c]).join('') : '') + (q > 0 ? '⁺' : '⁻');
  const catLabel = (c) => c.f + chargeUni(c.q) + '  ' + catName(c);
  const anLabel = (a) => a.f + chargeUni(a.q) + '  ' + a.name;
  const iC = (fx, q) => CATS.findIndex((c) => c.f === fx && c.q === q), iA = (fx) => ANS.findIndex((a) => a.f === fx);
  const altNames = (B, a) => { const arr = [B.name]; const m = /\((.*)\)/.exec(a.name); if (m) arr.push(catName({ name: B.name.split(' ')[0], rom: 0 }) + ' ' + m[1]); return arr; };
  const polyRows = (() => {
    const ordr = POLY.slice().sort((a, b) => b.q - a.q || (a.name < b.name ? -1 : 1)), rows = [];
    for (let i = 0; i < ordr.length; i += 2) { const A = ordr[i], B = ordr[i + 1]; rows.push([A.name, fm(A.f + '^' + (Math.abs(A.q) > 1 ? Math.abs(A.q) : '') + (A.q > 0 ? '+' : '-')), B ? B.name : '', B ? fm(B.f + '^' + (Math.abs(B.q) > 1 ? Math.abs(B.q) : '') + (B.q > 0 ? '+' : '-')) : '']); }
    return rows;
  })();
  const T6 = {
    id: 'u4-ionicnames', title: 'Naming and writing ionic formulas', summary: 'Charges, Roman numerals, polyatomic ions, the crisscross method.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'key', items: [
          'An ionic compound is named <b>cation first, then anion</b>, and written the same way: ' + fm('Na2SO4') + ' = sodium sulfate. No prefixes (never "disodium").',
          'A <b>monatomic cation</b> keeps the element\'s name (sodium, calcium). A <b>monatomic anion</b> takes the root plus <b>-ide</b>: chlorine → chloride, oxygen → oxide, sulfur → sulfide, nitrogen → nitride, phosphorus → phosphide.',
          'Charges from the table: group 1 is 1+, group 2 is 2+, Al is 3+, Zn is 2+, Ag is 1+; group 15 is 3−, group 16 is 2−, group 17 is 1−.',
          '<b>Transition metals</b> (and Sn and Pb) can form more than one ion. Their name needs a <b>Roman numeral = the charge of the cation</b>: iron(III) is ' + fm('Fe^3+') + '; copper(I) is ' + fm('Cu^+') + '. Do <b>not</b> use a numeral for group 1, group 2, Al, Zn, Ag (they have one charge only).',
          'Writing the formula: the total positive charge must equal the total negative charge. <b>Crisscross</b> the numbers, drop the signs, and reduce to the smallest whole-number ratio.',
          '<b>Parentheses</b> go around a polyatomic ion only when you need more than one of it: ' + fm('Ca(NO3)2') + ' but ' + fm('CaSO4') + '. Never change the subscripts inside a polyatomic ion.',
          '<b>Roman numeral from a formula</b>: (total charge of the anions) ÷ (number of metal atoms) = charge of the metal. ' + fm('Fe2O3') + ': 3 × 2− = 6−, so each Fe is 6 ÷ 2 = 3+: iron(III) oxide.'] },
        { t: 'diagram', svg: crissSvg, caption: 'Crisscross for aluminum oxide: the 3 from Al³⁺ goes to oxygen and the 2 from O²⁻ goes to aluminum.' },
        { t: 'table', caption: 'Metals that need a Roman numeral (common ions)', head: ['Metal', 'Charges', 'Examples'], rows: [
          ['iron, Fe', '2+, 3+', 'iron(II) oxide FeO; iron(III) oxide ' + fm('Fe2O3')], ['copper, Cu', '1+, 2+', 'copper(I) oxide ' + fm('Cu2O') + '; copper(II) oxide CuO'], ['lead, Pb', '2+, 4+', 'lead(II) chloride ' + fm('PbCl2') + '; lead(IV) oxide ' + fm('PbO2')],
          ['tin, Sn', '2+, 4+', 'tin(II) fluoride ' + fm('SnF2')], ['cobalt, Co', '2+, 3+', 'cobalt(III) chloride ' + fm('CoCl3')], ['chromium, Cr', '2+, 3+ (also 6+ in chromate)', 'chromium(III) oxide ' + fm('Cr2O3')], ['manganese, Mn', '2+ (4+, 7+)', 'manganese(II) sulfate ' + fm('MnSO4')]] },
        { t: 'warn', items: [
          'Do not use a Roman numeral for a metal with only one charge: it is "calcium chloride", not "calcium(II) chloride".',
          'The Roman numeral is the <b>charge of one metal ion</b>, not the subscript. In ' + fm('FeCl3') + ' the 3 is the number of Cl, and the iron is also 3+ by coincidence; in ' + fm('Fe2O3') + ' the iron is 3+, not 2.',
          'Crisscross can give unreduced formulas: ' + fm('Pb^4+') + ' with ' + fm('O^2-') + ' gives ' + fm('Pb2O4') + ', which reduces to ' + fm('PbO2') + '.',
          'Do not put parentheses around a single polyatomic ion: ' + fm('NaOH') + ', not Na(OH). But do for 2 or more: ' + fm('Mg(OH)2') + '.',
          'Watch the endings: sulfate/sulfite, nitrate/nitrite, chlorate/chlorite have different numbers of oxygen atoms.'] },
        { t: 'tip', html: 'To find the Roman numeral on a test, <b>treat the anion as known and solve for the metal</b>: write the total negative charge, divide by the number of metal atoms. Always check that the charges add to zero.' }
      ] },
      { title: 'Polyatomic ions', blocks: [
        { t: 'p', html: 'A <b>polyatomic ion</b> is a group of atoms joined by covalent bonds that carries an overall charge. It behaves as one unit in a formula. You must know these names, formulas and charges (the honors exam provides a periodic table but not this list).' },
        { t: 'table', caption: 'Common polyatomic ions (ordered by charge)', head: ['Name', 'Ion', 'Name', 'Ion'], rows: polyRows },
        { t: 'key', title: 'Patterns that save memory', items: [
          'The <b>-ate</b> ion is the "base" form; the <b>-ite</b> ion has <b>one fewer oxygen</b> and the same charge: nitrate ' + fm('NO3^-') + ' / nitrite ' + fm('NO2^-') + '; sulfate ' + fm('SO4^2-') + ' / sulfite ' + fm('SO3^2-') + '; phosphate ' + fm('PO4^3-') + ' / phosphite ' + fm('PO3^3-') + '.',
          'The chlorine family: <b>per</b>chlorate ' + fm('ClO4^-') + ' (one more O than chlorate), chlorate ' + fm('ClO3^-') + ', chlorite ' + fm('ClO2^-') + ', <b>hypo</b>chlorite ' + fm('ClO^-') + ' (one fewer O than chlorite). The charge stays 1−.',
          'Adding H<sup>+</sup> to an ion lowers its charge by 1 and puts "hydrogen" (or "bi") in the name: carbonate ' + fm('CO3^2-') + ' → hydrogen carbonate (bicarbonate) ' + fm('HCO3^-') + '; phosphate → hydrogen phosphate ' + fm('HPO4^2-') + ' → dihydrogen phosphate ' + fm('H2PO4^-') + '.',
          'Ammonium ' + fm('NH4^+') + ' is the only common polyatomic <b>cation</b>. Hydroxide, cyanide and peroxide end in -ide but are polyatomic.',
          'Most polyatomic anions have charge 1− or 2−. Only phosphate and phosphite are 3−.'] },
        { t: 'check', q: 'Which is the formula of the sulfite ion?', choices: [fm('SO4^2-'), fm('SO3^2-'), fm('SO3^-'), fm('S2O3^2-')], answer: 1, why: 'Sulfite has one less oxygen than sulfate (' + fm('SO4^2-') + ') and the same 2− charge. ' + fm('S2O3^2-') + ' is thiosulfate.' },
        { t: 'check', q: 'Which ion is hypochlorite?', choices: [fm('ClO4^-'), fm('ClO3^-'), fm('ClO2^-'), fm('ClO^-')], answer: 3, why: 'hypo- means one fewer oxygen than the -ite ion (chlorite, ' + fm('ClO2^-') + '), so ' + fm('ClO^-') + '.' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Formula from a name: iron(III) carbonate', problem: 'Write the formula of iron(III) carbonate.',
          steps: [{ h: 'Write the ions', html: 'Iron(III): ' + g(fm('Fe^3+')) + '. Carbonate: ' + k(fm('CO3^2-')) + ' (look up the polyatomic ion).' },
            { h: 'Balance the charge', html: 'The least common multiple of 3 and 2 is 6: two Fe (2 × 3+ = 6+) and three carbonate (3 × 2− = 6−). Crisscross gives the same numbers: Fe gets the 2, carbonate gets the 3.' },
            { h: 'Parentheses', html: 'Three carbonates are needed, so the polyatomic ion goes in parentheses with the subscript outside: ' + f(fm('Fe2(CO3)3')) + '.', why: 'Without parentheses ' + fm('CO3') + '3 would mean 3 oxygens in the wrong place, and "CO33" is meaningless.' }],
          answer: fm('Fe2(CO3)3') },
        { t: 'example', title: 'Name from a formula: Cu(NO₂)₂', problem: 'Name ' + fm('Cu(NO2)2') + '.',
          steps: [{ h: 'Identify the ions', html: 'Copper (a metal that needs a numeral) and ' + k(fm('NO2^-')) + ' = nitrite. There are 2 nitrite ions (the parentheses).' },
            { h: 'Find the metal charge', html: 'Total negative charge = 2 × (1−) = 2−. One Cu must balance it, so ' + n('Cu = 2+') + '.' },
            { h: 'Name', html: 'cation first with its Roman numeral, then the anion.' }],
          answer: 'copper(II) nitrite' },
        { t: 'example', title: 'Name from a formula: Sn₃(PO₄)₄', problem: 'Name ' + fm('Sn3(PO4)4') + '.',
          steps: [{ h: 'Total negative charge', html: '4 × ' + k('3−') + ' (phosphate is ' + fm('PO4^3-') + ') = ' + f('12−') + '.' },
            { h: 'Charge on each tin', html: 'Three Sn atoms share 12+: 12 ÷ 3 = ' + n('4+') + '.' },
            { h: 'Name', html: 'tin(IV) phosphate. Check: 3(4+) + 4(3−) = 12 − 12 = 0.' }],
          answer: 'tin(IV) phosphate' },
        { t: 'example', title: 'Formula with a polyatomic ion and reducing', problem: 'Write the formula for (a) aluminum dichromate and (b) lead(IV) oxide.',
          steps: [{ h: '(a) Ions', html: 'Aluminum ' + g(fm('Al^3+')) + ', dichromate ' + k(fm('Cr2O7^2-')) + '.' },
            { h: '(a) Crisscross', html: 'Al gets 2, dichromate gets 3. The polyatomic ion needs parentheses: ' + f(fm('Al2(Cr2O7)3')) + '. The 7 and the 2 inside stay as they are.' },
            { h: '(b) Ions', html: 'Lead(IV) ' + g(fm('Pb^4+')) + ', oxide ' + k(fm('O^2-')) + '.' },
            { h: '(b) Crisscross, then reduce', html: 'Crisscross gives ' + fm('Pb2O4') + ', which has a common factor of 2: reduce to ' + f(fm('PbO2')) + '. Check: 4+ + 2(2−) = 0.', why: 'A formula shows the simplest ratio of ions.' }],
          answer: '(a) ' + fm('Al2(Cr2O7)3') + '; (b) ' + fm('PbO2') }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Formula and name builder', desc: 'Choose a cation and an anion. The steps show the charges, the crisscross, the formula and the name.',
          build(root, MGx) {
            const out = h('div'); let ci = iC('Na', 1), ai = iA('Cl');
            const draw = () => {
              const c = CATS[ci], a = ANS[ai], B = buildIonic(c, a), sc = -a.q, sa = c.q, gg = gcd(sc, sa);
              out.innerHTML = '<ol class="wsteps">' +
                '<li><b>Charges.</b> Cation ' + ionTxt(c) + ' (' + catName(c) + '), anion ' + ionTxt(a) + ' (' + a.name + ').</li>' +
                '<li><b>Crisscross.</b> The cation gets subscript ' + sc + ' (from the anion charge), the anion gets ' + sa + ' (from the cation charge): ' + fm(c.f) + '<sub>' + sc + '</sub> ' + fm(a.f) + '<sub>' + sa + '</sub>' + (gg > 1 ? '. Both subscripts divide by ' + gg + ', so reduce to ' + B.nc + ' and ' + B.na + '.' : '. The numbers cannot be reduced.') + '</li>' +
                '<li><b>Formula.</b> ' + (B.na > 1 && a.poly ? 'Parentheses around ' + fm(a.f) + ' because more than one is needed. ' : '') + (a.poly && B.na === 1 ? 'Only one ' + fm(a.f) + ', so no parentheses. ' : '') + (c.poly && B.nc > 1 ? 'Parentheses around ' + fm(c.f) + ' too. ' : '') + '<b>' + fm(B.formula) + '</b>. Charge check: ' + B.nc + ' × (' + (c.q > 0 ? '+' : '') + c.q + ') + ' + B.na + ' × (' + a.q + ') = ' + (B.nc * c.q + B.na * a.q) + '.</li>' +
                '<li><b>Name.</b> ' + (c.rom ? 'The metal can have several charges, so its charge goes in Roman numerals: ' + ROM[c.q] + ' = ' + c.q + '+. ' : 'This cation has only one common charge, so no Roman numeral. ') + '<b>' + B.name + '</b>' + (a.name.indexOf('(') > -1 ? ' (also called ' + a.name.replace(/^.*\((.*)\)/, '$1') + ')' : '') + '.</li></ol>';
            };
            const copts = CATS.map((c, i) => ({ v: i, t: catLabel(c) })), aopts = ANS.map((a, i) => ({ v: i, t: anLabel(a) }));
            root.appendChild(MGx.ctl.row(MGx.ctl.select('Cation', copts, ci, (v) => { ci = +v; draw(); }), MGx.ctl.select('Anion', aopts, ai, (v) => { ai = +v; draw(); })));
            root.appendChild(out); draw();
          },
          states: [['Na', 1, 'Cl'], ['Fe', 3, 'SO4'], ['NH4', 1, 'PO4'], ['Pb', 4, 'O'], ['Ca', 2, 'OH'], ['Al', 3, 'Cr2O7'], ['Mg', 2, 'SO4']].map((p) => ({ name: p[0] + p[1] + '-' + p[2], set(root) { setSels(root, [iC(p[0], p[1]), iA(p[2])]); } })) }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'What is the formula of calcium nitrate?', choices: [fm('CaNO3'), fm('Ca(NO3)2'), fm('Ca2NO3'), fm('Ca(NO2)2')], answer: 1, why: 'Calcium is 2+, nitrate is ' + fm('NO3^-') + ' (1−), so two nitrates are needed: parentheses around the polyatomic ion.' },
        { t: 'check', q: 'What is the correct name of ' + fm('FeCl2') + '?', choices: ['iron chloride', 'iron(I) chloride', 'iron(II) chloride', 'iron(III) chloride'], answer: 2, why: 'Two chloride ions give 2− in total, shared by one Fe: Fe is 2+.' },
        { t: 'check', q: 'What is the name of ' + fm('Cu2O') + '?', choices: ['copper(I) oxide', 'copper(II) oxide', 'dicopper oxide', 'copper oxide'], answer: 0, why: 'One oxide is 2−, split between two Cu: each Cu is 1+.' },
        { t: 'check', q: 'Which formula is not written in its simplest form?', choices: [fm('Al2O3'), fm('Mg2(SO4)2'), fm('Na3PO4'), fm('Ca(OH)2')], answer: 1, why: fm('Mg2(SO4)2') + ' reduces to ' + fm('MgSO4') + ' (Mg 2+ and sulfate 2− are 1 : 1).' },
        { t: 'check', q: 'In ' + fm('Co2(SO4)3') + ' the charge on cobalt is', choices: ['2+', '3+', '6+', '4+'], answer: 1, why: '3 × 2− = 6−, shared by 2 Co: 3+ each, so cobalt(III) sulfate.' },
        { t: 'drill', title: 'Write the formula', make(R) {
          const c = R.pick(CATS), a = R.pick(ANS), B = buildIonic(c, a);
          return { q: 'Write the formula of <b>' + B.name + '</b>.', ans: B.formula, hint: 'Charges: ' + c.f + ' ' + c.q + '+ and ' + a.f + ' ' + -a.q + '−. Crisscross, reduce, and use parentheses for a polyatomic ion that is needed more than once. Type it like Fe2(SO4)3.',
            show: ionTxt(c) + ' and ' + ionTxt(a) + ': ' + B.nc + ' × ' + c.q + ' = ' + B.na + ' × ' + -a.q + ' = ' + B.L + '. Formula: <b>' + fm(B.formula) + '</b>.' };
        } },
        { t: 'drill', title: 'Name the compound', make(R) {
          const c = R.pick(CATS), a = R.pick(ANS), B = buildIonic(c, a);
          return { q: 'Name the compound <b>' + fm(B.formula) + '</b>. (Include a Roman numeral if the metal needs one, e.g. iron(III) sulfate.)', ans: altNames(B, a), hint: 'Find the cation and anion; if the cation is a metal with several possible charges, find its charge from the anions.',
            show: 'Cation ' + ionTxt(c) + ', anion ' + ionTxt(a) + (c.rom ? ' (the metal charge comes from balancing the anion charge)' : '') + '. Name: <b>' + B.name + '</b>.' };
        } },
        { t: 'drill', title: 'Find the Roman numeral', make(R) {
          const c = R.pick(CATS.filter((x) => x.rom)), a = R.pick(ANS.filter((x) => !x.name.startsWith('perox'))), B = buildIonic(c, a);
          return { q: 'What is the charge of the metal ion in <b>' + fm(B.formula) + '</b>? (Type the number, such as 3.)', ans: [String(c.q), ROM[c.q]], hint: 'Total anion charge ÷ number of metal ions.',
            show: B.na + ' × (' + a.q + ') = ' + B.na * a.q + ' from the anions, shared by ' + B.nc + ' metal ion(s): <b>' + c.q + '+</b>, so <b>' + B.name + '</b>.' };
        } }
      ] }
    ]
  };

  /* ================= TOPIC 7: molecular compounds and acids ================= */
  const POOL = [];
  [['Na', 1, 'NO3'], ['Cu', 2, 'SO4'], ['Fe', 3, 'Cl'], ['NH4', 1, 'Br'], ['Ca', 2, 'ClO'], ['Al', 3, 'OH'], ['Pb', 4, 'O'], ['Ba', 2, 'C2H3O2'], ['K', 1, 'Cr2O7'], ['Mg', 2, 'N'], ['Ni', 2, 'PO4'], ['Zn', 2, 'CO3']].forEach((p) => { const B = ionic(p[0], p[1], p[2]); POOL.push({ type: 'ionic', f: B.formula, name: B.name, why: 'It contains a metal (or ' + fm('NH4^+') + '), so it is ionic: name the cation, then the anion' + (findCat(p[0], p[1]).rom ? ', with a Roman numeral for the metal charge.' : '.') }); });
  [['N', 2, 'O', 3], ['P', 1, 'Cl', 5], ['S', 1, 'F', 6], ['Cl', 2, 'O', 7], ['C', 1, 'S', 2], ['Xe', 1, 'F', 4], ['N', 1, 'F', 3], ['P', 4, 'S', 3], ['Si', 1, 'Cl', 4], ['N', 2, 'O', 5]].forEach((m) => POOL.push({ type: 'molecular', f: molFormula.apply(null, m), name: molName.apply(null, m), why: 'Two nonmetals, so it is molecular: use Greek prefixes and the -ide ending.' }));
  ['HCl', 'HNO3', 'H2SO4', 'HClO4', 'H3PO4', 'HBr', 'HClO', 'H2CO3', 'HNO2', 'H2SO3'].forEach((a) => { const q = ACIDS.find((x) => x[0] === a); POOL.push({ type: 'acid', f: a, name: q[1] + ' acid', why: 'It starts with H and is an acid: the name comes from the anion (' + anionOf(a) + ').' }); });
  const TYPE_NAME = { ionic: 'ionic', molecular: 'molecular', acid: 'an acid' };
  const T7 = {
    id: 'u4-covnames', title: 'Naming molecular compounds and acids', summary: 'Greek prefixes, binary acids, oxyacids, and deciding which rule to use.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Molecular (covalent) compounds are made of <b>two nonmetals</b>. Because the same two elements can combine in several ratios (CO and ' + fm('CO2') + '; NO, ' + fm('NO2') + ', ' + fm('N2O4') + '), the name must say <b>how many atoms</b> of each. Greek prefixes do that job.' },
        { t: 'key', items: [
          'Name = <b>prefix + first element</b> (leave out <i>mono-</i> on the first element), then <b>prefix + root of the second element + -ide</b> (always include the prefix, even mono-).',
          'Prefixes: <b>mono</b> 1, <b>di</b> 2, <b>tri</b> 3, <b>tetra</b> 4, <b>penta</b> 5, <b>hexa</b> 6, <b>hepta</b> 7, <b>octa</b> 8, <b>nona</b> 9, <b>deca</b> 10.',
          'When a prefix ending in a or o meets <i>oxide</i>, drop the vowel: mon<b>oxide</b>, tetr<b>oxide</b>, pent<b>oxide</b> (not "monooxide" or "pentaoxide").',
          'The subscripts <b>are</b> the prefixes: dinitrogen tetroxide = ' + fm('N2O4') + '; sulfur hexafluoride = ' + fm('SF6') + '; carbon monoxide = CO.',
          'A few compounds keep common names: ' + fm('H2O') + ' <b>water</b>, ' + fm('NH3') + ' <b>ammonia</b>, ' + fm('CH4') + ' <b>methane</b>, ' + fm('H2O2') + ' hydrogen peroxide.',
          'Do <b>not</b> use prefixes for ionic compounds, and do not use Roman numerals for molecular ones.'] },
        { t: 'table', caption: 'Examples', head: ['Formula', 'Name', 'Why'], rows: [
          [fm('CO'), 'carbon monoxide', 'no mono- on the first element; mono- on oxide'], [fm('CO2'), 'carbon dioxide', ''], [fm('N2O'), 'dinitrogen monoxide', 'the first element has 2 atoms: di-'],
          [fm('PCl5'), 'phosphorus pentachloride', 'penta + chloride (keeps the a)'], [fm('P4O10'), 'tetraphosphorus decoxide', 'deca + oxide → decoxide'], [fm('XeF4'), 'xenon tetrafluoride', 'noble gases can bond to F']] },
        { t: 'warn', items: [
          'Two nonmetals do not always mean a prefix name: water, ammonia and methane have common names.',
          'Do not drop the prefix on the second element: ' + fm('CO') + ' is carbon <b>mon</b>oxide, not carbon oxide.',
          'The prefix on the first element is only used if there is more than one atom: ' + fm('SO3') + ' is <b>sulfur trioxide</b>, not "monosulfur".',
          'Watch the formula order: the less electronegative element is written (and named) first. ' + fm('NO2') + ' is nitrogen dioxide.'] }
      ] },
      { title: 'Acids', blocks: [
        { t: 'p', html: 'An <b>acid</b> is a compound that releases H<sup>+</sup> ions in water. Its formula is written with <b>H first</b>, followed by an anion. The name of the acid comes from the name of that anion.' },
        { t: 'key', items: [
          '<b>Binary acid</b> (H + a nonmetal, anion ends in <b>-ide</b>): <b>hydro</b> + root + <b>ic acid</b>. HCl: hydrochloric acid; HF: hydrofluoric acid; HBr: hydrobromic; HI: hydroiodic; ' + fm('H2S') + ': hydrosulfuric. (HCN, from cyanide, is hydrocyanic acid.)',
          '<b>Oxyacid</b> (H + an oxyanion): <b>-ate → -ic acid</b> and <b>-ite → -ous acid</b>; no "hydro" prefix. ' + fm('HNO3') + ' (nitrate): nitric acid; ' + fm('HNO2') + ' (nitrite): nitrous acid.',
          'The prefixes per- and hypo- carry over: perchlorate → <b>per</b>chloric acid ' + fm('HClO4') + '; hypochlorite → <b>hypo</b>chlorous acid HClO.',
          'Some roots change: sulfate → <b>sulfur</b>ic ' + fm('H2SO4') + '; sulfite → sulfurous ' + fm('H2SO3') + '; phosphate → <b>phosphor</b>ic ' + fm('H3PO4') + '. Acetate → acetic acid ' + fm('HC2H3O2') + '.',
          '<b>Formula from the name</b>: find the anion, then add enough H to cancel its charge: sulfuric = sulfate ' + fm('SO4^2-') + ' + 2 H = ' + fm('H2SO4') + '.',
          'Memory trick: "I <b>ate</b> something <b>ic</b>ky, and it was <b>ite</b>-ing me, <b>ous</b>!" (ate → ic, ite → ous).'] },
        { t: 'table', caption: 'The chlorine family of acids', head: ['Acid', 'Anion', 'Name'], rows: [[fm('HClO4'), 'perchlorate', 'perchloric acid'], [fm('HClO3'), 'chlorate', 'chloric acid'], [fm('HClO2'), 'chlorite', 'chlorous acid'], ['HClO', 'hypochlorite', 'hypochlorous acid'], ['HCl', 'chloride', 'hydrochloric acid']] },
        { t: 'table', caption: 'Acids to know', head: ['Formula', 'Name', 'Formula', 'Name'], rows: (() => { const rows = []; for (let i = 0; i < ACIDS.length; i += 2) rows.push([fm(ACIDS[i][0]), ACIDS[i][1] + ' acid', ACIDS[i + 1] ? fm(ACIDS[i + 1][0]) : '', ACIDS[i + 1] ? ACIDS[i + 1][1] + ' acid' : '']); return rows; })() },
        { t: 'warn', items: [
          '"Hydro-" belongs <b>only</b> to acids from -ide anions. ' + fm('HNO3') + ' is nitric acid, not "hydronitric acid".',
          'A name such as hydrogen chloride (gas) names the pure covalent compound; hydrochloric acid is HCl dissolved in water.',
          'Check the oxygen count: chlorate has 3 O, chlorite 2 O; perchloric ' + fm('HClO4') + ' has 4 O.'] }
      ] },
      { title: 'Decide', blocks: [
        { t: 'p', html: 'On the exam the first job is choosing the right rule. Use this chart.' },
        { t: 'diagram', svg: flowSvg, caption: 'Look at the first symbol, then look for a metal or NH4⁺. Exceptions with common names (water, ammonia, methane) do not follow the rules.' },
        { t: 'widget', title: 'Sorter: ionic, molecular or acid?', desc: 'A compound appears. Pick its type; the page then shows the name and the rule it follows.',
          build(root, MGx) {
            const out = h('div'); let idx = 0, tried = null;
            const show = (i) => {
              idx = i; tried = null; const it = POOL[idx];
              out.innerHTML = '<p style="font-size:1.5em;text-align:center"><b>' + fm(it.f) + '</b></p><div class="msg"></div>';
              const btns = h('div', { class: 'btns' }, ...['ionic', 'molecular', 'acid'].map((t) => MGx.ctl.button(cap(t), () => {
                const ok = t === it.type, m = out.querySelector('.msg');
                m.innerHTML = '<p><b>' + (ok ? 'Correct. ' : 'Not quite. ') + '</b>' + fm(it.f) + ' is ' + TYPE_NAME[it.type] + '. <b>Name: ' + it.name + '.</b> ' + it.why + '</p>';
              }, 'small')), MGx.ctl.button('Next compound', () => show(MG.rand.int(0, POOL.length - 1)), 'small ghost'));
              out.insertBefore(btns, out.querySelector('.msg'));
            };
            root.appendChild(out); root.__show = show; show(0);
          },
          states: [0, 6, 14, 22, 26, 30].map((i) => ({ name: 'item ' + i, set(root) { root.__show(i); const b = root.querySelector('.btns button'); b.click(); } })) }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Name two molecular compounds', problem: 'Name (a) ' + fm('P4O10') + ' and (b) ' + fm('N2F4') + '.',
          steps: [{ h: 'Both are two nonmetals', html: 'Phosphorus and oxygen; nitrogen and fluorine: use prefixes.' },
            { h: '(a) P₄O₁₀', html: 'First element: ' + n('4') + ' P → tetraphosphorus. Second: ' + n('10') + ' O → deca + oxide, drop the a: decoxide.' },
            { h: '(b) N₂F₄', html: 'First: 2 N → dinitrogen. Second: 4 F → tetra + fluoride (fluoride starts with a consonant, so the prefix keeps its a): tetrafluoride.' }],
          answer: '(a) tetraphosphorus decoxide; (b) dinitrogen tetrafluoride' },
        { t: 'example', title: 'Write molecular formulas', problem: 'Write the formulas of (a) dichlorine heptoxide and (b) tetraphosphorus trisulfide.',
          steps: [{ h: 'Read the prefixes as subscripts', html: 'di = ' + g('2') + ', hepta = ' + g('7') + '; tetra = ' + g('4') + ', tri = ' + g('3') + '.' },
            { h: 'Symbols', html: 'chlorine Cl, oxygen O (oxide); phosphorus P, sulfur S (sulfide). Keep the order of the name.' },
            { h: 'Write', html: 'Do not crisscross charges or reduce: the prefixes already give the exact subscripts. (a) ' + f(fm('Cl2O7')) + ', (b) ' + f(fm('P4S3')) + '.', why: 'Molecular formulas are the real atom counts: reducing ' + fm('P4S3') + ' would change the compound.' }],
          answer: fm('Cl2O7') + ' and ' + fm('P4S3') },
        { t: 'example', title: 'Name three acids', problem: 'Name (a) ' + fm('H2CrO4') + ', (b) HI and (c) ' + fm('HNO2') + '.',
          steps: [{ h: 'Find the anion', html: '(a) chromate ' + fm('CrO4^2-') + ' (ends in -ate); (b) iodide ' + fm('I^-') + ' (-ide); (c) nitrite ' + fm('NO2^-') + ' (-ite).' },
            { h: 'Apply the rule', html: '(a) -ate → -ic: <b>chromic acid</b>. (b) -ide → hydro...ic: <b>hydroiodic acid</b>. (c) -ite → -ous: <b>nitrous acid</b>.' }],
          answer: '(a) chromic acid, (b) hydroiodic acid, (c) nitrous acid' },
        { t: 'example', title: 'Write acid formulas', problem: 'Write the formulas of (a) perbromic acid, (b) hydrosulfuric acid and (c) phosphorous acid.',
          steps: [{ h: '(a) perbromic', html: 'Same pattern as perchloric acid ' + fm('HClO4') + ' (bromine is in the same group): per-ic = per-ate ' + fm('BrO4^-') + ' + 1 H = ' + f(fm('HBrO4')) + '.' },
            { h: '(b) hydrosulfuric', html: 'hydro-ic: binary acid of sulfide ' + fm('S^2-') + ', which needs 2 H: ' + f(fm('H2S')) + '.' },
            { h: '(c) phosphorous', html: '-ous: from phosphite ' + fm('PO3^3-') + ', which needs 3 H: ' + f(fm('H3PO3')) + '.', why: 'Add H until the total charge is zero.' }],
          answer: fm('HBrO4') + ', ' + fm('H2S') + ', ' + fm('H3PO3') },
        { t: 'example', title: 'Mixed bag: ionic, molecular or acid?', problem: 'Name each: ' + fm('Ca(ClO)2') + ', ' + fm('NBr3') + ', ' + fm('NH4I') + ', ' + fm('Fe(OH)3') + ', ' + fm('SiO2') + '.',
          steps: [{ h: 'Sort', html: 'Ionic (metal or ammonium present): ' + fm('Ca(ClO)2') + ', ' + fm('NH4I') + ', ' + fm('Fe(OH)3') + '. Molecular (two nonmetals): ' + fm('NBr3') + ', ' + fm('SiO2') + '. No acids (none starts with H as the first element).' },
            { h: 'Name the ionic ones', html: fm('Ca(ClO)2') + ': Ca<sup>2+</sup> with 2 ' + fm('ClO^-') + ' → <b>calcium hypochlorite</b>. ' + fm('NH4I') + ': <b>ammonium iodide</b> (no metal, but ionic). ' + fm('Fe(OH)3') + ': 3 × 1− means Fe is 3+ → <b>iron(III) hydroxide</b>.' },
            { h: 'Name the molecular ones', html: fm('NBr3') + ': <b>nitrogen tribromide</b>. ' + fm('SiO2') + ': <b>silicon dioxide</b> (Si is a metalloid, so treat it like a nonmetal).' }],
          answer: 'calcium hypochlorite, nitrogen tribromide, ammonium iodide, iron(III) hydroxide, silicon dioxide' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'What is the name of ' + fm('N2O3') + '?', choices: ['nitrogen trioxide', 'dinitrogen trioxide', 'dinitrogen oxide', 'nitrogen(III) oxide'], answer: 1, why: 'Two N atoms (di-) and three O atoms (tri-, and oxide).' },
        { t: 'check', q: 'What is the formula of sulfurous acid?', choices: [fm('H2SO4'), fm('H2SO3'), fm('HSO3'), fm('H2S')], answer: 1, why: 'Sulfurous acid comes from sulfite ' + fm('SO3^2-') + ' (-ite → -ous), and the 2− charge needs 2 H.' },
        { t: 'check', q: 'Which name is correct for ' + fm('HNO3') + ' dissolved in water?', choices: ['hydronitric acid', 'nitrous acid', 'nitric acid', 'nitrate acid'], answer: 2, why: 'Nitrate (-ate) gives nitric acid (-ic). No "hydro-" for an oxyacid.' },
        { t: 'check', q: 'Which compound is named with Greek prefixes?', choices: [fm('MgCl2'), fm('SF4'), fm('FeCl3'), fm('NH4Cl')], answer: 1, why: 'Only the two-nonmetal compound (sulfur tetrafluoride) is molecular. The rest contain a metal or ammonium.' },
        { t: 'check', q: 'The acid made from the chlorite ion, ' + fm('ClO2^-') + ', is', choices: ['chloric acid ' + fm('HClO3'), 'chlorous acid ' + fm('HClO2'), 'hypochlorous acid HClO', 'hydrochloric acid HCl'], answer: 1, why: '-ite → -ous: chlorous acid ' + fm('HClO2') + '.' },
        { t: 'drill', title: 'Name the molecular compound', make(R) {
          const m = R.pick(MOLC);
          return { q: 'Name <b>' + fm(molFormula.apply(null, m)) + '</b>.', ans: molName.apply(null, m), hint: 'Prefix + first element (no mono-), then prefix + second element + -ide.', show: 'Atoms: ' + m[1] + ' ' + m[0] + ' and ' + m[3] + ' ' + m[2] + '. Name: <b>' + molName.apply(null, m) + '</b>.' };
        } },
        { t: 'drill', title: 'Write the molecular formula', make(R) {
          const m = R.pick(MOLC);
          return { q: 'Write the formula of <b>' + molName.apply(null, m) + '</b>.', ans: molFormula.apply(null, m), hint: 'Prefixes give the subscripts. Type it like N2O4.', show: 'The prefixes give the counts: <b>' + fm(molFormula.apply(null, m)) + '</b>.' };
        } },
        { t: 'drill', title: 'Name the acid', make(R) {
          const a = R.pick(ACIDS);
          return { q: 'Name the acid <b>' + fm(a[0]) + '</b> (dissolved in water).', ans: [a[1] + ' acid', a[1]], hint: 'Find the anion: -ide → hydro...ic, -ate → ic, -ite → ous.', show: 'The anion is ' + anionOf(a[0]) + ': <b>' + a[1] + ' acid</b>.' };
        } },
        { t: 'drill', title: 'Write the acid formula', make(R) {
          const a = R.pick(ACIDS);
          return { q: 'Write the formula of <b>' + a[1] + ' acid</b>. (Type it like H2SO4.)', ans: a[0] === 'HC2H3O2' ? ['HC2H3O2', 'CH3COOH'] : a[0], hint: 'Find the anion the name comes from, then add H<sup>+</sup> to balance its charge.', show: 'The anion is ' + anionOf(a[0]) + '; with enough H to cancel its charge: <b>' + fm(a[0]) + '</b>.' };
        } },
        { t: 'drill', title: 'Which naming rule?', make(R) {
          const it = R.pick(POOL), types = ['ionic', 'molecular', 'acid'];
          return { q: 'Which naming rule applies to <b>' + fm(it.f) + '</b>?', choices: ['Ionic (cation, then anion)', 'Molecular (Greek prefixes)', 'Acid (hydro-/-ic/-ous)'], ans: types.indexOf(it.type), show: it.why + ' Name: <b>' + it.name + '</b>.' };
        } }
      ] }
    ]
  };

  MG.registerUnit({
    id: 'u4', num: 4, short: 'Bonding', color: '#c46a14', title: 'Chemical Bonding, Molecular Shape and Nomenclature',
    tagline: 'How atoms join (transfer or share), how to draw and shape the result, and how to name it.',
    skills: [
      'Decide whether a bond is ionic, polar covalent, nonpolar covalent or metallic, using the elements and the electronegativity difference',
      'Explain melting point, hardness and conductivity of ionic and molecular substances in terms of particles and attractions',
      'Draw electron-transfer Lewis diagrams for ionic compounds with correct brackets, charges and formula units',
      'Draw Lewis structures of molecules with the octet rule, including double and triple bonds',
      'Compare bond order, bond length and bond energy (why N<sub>2</sub> is harder to break than O<sub>2</sub>)',
      'Predict the shape, bond angle and polarity of a molecule with VSEPR',
      'Name and write formulas of ionic compounds (Roman numerals and polyatomic ions)',
      'Name and write formulas of molecular compounds and common acids'
    ],
    topics: [T1, T2, T3, T4, T5, T6, T7]
  });
})();
