/* unit6.js: Unit 6, The mole and molar quantities.
 * Topics: what a mole is, molar mass, mole conversions ("mole town"), percent composition, empirical formulas, molecular formulas (and hydrates), combined problems.
 * Every number in a worked example is computed by the code below (MG.chem is the shared chemistry engine); nothing is typed in by hand. */
(function () {
  'use strict';
  const D = window.MolesData, EL = D.ELEMENTS, CH = MG.chem, POOL = D.POOL;
  const { fm, g, f, k, n, cx, frac, eq, sci, h, ctl } = MG;
  const NA = 6.022e23, VM = 22.4;
  const mm = (s) => CH.molarMass(s);
  const m2 = (x) => x.toFixed(2);
  const F = (x, sf) => MG.fmt(x, sf);
  const T = (x, sf) => MG.fmtText(x, sf);
  const sig = (s) => CH.sigFigs(String(s));
  const nameOf = (s) => CH.nameOf(s);
  const NAs = sci(6.022, 23);
  const gmol = ' g/mol';
  const svF = (s) => String(s).replace(/([A-Za-z)])(\d+)/g, '$1_{$2}');           // formula text -> SV markup
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const parse = (s) => CH.parseFormula(s);
  const step = (hh, html, why) => ({ h: hh, html, why });

  /* ---------------- shared helpers ---------------- */
  /* lines like  Ba: 1 × 137.33 = 137.33  and the total */
  function massLines(Fm) {
    const P = parse(Fm), b = CH.massBreakdown(P.counts, P.order);
    return b.rows.map((r) => fm(r.el) + ': ' + n(r.n) + ' × ' + k(m2(r.atomic)) + ' = ' + m2(r.sub)).join('<br>') +
      '<br><b>Total: ' + b.rows.map((r) => m2(r.sub)).join(' + ') + ' = ' + f(m2(b.total) + gmol) + '</b>';
  }
  const atomWords = (Fm) => { const P = parse(Fm); return P.order.map((e) => n(P.counts[e]) + ' ' + e).join(', '); };

  /* A dimensional-analysis plan.  from/to are 'g', 'mol', 'L', 'part' (particles of the substance) or 'atoms' (atoms of element el inside the substance). */
  function plan(Fm, from, to, el) {
    const P = parse(Fm), M = CH.molarMass(P), word = CH.particleWord(P), sub = el ? P.counts[el] : 1, uF = fm(Fm), Ms = m2(M), sM = CH.sigFigs(Ms);
    const U = { g: 'g ' + uF, mol: 'mol ' + uF, L: 'L ' + uF, part: word + ' ' + uF, atoms: 'atoms ' + (el || '') }, U1 = CH.particleSingular(word) + ' ' + uF;
    const mk = (nn, d, tv, tu, bv, bu, sf, says, kind) => ({ n: nn, d, tv, tu, bv, bu, sf, says, kind: kind || 'k' });
    const into = {
      g: [mk(1, M, '1', U.mol, Ms, U.g, sM, '1 mol of ' + uF + ' = ' + Ms + ' g (the molar mass)')],
      L: [mk(1, VM, '1', U.mol, '22.4', U.L, 3, '1 mol of any gas at STP = 22.4 L')],
      part: [mk(1, NA, '1', U.mol, NAs, U.part, 4, '1 mol = ' + NAs + ' particles')],
      atoms: [mk(1, sub, '1', U1, String(sub), U.atoms, 99, 'each ' + CH.particleSingular(word) + ' of ' + uF + ' holds ' + sub + ' atom(s) of ' + el, 'n'),
        mk(1, NA, '1', U.mol, NAs, U.part, 4, '1 mol = ' + NAs + ' particles')],
      mol: []
    };
    const outof = {
      g: [mk(M, 1, Ms, U.g, '1', U.mol, sM, '1 mol of ' + uF + ' = ' + Ms + ' g (the molar mass)')],
      L: [mk(VM, 1, '22.4', U.L, '1', U.mol, 3, '1 mol of any gas at STP = 22.4 L')],
      part: [mk(NA, 1, NAs, U.part, '1', U.mol, 4, '1 mol = ' + NAs + ' particles')],
      atoms: [mk(NA, 1, NAs, U.part, '1', U.mol, 4, '1 mol = ' + NAs + ' particles'),
        mk(sub, 1, String(sub), U.atoms, '1', U1, 99, 'each ' + CH.particleSingular(word) + ' of ' + uF + ' holds ' + sub + ' atom(s) of ' + el, 'n')],
      mol: []
    };
    const facts = from === to ? [] : into[from].concat(outof[to]);
    return { facts, U, M, Ms, word, sub, P };
  }
  /* value = start x product of factors; sf = sig figs of the data and of the constants used */
  const evalPlan = (pl, start, sfStart) => ({ value: pl.facts.reduce((v, ft) => v * ft.n / ft.d, start), sf: Math.min.apply(null, [sfStart].concat(pl.facts.map((ft) => ft.sf))) });
  /* the chain of fractions, units struck as they cancel */
  function chainHtml(startV, startU, facts, o) {
    o = o || {}; const cancel = o.cancel !== false;
    let s = '<div style="max-width:100%;overflow-x:auto;padding:.3rem 0;text-align:center">' + g(startV) + ' ' + (facts.length && cancel ? cx(startU) : startU);
    facts.forEach((ft, i) => {
      const last = i === facts.length - 1, tv = ft.kind === 'n' ? n(ft.tv) : k(ft.tv);
      const nw = (x) => '<span style="white-space:nowrap">' + x + '</span>';
      s += ' × ' + frac(nw(tv + ' ' + (cancel && !last ? cx(ft.tu) : ft.tu)), nw((ft.kind === 'n' ? n(ft.bv) : k(ft.bv)) + ' ' + (cancel ? cx(ft.bu) : ft.bu)));
    });
    if (o.result) s += ' = ' + f(o.result);
    return s + '</div>';
  }
  /* a full solution block for a plan */
  function solveHtml(Fm, from, to, startTxt, startVal, sfStart, el) {
    const pl = plan(Fm, from, to, el), ev = evalPlan(pl, startVal, sfStart);
    const startU = pl.U[from];
    return chainHtml(startTxt, startU, pl.facts, { result: F(ev.value, ev.sf) + ' ' + pl.U[to] }) +
      '<p>' + pl.facts.map((ft) => ft.says).join('; ') + '. Sig figs: the answer has ' + ev.sf + ' (the fewest among the data and the constants used).</p>';
  }

  /* ---------------- diagrams ---------------- */
  const pal = () => [SV.C.g, SV.C.f, SV.C.k, SV.C.n, SV.C.accent, SV.C.muted];

  function ladderDiagram() {
    const b = SV.make(700, 190, { title: 'Counting units', desc: 'A pair is 2, a dozen is 12, a gross is 144 and a mole is 6.022 times ten to the 23.' });
    b.text(350, 28, 'Bigger things need bigger counting units, tiny things need a huge one', { size: 14, weight: 600 });
    const xs = [20, 190, 360, 530], labs = ['1 pair\n= 2', '1 dozen\n= 12', '1 gross\n= 144', '1 mole\n= 6.022 × 10^{23}'];
    xs.forEach((x, i) => {
      b.box(x, 50, 150, 70, labs[i], { fill: i === 3 ? SV.C.panel : SV.C.panel2, stroke: i === 3 ? SV.C.f : SV.C.ink, sw: i === 3 ? 2.5 : 1.5, size: 15 });
      if (i < 3) b.line(x + 150, 85, xs[i + 1], 85, { arrow: 'end', stroke: SV.C.muted });
    });
    b.text(350, 160, 'Atoms are far too small to count one by one, so chemists count them in moles.', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  function bridgeDiagram() {
    const b = SV.make(720, 230, { title: 'The mole is a bridge', desc: 'The mole connects the atomic scale in amu to the lab scale in grams.' });
    const bx = [10, 270, 530];
    const heads = ['ATOMS', 'THE MOLE', 'GRAMS'], l1 = ['1 atom of carbon', '6.022 × 10^{23} atoms', '1 mol of carbon'], l2 = ['12.01 amu', '= 1 mol', '12.01 g'];
    bx.forEach((x, i) => {
      b.rect(x, 20, 180, 96, { fill: i === 1 ? SV.C.panel : SV.C.panel2, stroke: i === 1 ? SV.C.f : SV.C.ink, sw: i === 1 ? 2.5 : 1.5, rx: 8 });
      b.text(x + 90, 44, heads[i], { size: 13, weight: 700, fill: SV.C.muted });
      b.text(x + 90, 70, l1[i], { size: 14, weight: 600 });
      b.text(x + 90, 98, l2[i], { size: 16, weight: 700, fill: SV.C.f });
      if (i < 2) b.line(x + 180, 68, bx[i + 1], 68, { arrow: 'both', stroke: SV.C.muted });
    });
    b.text(100, 146, 'too small to weigh', { size: 13, fill: SV.C.muted }); b.text(100, 164, 'one atom at a time', { size: 13, fill: SV.C.muted });
    b.text(360, 146, 'a counting unit:', { size: 13, fill: SV.C.muted }); b.text(360, 164, 'a fixed number of particles', { size: 13, fill: SV.C.muted });
    b.text(620, 146, 'a pile you can hold', { size: 13, fill: SV.C.muted }); b.text(620, 164, 'and weigh on a balance', { size: 13, fill: SV.C.muted });
    b.text(360, 206, 'The number on the periodic table is the SAME digits as amu per atom and grams per mole.', { size: 13, weight: 600 });
    return b.html();
  }

  function particlesDiagram() {
    const b = SV.make(720, 250, { title: 'Kinds of particles', desc: 'Atoms, molecules, formula units and ions.' });
    const cols = [90, 270, 450, 630], titles = ['Atom', 'Molecule', 'Formula unit', 'Ions'];
    titles.forEach((t, i) => b.text(cols[i], 26, t, { size: 15, weight: 700 }));
    const A = D.ATOM_COLOR;
    b.group((bb) => {
      bb.circle(cols[0], 90, 26, { fill: A.Al, stroke: SV.C.ink }); bb.text(cols[0], 95, 'Al', { size: 14, weight: 700, fill: '#10141c' });
      bb.circle(cols[1], 82, 22, { fill: A.O, stroke: SV.C.ink }); bb.text(cols[1], 87, 'O', { size: 14, weight: 700, fill: '#10141c' });
      bb.circle(cols[1] - 28, 108, 13, { fill: A.H, stroke: SV.C.ink }); bb.text(cols[1] - 28, 113, 'H', { size: 12, weight: 700, fill: '#10141c' });
      bb.circle(cols[1] + 28, 108, 13, { fill: A.H, stroke: SV.C.ink }); bb.text(cols[1] + 28, 113, 'H', { size: 12, weight: 700, fill: '#10141c' });
      [[-18, -18, 'Na'], [18, -18, 'Cl'], [-18, 18, 'Cl'], [18, 18, 'Na']].forEach((c) => {
        const isNa = c[2] === 'Na';
        bb.circle(cols[2] + c[0], 92 + c[1], isNa ? 16 : 18, { fill: A[c[2]], stroke: SV.C.ink });
        bb.text(cols[2] + c[0], 92 + c[1] + 4, c[2], { size: 12, weight: 700, fill: '#10141c' });
      });
      bb.circle(cols[3] - 28, 90, 17, { fill: A.Na, stroke: SV.C.ink }); bb.text(cols[3] - 28, 95, 'Na^{+}', { size: 12, weight: 700, fill: '#10141c' });
      bb.circle(cols[3] + 30, 90, 22, { fill: A.Cl, stroke: SV.C.ink }); bb.text(cols[3] + 30, 95, 'Cl^{-}', { size: 12, weight: 700, fill: '#10141c' });
    }, { ok: 'shape' });
    const cap = [['one atom', 'metals and noble gases'], ['atoms joined by', 'covalent bonds'], ['smallest repeating', 'ratio of ions: NaCl'], ['charged atoms or', 'groups, such as SO_{4}^{2-}']];
    cap.forEach((c, i) => { b.text(cols[i], 160, c[0], { size: 13 }); b.text(cols[i], 178, c[1], { size: 13 }); });
    b.text(360, 222, 'Moles count whichever particle is the unit of the substance:', { size: 13, fill: SV.C.muted });
    b.text(360, 240, 'atoms for Al, molecules for H_{2}O, formula units for NaCl', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  /* where do the atoms come from?  one top box, one box per element, one sum box */
  function treeDiagram(Fm) {
    const P = parse(Fm), b0 = CH.massBreakdown(P.counts, P.order), K = P.order.length, W = 700, gap = 14, bw = (W - 40 - (K - 1) * gap) / K;
    const b = SV.make(W, 270, { title: 'Counting atoms and adding masses for ' + Fm, desc: 'Each element: atoms times atomic mass, then add.' });
    b.box(20, 12, W - 40, 44, svF(Fm) + '   (' + P.order.map((e) => P.counts[e] + ' ' + e).join(', ') + ')', { size: 17, fill: SV.C.panel });
    // how each element's count is built (subscript x parenthesis number)
    const terms = (el) => { const out = []; const walk = (kids, mult) => kids.forEach((nd) => { if (nd.type === 'el') { if (nd.el === el) out.push(mult === 1 ? String(nd.n) : nd.n + ' × ' + mult); } else walk(nd.kids, mult * nd.n); }); P.parts.forEach((pp) => walk(pp.tree, pp.coef)); return out; };
    P.order.forEach((el, i) => {
      const x = 20 + i * (bw + gap), r = b0.rows[i], t = terms(el), total = P.counts[el], expr = t.length === 1 && /^\d+$/.test(t[0]) ? String(total) : t.join(' + ') + ' = ' + total;
      b.line(x + bw / 2, 56, x + bw / 2, 84, { arrow: 'end', stroke: SV.C.muted });
      b.rect(x, 84, bw, 92, { fill: SV.C.panel2, stroke: SV.C.ink, sw: 1.5, rx: 6 });
      b.text(x + bw / 2, 106, el + '  (' + EL[el].name + ')', { size: 13, weight: 700 });
      b.text(x + bw / 2, 128, expr + (total === 1 ? ' atom' : ' atoms'), { size: 13 });
      b.text(x + bw / 2, 150, total + ' × ' + m2(r.atomic), { size: 13 });
      b.text(x + bw / 2, 168, '= ' + m2(r.sub) + ' g', { size: 13, weight: 700, fill: SV.C.f });
      b.line(x + bw / 2, 176, x + bw / 2, 204, { arrow: 'end', stroke: SV.C.muted });
    });
    b.box(20, 204, W - 40, 44, m2(b0.rows[0].sub) + b0.rows.slice(1).map((r) => ' + ' + m2(r.sub)).join('') + ' = ' + m2(b0.total) + ' g/mol', { size: 16, fill: SV.C.panel, stroke: SV.C.f, sw: 2.5 });
    return b.html();
  }

  function mapDiagram() {
    const b = SV.make(720, 262, { title: 'The mole map', desc: 'Grams, particles and liters of gas all connect through moles.' });
    b.text(360, 24, 'MOLE TOWN: every trip passes through the mole', { size: 15, weight: 700 });
    b.box(10, 58, 120, 70, 'Mass\n(grams)', { size: 15 });
    b.box(300, 58, 120, 70, 'MOLES', { size: 18, fill: SV.C.panel, stroke: SV.C.f, sw: 3 });
    b.box(580, 58, 135, 70, 'Particles\n(atoms, molecules,\nformula units)', { size: 13 });
    b.box(300, 192, 120, 60, 'Volume\n(L of gas, STP)', { size: 14 });
    b.line(130, 93, 300, 93, { arrow: 'both', stroke: SV.C.f, sw: 2 });
    b.line(420, 93, 580, 93, { arrow: 'both', stroke: SV.C.f, sw: 2 });
    b.line(360, 128, 360, 192, { arrow: 'both', stroke: SV.C.f, sw: 2 });
    b.text(215, 72, '1 mol = molar mass (g)', { size: 12, weight: 600 });
    b.text(215, 116, 'g → mol: ÷ molar mass', { size: 12 }); b.text(215, 132, 'mol → g: × molar mass', { size: 12 });
    b.text(500, 56, '1 mol = 6.022 × 10^{23}', { size: 12, weight: 600 }); b.text(500, 72, 'particles', { size: 12, weight: 600 });
    b.text(500, 116, 'mol → particles: multiply', { size: 12 }); b.text(500, 132, 'particles → mol: divide', { size: 12 });
    b.text(348, 156, '1 mol = 22.4 L', { size: 12, weight: 600, anchor: 'end' }); b.text(348, 172, '(gas at STP)', { size: 12, anchor: 'end' });
    b.text(372, 156, 'mol → L: × 22.4', { size: 12, anchor: 'start' }); b.text(372, 172, 'L → mol: ÷ 22.4', { size: 12, anchor: 'start' });
    return b.html();
  }

  /* percent composition as a stacked bar with a legend */
  function compBar(Fm) {
    const P = parse(Fm), c = CH.composition(P), cols = pal(), W = 700, x0 = 20, bw = 660, top = 38, bh = 40;
    const H = top + bh + 26 + c.rows.length * 26 + 8;
    const b = SV.make(W, H, { title: 'Percent composition of ' + Fm, desc: 'A stacked bar split by mass percent of each element.' });
    b.text(W / 2, 22, 'Mass of ' + svF(Fm) + ' (the full bar = 100%)', { size: 14, weight: 600 });
    let x = x0;
    c.rows.forEach((r, i) => {
      const w = r.pct / 100 * bw;
      b.rect(x, top, w - 3, bh, { fill: cols[i % cols.length], stroke: SV.C.ink, sw: 1 });
      x += w;
    });
    b.text(x0, top + bh + 16, '0%', { size: 12, anchor: 'start', fill: SV.C.muted }); b.text(x0 + bw, top + bh + 16, '100%', { size: 12, anchor: 'end', fill: SV.C.muted });
    c.rows.forEach((r, i) => {
      const y = top + bh + 32 + i * 26;
      b.rect(x0, y, 16, 16, { fill: cols[i % cols.length], stroke: SV.C.ink, sw: 1 });
      b.text(x0 + 26, y + 13, r.el + ' (' + EL[r.el].name + '): ' + r.n + ' × ' + m2(r.atomic) + ' = ' + m2(r.sub) + ' g  →  ' + r.pct.toFixed(2) + '%', { size: 13, anchor: 'start' });
    });
    return b.html();
  }

  function flowDiagram() {
    const b = SV.make(720, 230, { title: 'Empirical formula steps', desc: 'Percent or grams, to moles, divide by the smallest, make whole numbers, write the formula.' });
    const bw = 190, bh = 64, xs = [20, 265, 510], y1 = 14, y2 = 140;
    const L = ['1. Make them grams\n(% → g in 100 g)', '2. Divide each by its\nmolar mass → moles', '3. Divide all by the\nsmallest number of moles', '4. Not whole? Multiply\nall by 2, 3 or 4', '5. Whole numbers\nbecome the subscripts', 'Empirical formula'];
    [0, 1, 2].forEach((i) => b.box(xs[i], y1, bw, bh, L[i], { size: 13 }));
    [3, 4, 5].forEach((i) => b.box(xs[5 - i], y2, bw, bh, L[i], { size: 13, fill: i === 5 ? SV.C.panel : SV.C.panel2, stroke: i === 5 ? SV.C.f : SV.C.ink, sw: i === 5 ? 3 : 1.5 }));
    b.line(xs[0] + bw, y1 + 32, xs[1], y1 + 32, { arrow: 'end' }); b.line(xs[1] + bw, y1 + 32, xs[2], y1 + 32, { arrow: 'end' });
    b.line(xs[2] + bw / 2, y1 + bh, xs[2] + bw / 2, y2, { arrow: 'end' });
    b.line(xs[2], y2 + 32, xs[1] + bw, y2 + 32, { arrow: 'end' }); b.line(xs[1], y2 + 32, xs[0] + bw, y2 + 32, { arrow: 'end' });
    b.text(360, 222, 'Skip step 4 if step 3 already gave whole numbers.', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  function numlineDiagram() {
    const b = SV.make(720, 170, { title: 'Decimal to multiplier', desc: 'The decimal part of a ratio tells which whole number to multiply by.' });
    const x0 = 60, len = 600, y = 84;
    b.line(x0, y, x0 + len, y, { stroke: SV.C.ink, sw: 2 });
    const pts = [[0, '0.0', 'round'], [0.2, '.2', '×5'], [0.25, '.25', '×4'], [0.33, '.33', '×3'], [0.5, '.5', '×2'], [0.67, '.67', '×3'], [0.75, '.75', '×4'], [0.8, '.8', '×5'], [1, '1.0', 'round']];
    b.text(360, 24, 'Look at the decimal part of the ratio (the part after the point)', { size: 14, weight: 600 });
    pts.forEach((p) => {
      const x = x0 + p[0] * len;
      b.line(x, y, x, y - 10, { stroke: SV.C.ink, sw: 2 });
      b.text(x, y - 18, p[1], { size: 13, weight: 600 });
      b.text(x, y + 26, p[2], { size: 13, weight: 700, fill: p[2] === 'round' ? SV.C.muted : SV.C.f });
    });
    b.text(360, 140, 'Example: a ratio of 1 : 2.33 has decimal .33, so multiply everything by 3 → 3 : 7', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  function unitsDiagram(emp, nn, mol) {
    const W = 700, avail = 660, bw = Math.min(104, (avail - (nn - 1) * 8 - 28) / nn), tot = nn * bw + (nn - 1) * 8 + 28;
    const b = SV.make(W, 190, { title: 'Empirical units in a molecular formula', desc: nn + ' copies of the empirical formula ' + emp + ' make ' + mol });
    const x0 = (W - tot) / 2;
    b.text(W / 2, 26, svF(mol) + '  =  ' + nn + ' × ' + svF(emp), { size: 16, weight: 700 });
    b.rect(x0, 44, tot, 70, { fill: SV.C.panel, stroke: SV.C.f, sw: 2, rx: 8 });
    for (let i = 0; i < nn; i++) b.box(x0 + 14 + i * (bw + 8), 56, bw, 46, svF(emp), { size: 12, weight: 600 });
    const Me = mm(emp), Mm = mm(mol);
    b.text(W / 2, 142, nn + ' × ' + m2(Me) + ' g/mol (empirical mass) = ' + m2(nn * Me) + ' g/mol', { size: 13 });
    b.text(W / 2, 166, 'molar mass of ' + svF(mol) + ' = ' + m2(Mm) + ' g/mol', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  function hydrateDiagram() {
    const b = SV.make(720, 190, { title: 'Heating a hydrate', desc: 'A hydrate loses its water when heated and leaves the anhydrous salt.' });
    b.box(15, 40, 200, 70, 'hydrate\nCuSO_{4}·5H_{2}O', { size: 14, fill: SV.C.panel2 });
    b.line(215, 75, 295, 75, { arrow: 'end', stroke: SV.C.n, sw: 2.5 });
    b.text(255, 62, 'heat', { size: 13, weight: 700, fill: SV.C.n });
    b.box(295, 40, 200, 70, 'anhydrous salt\nCuSO_{4}', { size: 14, fill: SV.C.panel2 });
    b.text(515, 80, '+', { size: 20, weight: 700 });
    b.box(535, 40, 170, 70, 'water vapor\n5 H_{2}O (steam)', { size: 14, fill: SV.C.panel2 });
    b.text(115, 140, 'weigh before heating', { size: 13, fill: SV.C.muted });
    b.text(395, 140, 'weigh after heating', { size: 13, fill: SV.C.muted });
    b.text(620, 140, 'mass lost = before − after', { size: 13, fill: SV.C.muted });
    b.text(360, 176, 'The water leaves, so the crystal is lighter: the missing mass is the water.', { size: 13, weight: 600 });
    return b.html();
  }

  function strategyDiagram() {
    const b = SV.make(720, 170, { title: 'Combined problem strategy', desc: 'Given amount, moles of the compound, moles of the part you want, then the unit you want.' });
    const L = ['Given\n(g, L, mol or\nparticles)', 'Moles of the\nwhole compound', 'Moles of the\npart you want\n(× subscript)', 'Answer in the\nunit asked'];
    const bw = 142, gap = 40;
    L.forEach((t, i) => {
      const x = 14 + i * (bw + gap);
      b.box(x, 20, bw, 76, t, { size: 13, fill: i === 1 || i === 2 ? SV.C.panel : SV.C.panel2, stroke: i === 1 || i === 2 ? SV.C.f : SV.C.ink, sw: i === 1 || i === 2 ? 2.5 : 1.5 });
      if (i < 3) b.line(x + bw, 58, x + bw + gap, 58, { arrow: 'end' });
    });
    b.text(360, 128, 'The mole is always the middle step; the subscript is the mole ratio.', { size: 13, weight: 600 });
    b.text(360, 150, 'Estimate the size of the answer before you touch the calculator.', { size: 13, fill: SV.C.muted });
    return b.html();
  }

  /* ---------------- widget helpers ---------------- */
  const textIn = (label, key, value, o) => {
    o = o || {};
    const i = h('input', { type: 'text', value, class: 'numin', 'aria-label': label, 'data-k': key, autocomplete: 'off', style: 'width:' + (o.w || '8rem') });
    const el = h('label', { class: 'ctl' }, h('span', { class: 'lab', html: label }), i); el.input = i; return el;
  };
  const sel = (label, key, options, value, onChange) => { const el = ctl.select(label, options, value, onChange); el.input.setAttribute('data-k', key); return el; };
  const setv = (root, key, v) => { const el = root.querySelector('[data-k="' + key + '"]'); if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const msg = (t) => '<p class="bad">' + t + '</p>';
  const tbl = (head, rows) => '<div class="tablewrap"><table class="dt"><thead><tr>' + head.map((x) => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';

  /* ---- widget 1: how many atoms ---- */
  function atomsWidget(root) {
    const out = h('div');
    const run = () => {
      const fs = root.querySelector('[data-k="f1"]').value, ms = root.querySelector('[data-k="m1"]').value, P = parse(fs), mol = CH.parseNumber(ms);
      if (!P.ok) { out.innerHTML = msg(P.error); return; }
      if (!isFinite(mol) || mol <= 0) { out.innerHTML = msg('Type a positive number of moles, such as 2.0 or 0.35.'); return; }
      const sf = Math.min(CH.sigFigs(ms), 4), word = CH.particleWord(P), units = mol * NA;
      let tot = 0;
      const rows = P.order.map((e) => { tot += P.counts[e]; return [fm(e), n(P.counts[e]), F(mol * P.counts[e], sf) + ' mol', f(F(mol * P.counts[e] * NA, sf))]; });
      out.innerHTML = '<p>' + g(F(mol, sf)) + ' mol of ' + fm(CH.normalize(fs)) + ' × ' + NAs + ' ' + word + '/mol = ' + f(F(units, sf)) + ' ' + word + '. Each one holds ' + n(tot) + ' atoms in all.</p>' +
        tbl(['Element', 'Atoms in one ' + CH.particleSingular(word), 'Moles of those atoms', 'Number of atoms'], rows) +
        '<p class="note">Moles of atoms = moles of compound × subscript. Atoms = moles of atoms × ' + NAs + '. Total atoms in the sample: ' + f(F(units * tot, sf)) + '.</p>';
    };
    root.appendChild(ctl.row(textIn('Formula', 'f1', 'Al2(SO4)3', { w: '10rem' }), textIn('Moles of the compound', 'm1', '2.0', { w: '7rem' })));
    root.appendChild(out);
    root.addEventListener('input', run); run();
  }

  /* ---- widget 2: molar mass calculator ---- */
  function molarWidget(root) {
    const out = h('div');
    const run = () => {
      const fs = root.querySelector('[data-k="f2"]').value, P = parse(fs);
      if (!P.ok) { out.innerHTML = msg(P.error); return; }
      const b = CH.massBreakdown(P.counts, P.order), nm = nameOf(P.text);
      const rows = b.rows.map((r) => [fm(r.el) + ' (' + EL[r.el].name + ')', n(r.n), k(m2(r.atomic)), m2(r.sub)]);
      rows.push(['<b>Total</b>', '', '', '<b>' + f(m2(b.total) + gmol) + '</b>']);
      out.innerHTML = '<p>' + (nm ? '<b>' + nm + '</b>: ' : '') + fm(CH.normalize(fs)) + ' has ' + atomWords(CH.normalize(fs)) + ' atoms' + (P.water ? ' (the ' + P.water + ' H₂O are counted too)' : '') + '.</p>' +
        tbl(['Element', 'Atoms', 'Atomic mass (g/mol)', 'Atoms × mass (g/mol)'], rows);
    };
    root.appendChild(ctl.row(textIn('Formula (use parentheses and · for hydrates)', 'f2', 'Ca3(PO4)2', { w: '14rem' })));
    root.appendChild(out); root.addEventListener('input', run); run();
  }

  /* ---- widget 3: conversion-chain builder ---- */
  function chainWidget(root) {
    const out = h('div');
    const unitOpts = [{ v: 'g', t: 'grams (g)' }, { v: 'mol', t: 'moles (mol)' }, { v: 'part', t: 'particles' }, { v: 'L', t: 'liters of gas (L at STP)' }];
    const tgtSel = h('span');
    const fill = (keep) => {
      const P = parse(root.querySelector('[data-k="f3"]').value), opts = unitOpts.slice();
      if (P.ok && (P.order.length > 1 || P.counts[P.order[0]] > 1)) P.order.forEach((e) => opts.push({ v: 'a:' + e, t: 'atoms of ' + e }));
      const s = root.querySelector('[data-k="to3"]'); if (!s) return;
      const cur = keep || s.value; s.innerHTML = '';
      opts.forEach((o) => s.appendChild(h('option', { value: o.v, text: o.t })));
      s.value = opts.some((o) => o.v === cur) ? cur : 'mol';
    };
    const run = () => {
      const q = (key) => root.querySelector('[data-k="' + key + '"]').value;
      fill();
      const fs = q('f3'), P = parse(fs), vs = q('v3'), val = CH.parseNumber(vs), from = q('from3'); let to = q('to3'), el;
      if (!P.ok) { out.innerHTML = msg(P.error); return; }
      if (!isFinite(val) || val <= 0) { out.innerHTML = msg('Type a positive starting amount, such as 25.0 or 3.01e23.'); return; }
      if (to.indexOf('a:') === 0) { el = to.slice(2); to = 'atoms'; }
      const Fm = CH.normalize(fs);
      if (from === to) { out.innerHTML = msg('Pick a different target unit: you are already there.'); return; }
      const pl = plan(Fm, from, to, el), ev = evalPlan(pl, val, CH.sigFigs(vs));
      const startTxt = CH.fmtGiven(vs).html, lines = pl.facts.map((ft, i) => '<li>Step ' + (i + 1) + ': ' + ft.says + '.</li>').join('');
      out.innerHTML = '<p>' + g(startTxt) + ' ' + pl.U[from] + ' → ? ' + pl.U[to] + '  (' + pl.facts.length + (pl.facts.length === 1 ? ' step' : ' steps') + ' on the mole map' + (from === 'mol' || to === 'mol' ? '' : ', through the mole') + ')</p>' +
        chainHtml(startTxt, pl.U[from], pl.facts, { result: F(ev.value, ev.sf) + ' ' + pl.U[to] }) + '<ul>' + lines + '</ul>' +
        '<p class="note">Sig figs: the answer keeps ' + ev.sf + ' (data: ' + CH.sigFigs(vs) + ', constants used: ' + (pl.facts.length ? pl.facts.map((ft) => ft.sf === 99 ? 'exact count' : ft.sf).join(', ') : 'none') + '). Round only at the very end.' +
        (from === 'L' || to === 'L' ? ' This assumes the substance is a gas at STP.' : '') + '</p>';
    };
    root.appendChild(ctl.row(textIn('Formula', 'f3', 'CO2', { w: '8rem' }), textIn('Starting amount', 'v3', '25.0', { w: '7rem' }),
      sel('Starting unit', 'from3', unitOpts, 'g', run), sel('Convert to', 'to3', unitOpts, 'mol', run)));
    root.appendChild(out); root.addEventListener('input', run); fill('part'); run();
  }

  /* ---- widget 4: percent composition ---- */
  function percentWidget(root) {
    const out = h('div');
    const run = () => {
      const fs = root.querySelector('[data-k="f4"]').value, P = parse(fs);
      if (!P.ok) { out.innerHTML = msg(P.error); return; }
      const c = CH.composition(P), sum = c.rows.reduce((t, r) => t + r.pct, 0);
      out.innerHTML = '<p>Molar mass of ' + fm(CH.normalize(fs)) + ' = ' + f(m2(c.total) + gmol) + '. Percent = (mass of that element in 1 mol ÷ molar mass) × 100.</p>' +
        tbl(['Element', 'Mass in 1 mol', '÷ molar mass × 100'], c.rows.map((r) => [fm(r.el), m2(r.sub) + ' g', f(r.pct.toFixed(2) + '%')]).concat([['<b>Sum</b>', '<b>' + m2(c.total) + ' g</b>', '<b>' + sum.toFixed(2) + '%</b>']])) +
        '<div class="dg">' + compBar(CH.normalize(fs)) + '</div>';
    };
    root.appendChild(ctl.row(textIn('Formula', 'f4', 'Fe2O3', { w: '12rem' })));
    root.appendChild(out); root.addEventListener('input', run); run();
  }

  /* ---- widget 5: empirical formula, step by step ---- */
  const EMP_EL = ['C', 'H', 'O', 'N', 'S', 'P', 'Cl', 'Br', 'F', 'I', 'Na', 'K', 'Li', 'Mg', 'Ca', 'Al', 'Fe', 'Cu', 'Zn', 'Pb', 'Ag', 'Si', 'Mn', 'Cr', 'Ba'];
  function empiricalWidget(root) {
    const out = h('div');
    const run = () => {
      const q = (key) => root.querySelector('[data-k="' + key + '"]').value, mode = q('mode5'), items = [];
      for (let i = 1; i <= 4; i++) { const el = q('e' + i), v = CH.parseNumber(q('a' + i)); if (el && isFinite(v) && v > 0) items.push({ el, grams: v }); }
      if (new Set(items.map((x) => x.el)).size !== items.length) { out.innerHTML = msg('Each element should appear only once.'); return; }
      if (items.length < 2) { out.innerHTML = msg('Enter at least two elements with positive amounts.'); return; }
      const r = CH.empirical(items), unit = mode === 'pct' ? '%' : ' g', tot = items.reduce((t, x) => t + x.grams, 0);
      const rows = items.map((it, i) => [fm(it.el), it.grams + unit + (mode === 'pct' ? ' → ' + it.grams + ' g in 100 g' : ''), m2(EL[it.el].mass), r.moles[i].toFixed(4) + ' mol', r.ratios[i].toFixed(3)]);
      let trials = '';
      for (const mult of [1, 2, 3, 4, 5]) {
        const sc = r.ratios.map((x) => x * mult), ok = sc.every((v) => Math.abs(v - Math.round(v)) <= 0.1);
        trials += '<li>× ' + mult + ': ' + sc.map((v) => v.toFixed(2)).join(' : ') + (ok ? '  ✓ all whole' : '') + '</li>';
        if (ok) break;
      }
      const pctNote = mode === 'pct' && Math.abs(tot - 100) > 1.5 ? '<p class="bad">Your percents add to ' + tot.toFixed(1) + '%, not 100%. Check them (an element you left out?).</p>' : '';
      out.innerHTML = pctNote + tbl(['Element', mode === 'pct' ? 'Percent' : 'Mass', 'Molar mass (g/mol)', 'Moles = g ÷ M', '÷ smallest'], rows) + '<p>Try multipliers until every number is (nearly) whole:</p><ul>' + trials + '</ul>' +
        (r.ok ? '<p>Whole-number ratio: <b>' + r.final.join(' : ') + '</b> → empirical formula ' + f(fm(CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] }))))) + '</p>' + '<p class="note">Empirical formula mass = ' + m2(items.reduce((t, it, i) => t + r.final[i] * EL[it.el].mass, 0)) + ' g/mol.</p>'
          : msg('No clean whole-number ratio up to ×8 (within ±0.1). Check the data, or the numbers were rounded too early.'));
    };
    const elOpts = [{ v: '', t: '(none)' }].concat(EMP_EL.map((s) => ({ v: s, t: s })));
    const row = [sel('Amounts are', 'mode5', [{ v: 'pct', t: 'percents' }, { v: 'g', t: 'grams' }], 'pct', run)];
    const dflt = [['Fe', '69.9'], ['O', '30.1'], ['', ''], ['', '']];
    dflt.forEach((d, i) => { row.push(sel('Element ' + (i + 1), 'e' + (i + 1), elOpts, d[0], run)); row.push(textIn('Amount ' + (i + 1), 'a' + (i + 1), d[1], { w: '5.5rem' })); });
    root.appendChild(ctl.row.apply(null, row)); root.appendChild(out); root.addEventListener('input', run); run();
  }

  /* ---- widget 6: molecular formula, n x empirical ---- */
  const MOLEC = ['C6H12O6', 'H2O2', 'C6H6', 'C2H4', 'C3H6', 'C4H10', 'C8H18', 'P4O10', 'N2O4', 'C6H12', 'C2H6', 'S8'];
  const empOf = (Fm) => { const P = parse(Fm), d = P.order.map((e) => P.counts[e]).reduce(gcd); return { d, formula: CH.formulaString(P.order.map((e) => ({ el: e, n: P.counts[e] / d }))) }; };
  function molecWidget(root) {
    const out = h('div');
    const run = () => {
      const Fm = root.querySelector('[data-k="f6"]').value, nn = +root.querySelector('[data-k="n6"]').value, e = empOf(Fm), Me = mm(e.formula), Mm = mm(Fm);
      const cand = CH.formulaString(parse(e.formula).order.map((s) => ({ el: s, n: parse(e.formula).counts[s] * nn }))), Mc = Me * nn, ok = Math.abs(Mc - Mm) < 0.5;
      out.innerHTML = '<p>A lab measures the molar mass of the unknown: ' + g(m2(Mm) + gmol) + '. Its empirical formula is ' + n(fm(e.formula)) + ' (empirical mass ' + k(m2(Me) + gmol) + ').</p>' +
        '<p>n = ' + m2(Mm) + ' ÷ ' + m2(Me) + ' = ' + n((Mm / Me).toFixed(2)) + ' → n should be <b>' + e.d + '</b>.</p>' +
        '<div class="dg">' + unitsDiagram(e.formula, nn, cand) + '</div>' +
        '<p class="' + (ok ? '' : 'bad') + '">Your guess n = ' + nn + ' gives ' + fm(cand) + ' with molar mass ' + m2(Mc) + ' g/mol: ' + (ok ? '<b>it matches the measured molar mass.</b>' : 'it does not match ' + m2(Mm) + ' g/mol. Slide n until the two molar masses agree.') + '</p>';
    };
    root.appendChild(ctl.row(sel('Unknown compound (molar mass is measured)', 'f6', MOLEC.map((s) => ({ v: s, t: s + (nameOf(s) ? ' (' + nameOf(s) + ')' : '') })), 'C6H12O6', run),
      (() => { const s = ctl.slider('n (copies of the empirical formula)', 1, 10, 1, 3, run); s.input.setAttribute('data-k', 'n6'); return s; })()));
    root.appendChild(out); root.addEventListener('input', run); run();
  }

  /* ---------------- generated practice ---------------- */
  const valPart = (R, lo, hi) => R.num(1, 9.99, 3) * Math.pow(10, R.int(lo, hi));
  const startVal = (R, u) => (u === 'g' ? R.num(2, 95, 3) : u === 'mol' ? R.num(0.1, 6, 3) : u === 'L' ? R.num(2, 90, 3) : valPart(R, 22, 24));
  const unitLabel = { g: 'g', mol: 'mol', L: 'L', part: '', atoms: '' };
  const gasOk = POOL.gases.filter((s) => { const P = parse(s); return P.ok; });
  const manyAtoms = (Fm) => { const P = parse(Fm); return P.ok && (P.order.length > 1 || P.counts[P.order[0]] > 1); };
  function describe(Fm, u, el, start) {
    const P = parse(Fm), w = CH.particleWord(P);
    if (u === 'g') return start + ' g of ' + fm(Fm); if (u === 'mol') return start + ' mol of ' + fm(Fm); if (u === 'L') return start + ' L of ' + fm(Fm) + ' gas at STP';
    if (u === 'part') return start + ' ' + w + ' of ' + fm(Fm); return start + ' ' + el + ' atoms in a sample of ' + fm(Fm);
  }
  const targetName = (Fm, u, el) => ({ g: 'grams of ' + fm(Fm), mol: 'moles of ' + fm(Fm), L: 'liters of ' + fm(Fm) + ' at STP', part: CH.particleWord(parse(Fm)) + ' of ' + fm(Fm), atoms: 'the number of ' + el + ' atoms' }[u]);
  function convMake(R, routes, atomsMode) {
    for (let tries = 0; tries < 50; tries++) {
      const [from, to] = R.pick(routes), usesL = from === 'L' || to === 'L', usesA = from === 'atoms' || to === 'atoms';
      const Fm = R.pick(usesL ? gasOk : POOL.molarMass); if (!parse(Fm).ok) continue;
      let el; if (usesA) { if (!manyAtoms(Fm)) continue; el = R.pick(parse(Fm).order); }
      if (usesA && !atomsMode) continue;
      const val = startVal(R, from), sfS = 3, pl = plan(Fm, from, to, el), ev = evalPlan(pl, val, sfS), ans = MG.round(ev.value, ev.sf);
      if (!(ans > 1e-4 && ans < 1e27)) continue;
      const startHtml = (from === 'part' || from === 'atoms') ? F(val, 3) : F(val, 3);
      return { q: 'Convert ' + describe(Fm, from, el, startHtml) + ' to ' + targetName(Fm, to, el) + '.', ans, unit: unitLabel[to], tol: 0.012,
        hint: 'Route: ' + from.replace('part', 'particles') + ' → ' + (from === 'mol' || to === 'mol' ? '' : 'mol → ') + to.replace('part', 'particles') + '. For big numbers type scientific notation like 1.5e23.',
        show: solveHtml(Fm, from, to, startHtml, val, sfS, el) };
    }
    return { q: 'Convert 2.00 mol of CO₂ to grams.', ans: 88.02, unit: 'g', show: '2.00 × 44.01 = 88.0 g' };
  }
  const R1 = [['g', 'mol'], ['mol', 'g']], R2 = [['mol', 'part'], ['part', 'mol']], R3 = [['mol', 'L'], ['L', 'mol']], R4 = [['g', 'part'], ['part', 'g'], ['g', 'L'], ['L', 'g'], ['L', 'part'], ['part', 'L']], R5 = [['g', 'atoms'], ['atoms', 'g'], ['L', 'atoms'], ['mol', 'atoms'], ['atoms', 'mol'], ['part', 'atoms']];

  /* ================= TOPICS ================= */

  /* ---- topic 1: what is a mole ---- */
  const exAtoms = (() => {
    const Fm = 'Al2(SO4)3', P = parse(Fm), mol = 2.0, rows = P.order.map((e) => ({ e, c: P.counts[e], mAt: mol * P.counts[e], at: mol * P.counts[e] * NA }));
    return { t: 'example', title: 'Atoms in a given number of moles', problem: 'How many atoms of each element are in ' + g('2.0') + ' mol of aluminum sulfate, ' + fm(Fm) + '?',
      steps: [
        step('Count atoms in ONE formula unit', 'The subscript outside the parentheses multiplies everything inside: ' + P.order.map((e) => n(P.counts[e]) + ' ' + e).join(', ') + '. For S: 1 × 3 = ' + P.counts.S + '. For O: 4 × 3 = ' + P.counts.O + '.', 'The 3 outside (SO₄)₃ means three whole sulfate ions.'),
        step('Moles of each kind of atom', 'One mole of ' + fm(Fm) + ' holds those numbers of moles of atoms:<br>' + rows.map((r) => fm(r.e) + ': ' + g('2.0') + ' mol × ' + n(r.c) + ' = ' + F(r.mAt, 2) + ' mol of atoms').join('<br>'), 'The subscripts are also mole ratios.'),
        step('Convert moles of atoms to atoms', 'Multiply by ' + k(NAs) + ' atoms/mol:<br>' + rows.map((r) => fm(r.e) + ': ' + F(r.mAt, 2) + ' mol × ' + NAs + ' = ' + f(F(r.at, 2)) + ' atoms').join('<br>'), 'Answers keep 2 sig figs because 2.0 mol has 2.')
      ], answer: rows.map((r) => F(r.at, 2) + ' ' + r.e + ' atoms').join(', ') + '.' };
  })();
  const exMolec = (() => {
    const mol = 0.250, nm = mol * NA, nh = nm * 8;
    return { t: 'example', title: 'Molecules, then atoms', problem: 'A tank holds ' + g('0.250') + ' mol of propane, ' + fm('C3H8') + '. How many molecules is that, and how many hydrogen atoms?',
      steps: [step('Particles in the sample', g('0.250') + ' mol × ' + k(NAs) + ' molecules/mol = ' + f(F(nm, 3)) + ' molecules.', 'Propane is a covalent compound, so its particles are molecules.'),
        step('Atoms inside each particle', 'Each molecule has ' + n(8) + ' H atoms: ' + F(nm, 3) + ' × ' + n(8) + ' = ' + f(F(nh, 3)) + ' H atoms.', 'Use unrounded numbers on your calculator; round only the final answer.')],
      answer: F(nm, 3) + ' molecules, containing ' + F(nh, 3) + ' hydrogen atoms.' };
  })();
  const exBack = (() => {
    const N = 3.01e22, mol = N / NA;
    return { t: 'example', title: 'From particles back to moles', problem: 'A drop of water holds ' + g(F(N, 3)) + ' molecules of ' + fm('H2O') + '. How many moles is that?',
      steps: [step('Estimate', '3 × 10²² is about 1/20 of 6 × 10²³, so the answer should be about 0.05 mol.', 'A number much smaller than 6.022 × 10²³ must be a small fraction of a mole.'), step('Divide by Avogadro\'s number', F(N, 3) + ' molecules ÷ ' + k(NAs) + ' molecules/mol = ' + f(F(mol, 3)) + ' mol.')],
      answer: F(mol, 3) + ' mol.' };
  })();

  const topic1 = {
    id: 'u6-what', title: 'What is a mole?', summary: 'A counting unit, Avogadro\'s number, and the bridge between atoms and grams.',
    sections: [
      { title: 'Learn it', blocks: [
        '<b>A mole is a counting unit</b>, just like a dozen. A dozen always means 12 things, whether the things are eggs or elephants. A <b>mole</b> always means ' + NAs + ' things, whether those things are atoms, molecules or ions.',
        { t: 'diagram', caption: 'Bigger counting units for smaller things. A mole is the counting unit that fits atoms.', svg: ladderDiagram },
        { t: 'key', items: ['<b>1 mole = ' + NAs + ' particles</b> (Avogadro\'s number, written N<sub>A</sub>). It is a number, like "a dozen".',
          'The particles can be atoms, molecules, formula units or ions. Always say which one.',
          'Chemists use moles because atoms are far too small and too many to count one by one.',
          'The mole is the <b>bridge</b>: <b>moles ↔ grams</b> uses molar mass, <b>moles ↔ particles</b> uses ' + NAs + ', <b>moles ↔ liters of gas</b> uses 22.4 L/mol.'] },
        { t: 'vocab', items: [{ term: 'Mole (mol)', def: 'the amount of substance that contains ' + NAs + ' particles.' }, { term: 'Avogadro\'s number', def: NAs + ' per mole.' },
          { term: 'Molar mass', def: 'the mass of one mole of a substance, in g/mol (Topic 2).' }, { term: 'Representative particle', def: 'the kind of particle that makes up a substance: atom, molecule, formula unit or ion.' }] }
      ] },
      { title: 'Particles and the bridge', blocks: [
        { t: 'diagram', caption: 'Chemists count whichever particle makes up the substance.', svg: particlesDiagram },
        { t: 'table', head: ['Substance type', 'Particle to count', 'Example'], rows: [['Elements (metals, noble gases, C, Si)', 'atoms', 'Al, He, C'], ['Diatomic elements', 'molecules (2 atoms each)', fm('O2') + ', ' + fm('Cl2')], ['Covalent compounds (nonmetals only)', 'molecules', fm('H2O') + ', ' + fm('C6H12O6')], ['Ionic compounds (a metal or NH₄⁺)', 'formula units', 'NaCl, ' + fm('Ca(OH)2')]] },
        { t: 'diagram', caption: 'The mole links the tiny atomic scale to the grams you can weigh.', svg: bridgeDiagram },
        { t: 'warn', items: ['A mole of different substances has the same NUMBER of particles but different MASSES (1 mol of ' + fm('H2O') + ' is ' + m2(mm('H2O')) + ' g, 1 mol of Al is ' + m2(mm('Al')) + ' g).',
          '1 mol of ' + fm('O2') + ' holds ' + NAs + ' <i>molecules</i> but twice as many <i>atoms</i>. The question decides which one to count.', 'Never confuse the mole (a number) with the mol-ecule (a particle).'] }
      ] },
      { title: 'Worked examples', blocks: [exAtoms, exMolec, exBack] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which sample contains the most particles?', choices: ['1 mol of Fe atoms', '1 mol of ' + fm('H2O') + ' molecules', '1 mol of NaCl formula units', 'They all contain the same number'], answer: 3, why: 'One mole of anything is ' + NAs + ' particles. The masses differ, the counts do not.' },
        { t: 'check', q: 'How many oxygen <i>atoms</i> are in 1 mol of ' + fm('CO2') + '?', choices: [NAs, '2 × ' + NAs, '3 × ' + NAs, '44.01'], answer: 1, why: 'There are ' + NAs + ' molecules and each has 2 oxygen atoms, so 2 × ' + NAs + ' oxygen atoms.', explain: ['That is the number of molecules, not O atoms.', '', 'This counts all atoms (1 C + 2 O), not just oxygen.', '44.01 is the molar mass in grams, not a count.'] },
        { t: 'check', q: 'What is the representative particle of ' + fm('CaCl2') + '?', choices: ['atom', 'molecule', 'formula unit', 'mole'], answer: 2, why: 'CaCl₂ is ionic (a metal plus a nonmetal), so it is made of ions in a lattice. We count formula units.' },
        { t: 'widget', title: 'How many atoms?', desc: 'Type a formula and a number of moles. The table counts the atoms of each element (watch the parentheses).', build: atomsWidget,
          states: [{ name: 'Al2(SO4)3', set(r) { setv(r, 'f1', 'Al2(SO4)3'); setv(r, 'm1', '2.0'); } }, { name: 'water', set(r) { setv(r, 'f1', 'H2O'); setv(r, 'm1', '0.0500'); } }, { name: 'hydrate', set(r) { setv(r, 'f1', 'CuSO4·5H2O'); setv(r, 'm1', '1.5'); } }, { name: 'bad', set(r) { setv(r, 'f1', 'Xx2'); } }] },
        { t: 'drill', title: 'Atoms in moles of a compound', make: (R) => {
          const [Fm, el] = R.pick(POOL.insideCompound.filter((p) => { const P = parse(p[0]); return P.ok && P.counts[p[1]]; })), P = parse(Fm), mol = R.num(0.2, 6, 3), val = mol * P.counts[el] * NA;
          return { q: 'How many ' + el + ' atoms are in ' + F(mol, 3) + ' mol of ' + fm(Fm) + '?', ans: MG.round(val, 3), unit: 'atoms', hint: 'Type scientific notation like 1.5e24. Count ' + el + ' atoms per formula unit first.',
            show: P.counts[el] + ' ' + el + ' per formula unit. ' + F(mol, 3) + ' mol × ' + P.counts[el] + ' = ' + F(mol * P.counts[el], 3) + ' mol of ' + el + ' atoms; × ' + NAs + ' = ' + f(F(val, 3)) + ' atoms.' };
        } },
        { t: 'drill', title: 'Particles to moles', make: (R) => {
          const Fm = R.pick(POOL.molarMass), w = CH.particleWord(parse(Fm)), N = valPart(R, 21, 25), mol = N / NA;
          return { q: 'A sample contains ' + F(N, 3) + ' ' + w + ' of ' + fm(Fm) + '. How many moles is that?', ans: MG.round(mol, 3), unit: 'mol', hint: 'Divide by ' + T(6.022e23, 4) + '. Type 1.5e23 style for big numbers.',
            show: F(N, 3) + ' ÷ ' + NAs + ' = ' + f(F(mol, 3)) + ' mol.' };
        } }
      ] }
    ]
  };

  /* ---- topic 2: molar mass ---- */
  const exBarium = (() => {
    const Fm = 'Ba(NO3)2', b = CH.massBreakdown(parse(Fm).counts, parse(Fm).order);
    return { t: 'example', title: 'From a name to a molar mass', problem: 'Find the molar mass of ' + g('barium nitrate') + '.',
      steps: [step('Name → formula', 'Barium is in Group 2: ' + fm('Ba^2+') + '. Nitrate is the polyatomic ion ' + fm('NO3^-') + '. Two 1− ions balance one 2+ ion, and a polyatomic ion needs parentheses when there are two: ' + f(fm(Fm)) + '.', 'Criss-cross the charges: Ba₁(NO₃)₂, and the 1 is not written.'),
        step('Count atoms', atomWords(Fm) + '. The 2 outside the parentheses multiplies both N and O (3 × 2 = 6 oxygen atoms).'),
        step('Multiply by atomic masses', massLines(Fm).split('<br><b>')[0], 'Use the periodic table; each atomic mass to 2 decimals.'),
        step('Add', massLines(Fm).split('<br>').pop())],
      answer: m2(b.total) + ' g/mol.' };
  })();
  const exPhos = (() => {
    const Fm = '(NH4)3PO4', b = CH.massBreakdown(parse(Fm).counts, parse(Fm).order);
    return { t: 'example', title: 'Two kinds of atoms inside parentheses', problem: 'Find the molar mass of ammonium phosphate, ' + g(fm(Fm)) + '.',
      steps: [step('Count atoms', 'Inside the parentheses is NH₄ (1 N and 4 H). The 3 multiplies both: N = 1 × 3 = ' + n(3) + ', H = 4 × 3 = ' + n(12) + '. Then P = ' + n(1) + ' and O = ' + n(4) + '.', 'Total atoms: ' + (3 + 12 + 1 + 4) + '.'),
        step('Multiply and add', massLines(Fm))],
      answer: m2(b.total) + ' g/mol.' };
  })();
  const exHyd = (() => {
    const Fm = 'CuSO4·5H2O', P = parse(Fm), b = CH.massBreakdown(P.counts, P.order), ma = mm('CuSO4'), mw = 5 * mm('H2O');
    return { t: 'example', title: 'A hydrate counts its water', problem: 'Find the molar mass of copper(II) sulfate pentahydrate, ' + g(fm(Fm)) + '.',
      steps: [step('Read the dot as "plus"', 'The dot means the crystal has ' + n(5) + ' water molecules for each ' + fm('CuSO4') + '. Count everything: ' + atomWords(Fm) + ' (O = 4 + 5 = 9, H = 5 × 2 = 10).'),
        step('Add the pieces', fm('CuSO4') + ': ' + m2(ma) + ' g/mol<br>5 × ' + fm('H2O') + ' = 5 × ' + m2(mm('H2O')) + ' = ' + m2(mw) + ' g/mol<br>Total = ' + f(m2(ma + mw) + gmol), 'Same answer from the element-by-element table: ' + m2(b.total) + ' g/mol.')],
      answer: m2(b.total) + ' g/mol.' };
  })();
  const ca = (() => { const Fm = 'Ca(OH)2', ca = EL.Ca.mass, o = EL.O.mass, hh = EL.H.mass; return { right: ca + 2 * o + 2 * hh, a: ca + o + 2 * hh, b: ca + o + hh, c: ca + 2 * o + hh }; })();
  const topic2 = {
    id: 'u6-molar', title: 'Molar mass', summary: 'Count the atoms (watch parentheses and hydrates), multiply by atomic mass, add.',
    sections: [
      { title: 'Learn it', blocks: [
        '<b>Molar mass</b> is the mass of one mole of a substance. You get it by adding up the atomic masses of every atom in the formula. Its unit is <b>g/mol</b>.',
        { t: 'rule', title: 'How to find molar mass', html: '1. Count each kind of atom. &nbsp; 2. Multiply each count by its atomic mass. &nbsp; 3. Add. Keep atomic masses at 2 decimal places and give the total to 2 decimal places.' },
        { t: 'key', items: ['<b>Molar mass (g/mol) = sum of (atoms of each element × its atomic mass)</b>.', 'A subscript applies to the symbol before it. A number after a <b>)</b> multiplies <b>every</b> atom inside the parentheses.',
          'In a hydrate such as ' + fm('CuSO4·5H2O') + ' the dot means "plus"; count all the water too.', 'Diatomic elements use the molecule: ' + fm('O2') + ' is ' + m2(mm('O2')) + ' g/mol, not ' + m2(EL.O.mass) + '.'] },
        { t: 'diagram', caption: 'Parentheses multiply: the 3 outside (SO₄)₃ gives 3 sulfur atoms and 12 oxygen atoms.', svg: () => treeDiagram('Al2(SO4)3') }
      ] },
      { title: 'Watch the parentheses', blocks: [
        { t: 'diagram', caption: 'Two kinds of atom inside the parentheses (NH₄): the 3 multiplies both.', svg: () => treeDiagram('(NH4)3PO4') },
        { t: 'table', head: ['Formula', 'Atoms', 'Common mistake'], rows: [[fm('Ca(OH)2'), atomWords('Ca(OH)2'), 'Counting only one O and one H'], [fm('Mg3(PO4)2'), atomWords('Mg3(PO4)2'), 'Forgetting that 4 × 2 = 8 oxygen atoms'], [fm('CuSO4·5H2O'), atomWords('CuSO4·5H2O'), 'Leaving the 5 H₂O out'], [fm('Co') + ' vs ' + fm('CO'), '1 cobalt atom vs 1 carbon + 1 oxygen', 'Ignoring capital letters']] },
        { t: 'warn', items: ['Capital letters start a new element: <b>Co</b> is cobalt, <b>CO</b> is carbon monoxide.', 'The molar mass of a formula is NOT the mass of one molecule; it is the mass of one <i>mole</i> of them.', 'Do not round atomic masses to whole numbers unless the problem tells you to.'] }
      ] },
      { title: 'Worked examples', blocks: [exBarium, exPhos, exHyd] },
      { title: 'Calculator', blocks: [
        { t: 'widget', title: 'Molar mass calculator', desc: 'Type any formula. Use parentheses and a dot for hydrates. See every element\'s count × mass and the sum.', build: molarWidget,
          states: [{ name: 'Ca3(PO4)2', set(r) { setv(r, 'f2', 'Ca3(PO4)2'); } }, { name: 'hydrate', set(r) { setv(r, 'f2', 'CuSO4·5H2O'); } }, { name: 'N2', set(r) { setv(r, 'f2', 'N2'); } }, { name: 'error', set(r) { setv(r, 'f2', 'Ca(OH'); } }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'What is the molar mass of ' + fm('Ca(OH)2') + '?', choices: [m2(ca.a) + ' g/mol', m2(ca.right) + ' g/mol', m2(ca.b) + ' g/mol', m2(ca.c) + ' g/mol'], answer: 1, why: 'Ca: 40.08; O: 2 × 16.00 = 32.00; H: 2 × 1.01 = 2.02. Total ' + m2(ca.right) + '.', explain: [m2(ca.a) + ' only counts one O (the 2 multiplies H but not O).', '', 'This counts each element once.', 'This counts two O but only one H.'] },
        { t: 'check', q: 'How many oxygen atoms are in one formula unit of ' + fm('Al2(SO4)3') + '?', choices: ['4', '7', '12', '3'], answer: 2, why: '4 O in each sulfate × 3 sulfates = 12.' },
        { t: 'check', q: 'Which formula has the largest molar mass?', choices: [fm('NaCl'), fm('MgO'), fm('CaCl2'), fm('LiF')], answer: 2, why: 'CaCl₂ is ' + m2(mm('CaCl2')) + ' g/mol; NaCl is ' + m2(mm('NaCl')) + ', MgO ' + m2(mm('MgO')) + ', LiF ' + m2(mm('LiF')) + '.' },
        { t: 'drill', title: 'Molar mass of a formula', make: (R) => {
          const Fm = R.pick(POOL.molarMass.filter((s) => parse(s).ok)), M = mm(Fm);
          return { q: 'Find the molar mass of ' + fm(Fm) + (nameOf(Fm) ? ' (' + nameOf(Fm) + ')' : '') + '.', ans: M, unit: 'g/mol', tol: 0.003, hint: 'Count atoms (parentheses!), multiply by atomic masses, add. Atoms: ' + atomWords(Fm), show: massLines(Fm) };
        } },
        { t: 'drill', title: 'From a name', make: (R) => {
          const Fm = R.pick(POOL.ionic.filter((s) => parse(s).ok && nameOf(s) && /[()]|\d/.test(s))), M = mm(Fm);
          return { q: 'Write the formula for ' + nameOf(Fm) + ', then find its molar mass.', ans: M, unit: 'g/mol', tol: 0.003, hint: 'Criss-cross the charges to get the formula first.', show: 'Formula ' + f(fm(Fm)) + '.<br>' + massLines(Fm) };
        } }
      ] }
    ]
  };

  /* ---- topic 3: mole conversions ---- */
  const ex3a = (() => {
    const Fm = 'Mg(OH)2', val = 47.5, pl = plan(Fm, 'g', 'mol'), ev = evalPlan(pl, val, 3);
    return { t: 'example', title: 'One step: grams to moles', problem: 'How many moles are in ' + g('47.5') + ' g of magnesium hydroxide, ' + fm(Fm) + '?',
      steps: [step('Molar mass', fm(Fm) + ': ' + massLines(Fm).split('<br>').slice(0, -1).join('<br>') + '<br>Molar mass = ' + k(pl.Ms + gmol)), step('Set up so grams cancel', chainHtml('47.5', pl.U.g, pl.facts, { result: F(ev.value, 3) + ' mol' }), 'Put the unit you want to cancel (grams) in the bottom of the fraction.')],
      answer: F(ev.value, 3) + ' mol of ' + fm(Fm) + '.' };
  })();
  const ex3b = (() => {
    const Fm = 'C3H8', val = 12.0, pl = plan(Fm, 'g', 'part'), ev = evalPlan(pl, val, 3);
    return { t: 'example', title: 'Two steps: grams to molecules', problem: 'How many molecules are in ' + g('12.0') + ' g of propane, ' + fm(Fm) + '?',
      steps: [step('Plan', 'Grams → moles → molecules. You can never go directly from grams to particles.', 'Moles are the middle of the map.'), step('Chain', chainHtml('12.0', pl.U.g, pl.facts, { result: F(ev.value, 3) + ' molecules' }), 'Molar mass of ' + fm(Fm) + ' = ' + pl.Ms + ' g/mol.')],
      answer: F(ev.value, 3) + ' molecules.' };
  })();
  const ex3c = (() => {
    const Fm = 'CO2', val = 8.40, pl = plan(Fm, 'L', 'g'), ev = evalPlan(pl, val, 3);
    return { t: 'example', title: 'Two steps: liters of gas to grams', problem: 'What is the mass of ' + g('8.40') + ' L of carbon dioxide gas at STP?',
      steps: [step('Plan', 'Liters → moles (22.4 L/mol) → grams (molar mass).'), step('Chain', chainHtml('8.40', pl.U.L, pl.facts, { result: F(ev.value, 3) + ' g' }), '8.40 ÷ 22.4 = ' + (8.4 / 22.4).toFixed(3) + ' mol; the molar mass of CO₂ is ' + pl.Ms + ' g/mol.')],
      answer: F(ev.value, 3) + ' g of ' + fm(Fm) + '.' };
  })();
  const ex3d = (() => {
    const Fm = 'H2O', val = 20.0, pl = plan(Fm, 'g', 'atoms', 'H'), ev = evalPlan(pl, val, 3);
    return { t: 'example', title: 'Three steps: grams to atoms of one element', problem: 'How many hydrogen atoms are in ' + g('20.0') + ' g of water?',
      steps: [step('Plan', 'Grams of water → moles of water → molecules of water → H atoms. Each molecule has ' + n(2) + ' H atoms.'),
        step('Chain', chainHtml('20.0', pl.U.g, pl.facts, { result: F(ev.value, 3) + ' H atoms' }), 'Do not round in the middle: ' + (20 / mm('H2O')).toFixed(4) + ' mol of water, ' + F(20 / mm('H2O') * NA, 4) + ' molecules, then × 2.')],
      answer: F(ev.value, 3) + ' hydrogen atoms.' };
  })();
  const topic3 = {
    id: 'u6-town', title: 'Mole conversions (mole town)', summary: 'Grams, moles, particles and liters of gas, and the conversion factor on every road.',
    sections: [
      { title: 'Learn it', blocks: [
        'Think of <b>mole town</b>: four places, and the <b>mole is the hub</b>. Every trip goes through the middle. Each road has one conversion factor.',
        { t: 'diagram', caption: 'The mole map. Every road has one conversion factor. Grams, particles and liters never connect directly.', svg: mapDiagram },
        { t: 'key', items: ['<b>Grams ↔ moles:</b> 1 mol = molar mass in g (from the periodic table).', '<b>Moles ↔ particles:</b> 1 mol = ' + NAs + ' particles (atoms, molecules or formula units).',
          '<b>Moles ↔ liters of gas:</b> 1 mol = 22.4 L, but ONLY for a gas at STP (0 °C, 1 atm).', '<b>Dimensional analysis:</b> write the starting value, then multiply by fractions so each unit you want to get rid of appears once on top and once on the bottom.', 'Use the unrounded numbers all the way; round once at the end to the fewest sig figs in the data.'] },
        { t: 'warn', items: ['22.4 L/mol is only for gases at STP. It does not work for liquids or solids.', 'Grams to particles is two steps (grams → moles → particles). No shortcut.', 'Check the size: more grams than one mole weighs means more than 1 mol; a mole of particles is huge, so a few grams give around 10²² to 10²⁴ particles.'] }
      ] },
      { title: 'Worked examples', blocks: [ex3a, ex3b, ex3c, ex3d,
        { t: 'tip', title: 'Sig figs in conversions', items: ['Counted numbers and definitions (1 mol, "2 H per molecule") are exact and never limit sig figs.', 'The given value, the molar mass (as written) and 22.4 L/mol all count. Usually the given value has the fewest.'] }] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Conversion chain builder', desc: 'Choose a substance, a starting amount and unit, and a target. The chain shows each factor, the cancelled units and the answer with correct sig figs.', build: chainWidget,
          states: [{ name: 'g to mol', set(r) { setv(r, 'f3', 'CO2'); setv(r, 'v3', '25.0'); setv(r, 'from3', 'g'); setv(r, 'to3', 'mol'); } }, { name: 'L to g', set(r) { setv(r, 'f3', 'NH3'); setv(r, 'v3', '11.2'); setv(r, 'from3', 'L'); setv(r, 'to3', 'g'); } },
            { name: 'g to atoms', set(r) { setv(r, 'f3', 'Al2(SO4)3'); setv(r, 'v3', '10.0'); setv(r, 'from3', 'g'); setv(r, 'to3', 'a:O'); } }, { name: 'part to g', set(r) { setv(r, 'f3', 'NaCl'); setv(r, 'v3', '3.01e23'); setv(r, 'from3', 'part'); setv(r, 'to3', 'g'); } },
            { name: 'same unit', set(r) { setv(r, 'from3', 'mol'); setv(r, 'to3', 'mol'); } }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which conversion factor changes <b>moles of ' + fm('CO2') + ' to grams</b>?', choices: [frac('1 mol', '44.01 g'), frac('44.01 g', '1 mol'), frac('22.4 L', '1 mol'), frac(NAs, '1 mol')], answer: 1, why: 'You want grams on top and moles on the bottom, so moles cancel: 44.01 g / 1 mol.' },
        { t: 'check', q: 'You convert 0.50 mol of a substance to molecules and get 8.3 × 10<sup>−25</sup>. What went wrong?', choices: ['You multiplied by N<sub>A</sub> instead of dividing', 'You divided by N<sub>A</sub> instead of multiplying', 'You used the wrong molar mass', 'Nothing; the answer is fine'], answer: 1, why: 'A half mole of molecules is about 3 × 10²³ molecules, a huge number. A tiny answer means you divided by 6.022 × 10²³.' },
        { t: 'check', q: 'The molar volume 22.4 L/mol can be used for:', choices: ['any substance at 25 °C', 'any gas at STP', 'any liquid at STP', 'any gas at any temperature'], answer: 1, why: '22.4 L/mol is the volume of one mole of ANY gas at STP (0 °C and 1 atm).' },
        { t: 'check', q: 'To go from <b>liters of ' + fm('N2') + ' at STP to molecules</b>, the correct path is:', choices: ['L → molecules (one factor)', 'L → grams → molecules', 'L → moles → molecules', 'L → moles → grams'], answer: 2, why: 'Liters ÷ 22.4 gives moles; moles × 6.022 × 10²³ gives molecules. The mole is always the middle step.' },
        { t: 'drill', title: 'Grams and moles (1 step)', make: (R) => convMake(R, R1, false) },
        { t: 'drill', title: 'Moles and particles (1 step)', make: (R) => convMake(R, R2, false) },
        { t: 'drill', title: 'Moles and liters of gas (1 step)', make: (R) => convMake(R, R3, false) },
        { t: 'drill', title: 'Across the map (2 steps)', make: (R) => convMake(R, R4, false) },
        { t: 'drill', title: 'Atoms of one element (3 steps)', make: (R) => convMake(R, R5, true) }
      ] }
    ]
  };

  /* ---- topic 4: percent composition ---- */
  const ferts = [['Anhydrous ammonia', 'NH3'], ['Urea', 'CO(NH2)2'], ['Ammonium sulfate', '(NH4)2SO4'], ['Ammonium phosphate', '(NH4)3PO4'], ['Potassium nitrate', 'KNO3']];
  const pctOf = (Fm, el) => { const c = CH.composition(parse(Fm)); return c.rows.find((r) => r.el === el).pct; };
  const ex4a = (() => {
    const Fm = 'Al2O3', c = CH.composition(parse(Fm));
    return { t: 'example', title: 'Percent composition of a compound', problem: 'Find the percent by mass of each element in aluminum oxide, ' + g(fm(Fm)) + '.',
      steps: [step('Molar mass (the whole)', massLines(Fm)), step('Each part ÷ whole × 100', c.rows.map((r) => fm(r.el) + ': ' + m2(r.sub) + ' ÷ ' + m2(c.total) + ' × 100 = ' + f(r.pct.toFixed(2) + '%')).join('<br>'), 'The part is the mass of that element in ONE mole of the compound.'),
        step('Check the sum', c.rows.map((r) => r.pct.toFixed(2)).join(' + ') + ' = ' + (c.rows.reduce((t, r) => t + r.pct, 0)).toFixed(2) + '%.', 'The percents must add to 100% (within rounding).')],
      answer: c.rows.map((r) => r.pct.toFixed(2) + '% ' + EL[r.el].name.toLowerCase()).join(', ') + '.' };
  })();
  const ex4b = (() => {
    const Fm = 'CO(NH2)2', pN = pctOf(Fm, 'N'), samp = 250.0, mN = samp * pN / 100;
    return { t: 'example', title: 'Compare fertilizers and use the percent', problem: 'Urea, ' + g(fm(Fm)) + ', is a fertilizer. (a) What is its percent nitrogen? (b) How many grams of nitrogen are in a ' + g('250.0') + ' g sample?',
      steps: [step('Atoms and molar mass', atomWords(Fm) + ' (the 2 multiplies N and H).<br>' + massLines(Fm).split('<br>').pop()), step('Percent nitrogen', 'N: ' + m2(2 * EL.N.mass) + ' ÷ ' + m2(mm(Fm)) + ' × 100 = ' + f(pN.toFixed(2) + '%')),
        step('Mass of N in the sample', samp.toFixed(1) + ' g × ' + pN.toFixed(2) + ' ÷ 100 = ' + f(F(mN, 4) + ' g'), 'A percent is "grams per 100 g", so multiply the sample mass by the fraction.')],
      answer: pN.toFixed(2) + '% N; ' + F(mN, 4) + ' g of N in 250.0 g.' };
  })();
  const ex4c = (() => {
    const Fm = 'Fe2O3', pFe = pctOf(Fm, 'Fe'), mass = 50.0, mFe = mass * pFe / 100;
    return { t: 'example', title: 'Grams of an element from a sample (stretch)', problem: 'How many grams of iron can be obtained from ' + g('50.0') + ' g of iron(III) oxide, ' + fm(Fm) + '?',
      steps: [step('Percent iron', 'Fe: ' + m2(2 * EL.Fe.mass) + ' ÷ ' + m2(mm(Fm)) + ' × 100 = ' + n(pFe.toFixed(2) + '%')), step('Take that part of the sample', '50.0 g × ' + pFe.toFixed(2) + '/100 = ' + f(F(mFe, 3) + ' g Fe'), 'Always smaller than the sample mass: a quick sense check.')],
      answer: F(mFe, 3) + ' g of iron.' };
  })();
  const fertTable = ferts.map((x) => ({ name: x[0], Fm: x[1], p: pctOf(x[1], 'N') })).sort((a, b) => b.p - a.p);
  const topic4 = {
    id: 'u6-percent', title: 'Percent composition', summary: 'What percent of a compound\'s mass is each element? Compare fertilizers.',
    sections: [
      { title: 'Learn it', blocks: [
        'The <b>percent composition</b> tells you what fraction of a compound\'s mass comes from each element. It is the same for any size sample of the pure compound.',
        { t: 'rule', title: 'Percent by mass', html: eq('% of element = ' + frac('mass of that element in 1 mol', 'molar mass of the compound') + ' × 100') },
        { t: 'diagram', caption: 'Iron(III) oxide as a stacked bar: iron is about 70% and oxygen about 30% of the mass.', svg: () => compBar('Fe2O3') },
        { t: 'key', items: ['Percent = part ÷ whole × 100. For a compound the part is (atoms × atomic mass), the whole is the molar mass.', 'Use the atom <b>count</b>: 2 × 55.85 for Fe in ' + fm('Fe2O3') + ', not 55.85.', 'The percents of all the elements add to 100% (a rounding difference of 0.01 is fine). Use this as a check.', 'Percent composition does not depend on the sample size.'] },
        { t: 'warn', items: ['Forgetting to multiply by the subscript is the number one mistake.', 'Do not divide by the mass of the sample; divide by the molar mass of the compound.', 'If two percents are large, the third element cannot be big. Sum check: 100%.'] }
      ] },
      { title: 'Fertilizers', blocks: [
        'Farmers compare fertilizers by their percent nitrogen: more N per kilogram means fewer kilograms to spread.',
        { t: 'table', caption: 'Nitrogen in common fertilizers (computed from the formulas)', head: ['Fertilizer', 'Formula', 'Molar mass (g/mol)', 'Percent N'], rows: fertTable.map((x) => [x.name, fm(x.Fm), m2(mm(x.Fm)), x.p.toFixed(2) + '%']), note: 'More nitrogen per kilogram means fewer kilograms are needed. Ammonia is the richest, but it is a gas that must be stored under pressure.' },
        { t: 'check', q: 'Which of these fertilizers has the greatest percent nitrogen by mass?', choices: [fm('KNO3'), fm('(NH4)2SO4'), fm('CO(NH2)2'), fm('(NH4)3PO4')], answer: 2, why: 'Urea is ' + pctOf('CO(NH2)2', 'N').toFixed(1) + '% N, ammonium sulfate ' + pctOf('(NH4)2SO4', 'N').toFixed(1) + '%, ammonium phosphate ' + pctOf('(NH4)3PO4', 'N').toFixed(1) + '%, potassium nitrate ' + pctOf('KNO3', 'N').toFixed(1) + '%.' }
      ] },
      { title: 'Worked examples', blocks: [ex4a, ex4b, ex4c,
        { t: 'more', title: 'Go deeper: percent water in a hydrate', blocks: [(() => { const Fm = 'CuSO4·5H2O', M = mm(Fm), w = 5 * mm('H2O'), p = w / M * 100;
          return { t: 'example', title: 'Percent water', problem: 'What percent of the mass of ' + g(fm(Fm)) + ' is water?', steps: [step('Mass of the water in 1 mol', '5 × ' + m2(mm('H2O')) + ' = ' + m2(w) + ' g'), step('Whole is the whole hydrate', m2(w) + ' ÷ ' + m2(M) + ' × 100 = ' + f(p.toFixed(2) + '%'))], answer: p.toFixed(2) + '% water.' }; })()] }] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Percent composition of a formula', desc: 'Type a formula to see the table, the sum check and the stacked bar.', build: percentWidget,
          states: [{ name: 'Fe2O3', set(r) { setv(r, 'f4', 'Fe2O3'); } }, { name: 'water', set(r) { setv(r, 'f4', 'H2O'); } }, { name: 'glucose', set(r) { setv(r, 'f4', 'C6H12O6'); } }, { name: 'hydrate', set(r) { setv(r, 'f4', 'CuSO4·5H2O'); } }, { name: 'element', set(r) { setv(r, 'f4', 'Al'); } }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Why must the percent compositions of all elements in a compound add to about 100%?', choices: ['Because the parts together make up the whole mass', 'Because each percent is calculated from the atomic number', 'Because the formula has 100 atoms', 'It does not have to'], answer: 0, why: 'Each percent is part ÷ whole, and the parts (all the elements) are the whole.' },
        { t: 'check', q: 'To find the percent of oxygen in ' + fm('Ca(OH)2') + ', you divide by:', choices: ['16.00', '32.00', m2(mm('Ca(OH)2')) , '100'], answer: 2, why: 'The whole is the molar mass of the compound, ' + m2(mm('Ca(OH)2')) + ' g/mol. The top is 2 × 16.00 = 32.00.' },
        { t: 'check', q: 'A 10.0 g sample and a 100.0 g sample of pure ' + fm('NaCl') + ' have:', choices: ['the same percent composition', 'twice the Na percent in the larger one', 'different percents because the masses differ', 'the larger one has more Cl by percent'], answer: 0, why: 'Percent composition is a property of the compound, not of the sample size.' },
        { t: 'drill', title: 'Percent of an element', make: (R) => {
          const Fm = R.pick(POOL.pct.filter((s) => parse(s).ok && parse(s).order.length > 1)), P = parse(Fm), el = R.pick(P.order), c = CH.composition(P), row = c.rows.find((r) => r.el === el);
          return { q: 'What is the percent by mass of ' + EL[el].name + ' in ' + fm(Fm) + '?', ans: row.pct, unit: '%', tol: 0.006, hint: 'Atoms of ' + el + ' = ' + P.counts[el] + '. Part = ' + P.counts[el] + ' × ' + m2(EL[el].mass) + '. Whole = molar mass.',
            show: massLines(Fm) + '<br>' + el + ': ' + m2(row.sub) + ' ÷ ' + m2(c.total) + ' × 100 = ' + f(row.pct.toFixed(2) + '%') };
        } },
        { t: 'drill', title: 'Mass of an element in a sample', make: (R) => {
          const [Fm, el] = R.pick(POOL.insideCompound.filter((p) => parse(p[0]).ok && parse(p[0]).order.length > 1 && parse(p[0]).counts[p[1]])), samp = R.num(5, 90, 3), p = pctOf(Fm, el), ans = samp * p / 100;
          return { q: 'How many grams of ' + EL[el].name.toLowerCase() + ' are in ' + F(samp, 3) + ' g of ' + fm(Fm) + '?', ans: MG.round(ans, 3), unit: 'g', hint: 'Find the percent of ' + el + ' first, then take that fraction of the sample.',
            show: 'Percent ' + el + ' = ' + p.toFixed(2) + '%.<br>' + F(samp, 3) + ' g × ' + p.toFixed(2) + '/100 = ' + f(F(ans, 3) + ' g') };
        } }
      ] }
    ]
  };

  /* ---- topic 5: empirical formulas ---- */
  const ex5a = (() => {
    const items = [{ el: 'Na', grams: 32.4 }, { el: 'S', grams: 22.6 }, { el: 'O', grams: 45.0 }], r = CH.empirical(items), form = CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] })));
    return { t: 'example', title: 'Three elements, from percents', problem: 'A compound is ' + g('32.4%') + ' sodium, ' + g('22.6%') + ' sulfur and ' + g('45.0%') + ' oxygen by mass. Find its empirical formula.',
      steps: [step('Assume 100 g', 'Percent becomes grams: ' + items.map((it) => g(it.grams.toFixed(1) + ' g ' + it.el)).join(', ') + '.', 'Percent means "per 100", so a 100 g sample makes the numbers easy.'),
        step('Grams → moles', items.map((it, i) => it.grams.toFixed(1) + ' g ÷ ' + k(m2(EL[it.el].mass)) + ' g/mol = ' + n(r.moles[i].toFixed(4)) + ' mol ' + it.el).join('<br>')),
        step('Divide by the smallest', 'Smallest = ' + r.min.toFixed(4) + ' mol (' + items[r.moles.indexOf(r.min)].el + ').<br>' + items.map((it, i) => it.el + ': ' + r.moles[i].toFixed(4) + ' ÷ ' + r.min.toFixed(4) + ' = ' + r.ratios[i].toFixed(3)).join('<br>'), 'Within about ±0.1 of a whole number, round.'),
        step('Whole numbers → formula', 'Ratio ' + r.final.join(' : ') + ' → ' + f(fm(form)), 'Na : S : O = 2 : 1 : 4 gives Na₂SO₄.')],
      answer: fm(form) + '.' };
  })();
  const ex5b = (() => {
    const items = [{ el: 'Fe', grams: 69.9 }, { el: 'O', grams: 30.1 }], r = CH.empirical(items), form = CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] })));
    return { t: 'example', title: 'A ratio that needs multiplying (x.5)', problem: 'An iron oxide is ' + g('69.9%') + ' Fe and ' + g('30.1%') + ' O. Find its empirical formula.',
      steps: [step('Grams → moles (100 g sample)', items.map((it, i) => it.grams.toFixed(1) + ' g ÷ ' + k(m2(EL[it.el].mass)) + ' = ' + n(r.moles[i].toFixed(4)) + ' mol ' + it.el).join('<br>')),
        step('Divide by the smallest', items.map((it, i) => it.el + ': ' + r.ratios[i].toFixed(3)).join('<br>') + '<br>Fe : O = 1 : ' + r.ratios[1].toFixed(2) + '.', 'A decimal of .5 is NOT close to a whole number. Do not round it.'),
        step('Multiply by 2 (decimal .5)', r.ratios.map((x) => (x * 2).toFixed(2)).join(' : ') + ' → ' + r.final.join(' : '), 'Multiply every number, not just the odd one.'), step('Formula', f(fm(form)))],
      answer: fm(form) + '.' };
  })();
  const ex5c = (() => {
    const items = [{ el: 'Fe', grams: 7.24 }, { el: 'O', grams: 2.76 }], r = CH.empirical(items), form = CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] })));
    return { t: 'example', title: 'Starting from grams, and a .33 decimal', problem: 'A sample of another iron oxide has ' + g('7.24 g') + ' of iron and ' + g('2.76 g') + ' of oxygen. Find its empirical formula.',
      steps: [step('Moles (no 100 g step needed: the masses are already grams)', items.map((it, i) => it.grams + ' g ÷ ' + k(m2(EL[it.el].mass)) + ' = ' + n(r.moles[i].toFixed(4)) + ' mol ' + it.el).join('<br>')),
        step('Divide by the smallest', 'Fe : O = 1 : ' + r.ratios[1].toFixed(2), 'The decimal part .33 (a third) says multiply by 3.'), step('Multiply by 3', r.ratios.map((x) => (x * r.mult).toFixed(2)).join(' : ') + ' → ' + r.final.join(' : ') + ' → ' + f(fm(form)))],
      answer: fm(form) + '.' };
  })();
  const topic5 = {
    id: 'u6-empirical', title: 'Empirical formulas', summary: 'From percents or grams to the simplest whole-number ratio of atoms.',
    sections: [
      { title: 'Learn it', blocks: [
        'The <b>empirical formula</b> is the simplest whole-number ratio of atoms in a compound. Experiments give masses or percents, so you work backwards from <b>mass → moles → ratio</b>.',
        { t: 'diagram', caption: 'The empirical-formula route. Always convert to moles: formulas count atoms, and masses do not.', svg: flowDiagram },
        { t: 'key', items: ['<b>Percent → grams:</b> assume a 100 g sample, so 69.9% is 69.9 g.', '<b>Grams → moles</b> by dividing by each element\'s molar mass.', '<b>Divide by the smallest</b> number of moles to get a ratio with 1 in it.', 'If the ratio is not whole: .5 → ×2, .33 or .67 → ×3, .25 or .75 → ×4, .2 or .8 → ×5. Within ±0.1 of a whole number, just round.'] }
      ] },
      { title: 'The decimal rule', blocks: [
        { t: 'diagram', caption: 'The decimal part of the ratio tells you what to multiply by. Multiply EVERY number in the ratio.', svg: numlineDiagram },
        { t: 'table', head: ['Ratio after dividing', 'Decimal part', 'Multiply by', 'Result'], rows: [['1 : 1.5', '.5', '2', '2 : 3'], ['1 : 2.33', '.33', '3', '3 : 7'], ['1 : 1.67', '.67', '3', '3 : 5'], ['1 : 1.25', '.25', '4', '4 : 5'], ['1 : 2.04', '.04, close to whole', '(round)', '1 : 2']] },
        { t: 'warn', items: ['Rounding 1.5 up to 2 changes the compound: ' + fm('Fe2O3') + ' is not ' + fm('FeO2') + '.', 'Do not round the moles early: round the ratio only at the end, and only when it is within about 0.1 of a whole number.', 'Subscripts must be whole numbers; never write 1.5.'] }
      ] },
      { title: 'Worked examples', blocks: [ex5a, ex5b, ex5c] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Empirical formula, step by step', desc: 'Choose percents or grams, pick the elements and amounts, and watch each step: moles, ratio and the multiplier trial.', build: empiricalWidget,
          states: [{ name: 'Fe-O percents', set(r) { setv(r, 'mode5', 'pct'); setv(r, 'e1', 'Fe'); setv(r, 'a1', '69.9'); setv(r, 'e2', 'O'); setv(r, 'a2', '30.1'); setv(r, 'e3', ''); } },
            { name: 'three elements', set(r) { setv(r, 'mode5', 'pct'); setv(r, 'e1', 'Na'); setv(r, 'a1', '32.4'); setv(r, 'e2', 'S'); setv(r, 'a2', '22.6'); setv(r, 'e3', 'O'); setv(r, 'a3', '45.0'); } },
            { name: 'grams', set(r) { setv(r, 'mode5', 'g'); setv(r, 'e1', 'C'); setv(r, 'a1', '2.40'); setv(r, 'e2', 'H'); setv(r, 'a2', '0.403'); setv(r, 'e3', 'O'); setv(r, 'a3', '3.20'); } },
            { name: 'no clean ratio', set(r) { setv(r, 'mode5', 'g'); setv(r, 'e1', 'C'); setv(r, 'a1', '5'); setv(r, 'e2', 'H'); setv(r, 'a2', '1'); setv(r, 'e3', ''); } }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'You get a mole ratio of 1 : 2.5 : 1 for C : H : O. The empirical formula is:', choices: [fm('CH2O') , fm('C2H5O2'), fm('C2H5O'), fm('CH3O')], answer: 1, why: 'Multiply every number by 2: 2 : 5 : 2, so C₂H₅O₂.' },
        { t: 'check', q: 'A compound is 40.0% C, 6.7% H, 53.3% O. Why do we start by assuming a 100 g sample?', choices: ['Percents convert directly to grams that way', 'Because molar mass is 100 g/mol', 'To make the moles whole numbers', 'Because every compound has 100 atoms'], answer: 0, why: '40.0% of 100 g is 40.0 g, a mass you can divide by molar mass. Any sample size would give the same ratio.' },
        { t: 'check', q: 'After dividing by the smallest, a ratio is 1 : 1.33. You should:', choices: ['round 1.33 to 1', 'round 1.33 to 2', 'multiply both by 3 to get 3 : 4', 'multiply both by 2 to get 2 : 2.66'], answer: 2, why: 'A decimal of .33 means thirds, so multiply by 3: 3 : 3.99, which is 3 : 4.' },
        { t: 'drill', title: 'Empirical formula from percents', make: (R) => {
          for (let t = 0; t < 60; t++) {
            const Fm = R.pick(POOL.empirical), P = parse(Fm); if (!P.ok || P.order.length < 2 || P.order.length > 3) continue;
            const d = P.order.map((e) => P.counts[e]).reduce(gcd), emp = P.order.map((e) => ({ el: e, n: P.counts[e] / d })); if (emp.some((x) => x.n > 6)) continue;
            const empF = CH.formulaString(emp), c = CH.composition(parse(empF)), items = c.rows.map((r) => ({ el: r.el, grams: MG.round(r.pct, 3) })), rr = CH.empirical(items);
            if (!rr.ok || rr.final.some((v, i) => v !== emp[i].n)) continue;
            return { q: 'A compound is ' + items.map((it) => g(F(it.grams, 3) + '%') + ' ' + EL[it.el].name.toLowerCase()).join(', ') + ' by mass. What is its empirical formula? (Write the elements in the order given.)', ans: [empF], hint: 'Assume 100 g, convert to moles, divide by the smallest, multiply if the decimals need it.',
              show: items.map((it, i) => F(it.grams, 3) + ' g ÷ ' + m2(EL[it.el].mass) + ' = ' + rr.moles[i].toFixed(4) + ' mol; ÷ ' + rr.min.toFixed(4) + ' = ' + rr.ratios[i].toFixed(3)).join('<br>') + (rr.mult > 1 ? '<br>Multiply by ' + rr.mult + '.' : '') + '<br>Ratio ' + rr.final.join(' : ') + ' → ' + f(fm(empF)) };
          }
          return { q: 'A compound is 40.0% carbon, 6.71% hydrogen and 53.3% oxygen. Empirical formula?', ans: ['CH2O'], show: 'CH2O' };
        } },
        { t: 'drill', title: 'Empirical formula from grams (two elements)', make: (R) => {
          for (let t = 0; t < 80; t++) {
            const pair = R.pick([['Fe', 'O'], ['Cu', 'O'], ['Al', 'O'], ['Mg', 'N'], ['Mn', 'O'], ['Zn', 'Cl'], ['P', 'O'], ['N', 'O'], ['Ca', 'Cl'], ['Fe', 'Cl']]), a = R.int(1, 4), b = R.int(1, 7);
            if (gcd(a, b) > 1) continue;
            const items = [{ el: pair[0], grams: MG.round(a * EL[pair[0]].mass * R.num(0.4, 0.9, 2), 3) }]; items.push({ el: pair[1], grams: MG.round(items[0].grams / EL[pair[0]].mass / a * b * EL[pair[1]].mass, 3) });
            const rr = CH.empirical(items); if (!rr.ok || rr.final[0] !== a || rr.final[1] !== b) continue;
            const emp = CH.formulaString(items.map((it, i) => ({ el: it.el, n: rr.final[i] })));
            return { q: 'A sample has ' + g(F(items[0].grams, 3) + ' g') + ' of ' + EL[items[0].el].name.toLowerCase() + ' and ' + g(F(items[1].grams, 3) + ' g') + ' of ' + EL[items[1].el].name.toLowerCase() + '. Empirical formula? (Write ' + items[0].el + ' first.)', ans: [emp], hint: 'Grams → moles → divide by the smaller → whole numbers (multiply if the decimal is .5, .33 ...).',
              show: items.map((it, i) => it.grams + ' g ÷ ' + m2(EL[it.el].mass) + ' = ' + rr.moles[i].toFixed(4) + ' mol; ÷ ' + rr.min.toFixed(4) + ' = ' + rr.ratios[i].toFixed(3)).join('<br>') + (rr.mult > 1 ? '<br>Multiply by ' + rr.mult + '.' : '') + '<br>' + rr.final.join(' : ') + ' → ' + f(fm(emp)) };
          }
          return { q: 'A sample has 2.00 g of magnesium and 0.77 g of nitrogen. Empirical formula? (Mg first.)', ans: ['Mg3N2'], show: 'Mg₃N₂' };
        } }
      ] }
    ]
  };

  /* ---- topic 6: molecular formulas and hydrates ---- */
  const molTable = [['C6H12O6', 'glucose'], ['H2O2', 'hydrogen peroxide'], ['C6H6', 'benzene'], ['C2H4', 'ethene'], ['C3H6', 'propene'], ['C4H10', 'butane']].map((x) => { const e = empOf(x[0]); return [x[1], fm(x[0]), fm(e.formula), String(e.d), m2(mm(e.formula)), m2(mm(x[0]))]; });
  const ex6a = (() => {
    const emp = 'CH2', Me = mm(emp), M = 70.14, nn = M / Me;
    return { t: 'example', title: 'From molar mass to molecular formula', problem: 'A hydrocarbon has the empirical formula ' + g(fm(emp)) + ' and a molar mass of ' + g('70.14') + ' g/mol. What is its molecular formula?',
      steps: [step('Empirical formula mass', fm(emp) + ': 12.01 + 2(1.01) = ' + k(m2(Me)) + ' g/mol'), step('n = molar mass ÷ empirical mass', M + ' ÷ ' + m2(Me) + ' = ' + n(nn.toFixed(2)) + ' → n = ' + n(Math.round(nn)), 'n must come out (nearly) a whole number.'),
        step('Multiply every subscript by n', Math.round(nn) + ' × ' + fm(emp) + ' = ' + f(fm('C' + Math.round(nn) + 'H' + 2 * Math.round(nn))))],
      answer: fm('C' + Math.round(nn) + 'H' + 2 * Math.round(nn)) + '.' };
  })();
  const ex6b = (() => {
    const items = [{ el: 'C', grams: 54.5 }, { el: 'H', grams: 9.15 }, { el: 'O', grams: 36.3 }], r = CH.empirical(items), emp = CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] }))), Me = mm(emp), M = 88.11, nn = Math.round(M / Me);
    const mol = CH.formulaString(items.map((it, i) => ({ el: it.el, n: r.final[i] * nn })));
    return { t: 'example', title: 'Percent composition all the way to the molecular formula', problem: 'A compound is ' + g('54.5%') + ' C, ' + g('9.15%') + ' H and ' + g('36.3%') + ' O, with a molar mass of ' + g('88.11') + ' g/mol. Find the molecular formula.',
      steps: [step('Empirical formula', items.map((it, i) => it.grams + ' g ÷ ' + m2(EL[it.el].mass) + ' = ' + r.moles[i].toFixed(3) + ' mol').join('<br>') + '<br>÷ smallest: ' + r.ratios.map((x) => x.toFixed(2)).join(' : ') + ' → ' + r.final.join(' : ') + ' → ' + f(fm(emp)), 'Each ratio is within 0.1 of a whole number, so no multiplier is needed.'),
        step('Empirical mass', fm(emp) + ' = ' + k(m2(Me)) + ' g/mol'), step('n', M + ' ÷ ' + m2(Me) + ' = ' + n((M / Me).toFixed(2)) + ' → ' + n(nn)), step('Molecular formula', nn + ' × ' + fm(emp) + ' = ' + f(fm(mol)))],
      answer: fm(mol) + ' (molar mass ' + m2(mm(mol)) + ' g/mol).' };
  })();
  const exH1 = (() => {
    const r = CH.hydrate({ salt: 'MgSO4', mHyd: 3.00, mAnh: 1.47 });
    return { t: 'example', title: 'Finding x in a hydrate', problem: 'A ' + g('3.00') + ' g sample of ' + fm('MgSO4') + '·xH₂O is heated until all the water is gone, leaving ' + g('1.47') + ' g of ' + fm('MgSO4') + '. Find x and name the hydrate.',
      steps: [step('Mass of water lost', '3.00 − 1.47 = ' + n(r.mW.toFixed(2)) + ' g of water'), step('Moles of each', 'H₂O: ' + r.mW.toFixed(2) + ' ÷ ' + m2(r.Mw) + ' = ' + r.nW.toFixed(4) + ' mol<br>' + fm('MgSO4') + ': 1.47 ÷ ' + m2(r.Ms) + ' = ' + r.nS.toFixed(5) + ' mol'),
        step('Ratio water : salt', r.nW.toFixed(4) + ' ÷ ' + r.nS.toFixed(5) + ' = ' + n(r.xRaw.toFixed(2)) + ' → x = ' + f(r.x), 'Same method as an empirical formula: divide by the smaller number of moles.'), step('Formula and name', fm(r.formula.replace('·', '·')) + ', ' + r.name)],
      answer: fm(r.formula) + ' (' + r.name + ').' };
  })();
  const exH2 = (() => {
    const Fm = 'CoCl2', x = 6, Ma = mm(Fm), Mw = mm('H2O'), p = x * Mw / (Ma + x * Mw) * 100;
    return { t: 'example', title: 'Naming a hydrate and its percent water', problem: 'Name ' + g(fm('CoCl2·6H2O')) + ' and find its percent water.',
      steps: [step('Name', 'Name of the salt (' + nameOf(Fm) + ') + a Greek prefix for the water (6 = hexa) + "hydrate": <b>' + CH.hydrateName(Fm, x) + '</b>.'), step('Percent water', '6 × ' + m2(Mw) + ' = ' + m2(x * Mw) + ' g; total = ' + m2(Ma) + ' + ' + m2(x * Mw) + ' = ' + m2(Ma + x * Mw) + ' g/mol<br>' + m2(x * Mw) + ' ÷ ' + m2(Ma + x * Mw) + ' × 100 = ' + f(p.toFixed(1) + '%'))],
      answer: CH.hydrateName(Fm, x) + '; ' + p.toFixed(1) + '% water.' };
  })();
  const topic6 = {
    id: 'u6-molecular', title: 'Molecular formulas', summary: 'Molecular formula = n × empirical formula. Plus hydrates as a Go deeper extra.',
    sections: [
      { title: 'Learn it', blocks: [
        'The <b>empirical formula</b> is the simplest ratio; the <b>molecular formula</b> is the real number of atoms in one molecule. The molecular formula is a whole-number multiple of the empirical formula.',
        { t: 'rule', title: 'The link', html: eq('molecular formula = <b>n</b> × empirical formula &nbsp;&nbsp; where &nbsp; <b>n</b> = ' + frac('molar mass of the compound', 'empirical formula mass')) },
        { t: 'diagram', caption: 'Glucose is six copies of its empirical formula CH₂O. Multiply every subscript by n.', svg: () => unitsDiagram('CH2O', 6, 'C6H12O6') },
        { t: 'key', items: ['<b>n = (molar mass of the compound) ÷ (empirical formula mass)</b>, and n is a whole number.', 'Multiply <b>every</b> subscript in the empirical formula by n.', 'Different compounds can share an empirical formula (for example, ethene and propene are both CH₂ units), so percent composition alone cannot give the molecular formula. You need the molar mass.', 'If n = 1, the empirical and molecular formulas are the same (water is H₂O both ways).'] },
        { t: 'table', caption: 'Empirical versus molecular (computed)', head: ['Name', 'Molecular', 'Empirical', 'n', 'Empirical mass (g/mol)', 'Molar mass (g/mol)'], rows: molTable }
      ] },
      { title: 'Worked examples', blocks: [ex6a, ex6b,
        { t: 'warn', items: ['Divide the molar mass by the EMPIRICAL mass, not by the sum of the percents or the molecular mass.', 'If n is not close to a whole number (say 2.5), you probably have an arithmetic slip or an empirical formula that still needs a multiplier.'] }] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'How many empirical units?', desc: 'Pick a compound; the lab measures its molar mass. Slide n until n × (empirical mass) matches the measured molar mass.', build: molecWidget,
          states: [{ name: 'glucose n=6', set(r) { setv(r, 'f6', 'C6H12O6'); setv(r, 'n6', '6'); } }, { name: 'glucose n=2 (wrong)', set(r) { setv(r, 'f6', 'C6H12O6'); setv(r, 'n6', '2'); } }, { name: 'butane n=2', set(r) { setv(r, 'f6', 'C4H10'); setv(r, 'n6', '2'); } },
            { name: 'octane n=10', set(r) { setv(r, 'f6', 'C8H18'); setv(r, 'n6', '10'); } }, { name: 'S8', set(r) { setv(r, 'f6', 'S8'); setv(r, 'n6', '8'); } }, { name: 'water peroxide n=1', set(r) { setv(r, 'f6', 'H2O2'); setv(r, 'n6', '1'); } }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'The empirical formula is ' + fm('CH2') + ' and the molar mass is 56.1 g/mol. What is the molecular formula?', choices: [fm('C2H4'), fm('C3H6'), fm('C4H8'), fm('C5H10')], answer: 2, why: 'CH₂ = 14.03 g/mol; 56.1 ÷ 14.03 = 4.0, so C₄H₈.' },
        { t: 'check', q: 'Which pair of compounds shares the same empirical formula?', choices: [fm('C2H4') + ' and ' + fm('C3H6'), fm('H2O') + ' and ' + fm('H2O2'), fm('CO') + ' and ' + fm('CO2'), fm('C2H6') + ' and ' + fm('C2H4')], answer: 0, why: 'Both reduce to CH₂. (H₂O₂ reduces to HO, and C₂H₆ to CH₃.)' },
        { t: 'check', q: 'The molecular formula of a compound is ' + fm('C6H6') + '. What is its empirical formula?', choices: [fm('C3H3'), fm('CH'), fm('C2H2'), fm('C6H6')], answer: 1, why: 'Divide every subscript by the largest common factor, 6: CH.' },
        { t: 'drill', title: 'Molecular formula from empirical formula and molar mass', make: (R) => {
          const [emp, nn] = [R.pick(['CH2', 'CH', 'CH3', 'C2H5', 'CH2O', 'NO2', 'P2O5', 'C3H4', 'HO', 'C2H3O']), R.int(2, 6)], P = parse(emp), Me = mm(emp), M = Me * nn, mol = CH.formulaString(P.order.map((e) => ({ el: e, n: P.counts[e] * nn })));
          return { q: 'The empirical formula of a compound is ' + fm(emp) + ' and its molar mass is ' + M.toFixed(1) + ' g/mol. What is n?', ans: nn, unit: '(a whole number)', tol: 0.001, hint: 'n = molar mass ÷ empirical formula mass.',
            show: 'Empirical mass = ' + m2(Me) + ' g/mol. n = ' + M.toFixed(1) + ' ÷ ' + m2(Me) + ' = ' + f((M / Me).toFixed(2)) + ' → ' + nn + '. Molecular formula: ' + fm(mol) + '.' };
        } }
      ] },
      { title: 'Go deeper: hydrates', blocks: [
        'A <b>hydrate</b> is an ionic compound whose crystals trap a fixed number of water molecules. <b>Heating drives the water off</b> and leaves the <b>anhydrous</b> (water-free) salt.',
        { t: 'diagram', caption: 'Heat a hydrate: the water leaves and the mass drops. The lost mass is the water.', svg: hydrateDiagram },
        { t: 'key', title: 'Hydrate facts', items: ['Formula: salt·xH₂O. Name: the salt\'s name + Greek prefix (1 mono, 2 di, 3 tri, 4 tetra, 5 penta, 6 hexa, 7 hepta, 8 octa, 9 nona, 10 deca) + "hydrate".', 'Finding x: mass of water lost → moles of water; mass of anhydrous salt → moles of salt; x = moles water ÷ moles salt (round to a whole number).', 'Percent water = (x × molar mass of H₂O) ÷ (molar mass of the whole hydrate) × 100.'] },
        exH1, exH2,
        { t: 'check', q: 'What is the name of ' + fm('CuSO4·5H2O') + '?', choices: ['copper(II) sulfate pentahydrate', 'copper(II) sulfate pentoxide', 'copper sulfate five water', 'copper(I) sulfate pentahydrate'], answer: 0, why: 'Salt name (with the Roman numeral for Cu²⁺), then penta + hydrate.' },
        { t: 'drill', title: 'Find x in a hydrate', make: (R) => {
          for (let t = 0; t < 60; t++) {
            const [salt, x] = R.pick(POOL.hydrates), Ma = mm(salt), Mw = mm('H2O'), mH = R.num(2, 9, 3), mAnh = MG.round(mH * Ma / (Ma + x * Mw), 3), res = CH.hydrate({ salt, mHyd: mH, mAnh });
            if (!res.ok || res.x !== x) continue;
            return { q: 'A ' + F(mH, 3) + ' g sample of the hydrate ' + fm(salt) + '·xH₂O is heated until constant mass. ' + F(mAnh, 3) + ' g of anhydrous ' + fm(salt) + ' remains. What is x?', ans: x, unit: '(a whole number)', tol: 0.001, hint: 'Water lost = hydrate − anhydrous. Moles of water ÷ moles of salt.',
              show: 'Water lost = ' + F(mH, 3) + ' − ' + F(mAnh, 3) + ' = ' + res.mW.toFixed(2) + ' g → ' + res.nW.toFixed(4) + ' mol. Salt: ' + F(mAnh, 3) + ' ÷ ' + m2(Ma) + ' = ' + res.nS.toFixed(5) + ' mol. Ratio ' + res.xRaw.toFixed(2) + ' → x = ' + f(x) + ': ' + fm(res.formula) + '.' };
          }
          return { q: 'Find x if CuSO4·xH2O loses 36.1% of its mass on heating (x is a whole number).', ans: 5, show: '5' };
        } }
      ] }
    ]
  };

  /* ---- topic 7: combined problems ---- */
  const ex7a = (() => {
    const Fm = 'Al2(SO4)3', mass = 25.0, M = mm(Fm), mol = mass / M, at = mol * 12 * NA, pl = plan(Fm, 'g', 'atoms', 'O'), ev = evalPlan(pl, mass, 3);
    return { t: 'example', title: 'Atoms of one element in a mass of compound', problem: 'How many oxygen atoms are in ' + g('25.0') + ' g of aluminum sulfate, ' + fm(Fm) + '?',
      steps: [step('Estimate first', 'The molar mass is about 342 g/mol, so 25 g is about 0.07 mol, which is less than 0.1 mol. Each formula unit holds 12 O, so about 0.9 mol of O atoms, or about 5 × 10²³ atoms.', 'Estimating catches a flipped fraction before you commit to an answer.'),
        step('Plan', 'g ' + fm(Fm) + ' → mol ' + fm(Fm) + ' → formula units → O atoms (the 12 comes from 4 × 3).'),
        step('Chain', chainHtml('25.0', pl.U.g, pl.facts, { result: F(ev.value, 3) + ' O atoms' }), 'Molar mass ' + pl.Ms + ' g/mol; ' + (mass / M).toFixed(4) + ' mol; ' + F(mol * NA, 4) + ' formula units.'),
        step('Check units and size', 'Only "atoms O" is left, and the answer matches the estimate (about 5 × 10²³).')],
      answer: F(at, 3) + ' oxygen atoms.' };
  })();
  const ex7b = (() => {
    const mol = 4.0, mS = mol * 1 * EL.S.mass;
    return { t: 'example', title: 'Mass of one element in moles of compound', problem: 'What mass of sulfur is in ' + g('4.0') + ' mol of sulfuric acid, ' + fm('H2SO4') + '?',
      steps: [step('Moles of S', g('4.0') + ' mol ' + fm('H2SO4') + ' × ' + n('1 mol S / 1 mol ' + fm('H2SO4')) + ' = ' + n('4.0 mol S'), 'The subscript of S is 1.'), step('Grams of S', '4.0 mol S × ' + k(m2(EL.S.mass)) + ' g/mol = ' + f(F(mS, 2) + ' g'), 'Use the molar mass of SULFUR (the atom), not of H₂SO₄. 2 sig figs because 4.0 has 2.')],
      answer: F(mS, 2) + ' g of sulfur.' };
  })();
  const ex7c = (() => {
    const Fm = 'Ca3(PO4)2', N = 2.50e22, molP = N / NA, molC = molP / 2, M = mm(Fm), gr = molC * M;
    return { t: 'example', title: 'Working backwards from atoms to grams (stretch)', problem: 'What mass of calcium phosphate, ' + fm(Fm) + ', contains ' + g('2.50 × 10²²') + ' phosphorus atoms?',
      steps: [step('Atoms → moles of P', F(N, 3) + ' ÷ ' + NAs + ' = ' + n(molP.toFixed(5)) + ' mol P'), step('Moles of P → moles of compound', 'Each formula unit has ' + n(2) + ' P: ' + molP.toFixed(5) + ' ÷ 2 = ' + n(molC.toFixed(5)) + ' mol ' + fm(Fm), 'Divide, because there are fewer formula units than P atoms.'),
        step('Moles → grams', molC.toFixed(5) + ' mol × ' + k(m2(M)) + ' g/mol = ' + f(F(gr, 3) + ' g'))],
      answer: F(gr, 3) + ' g of ' + fm(Fm) + '.' };
  })();
  const ex7d = (() => {
    const cands = [['1.0 g of H₂', 1.0, 'H2', 2], ['18 g of H₂O', 18, 'H2O', 2], ['17 g of NH₃', 17, 'NH3', 3], ['16 g of CH₄', 16, 'CH4', 4]].map((c) => ({ lab: c[0], mol: c[1] / mm(c[2]) * c[3] }));
    return { t: 'example', title: 'Multiple choice: estimate and compare', problem: 'Which sample contains the most hydrogen atoms? (A) 1.0 g H₂ &nbsp; (B) 18 g H₂O &nbsp; (C) 17 g NH₃ &nbsp; (D) 16 g CH₄',
      steps: [step('Do not calculate four chains', 'Compare moles of H atoms: (grams ÷ molar mass) × (H per molecule). The masses are close to the molar masses, so each is about 1 mol of molecules.', 'Round the molar masses: H₂ 2, H₂O 18, NH₃ 17, CH₄ 16.'), step('Moles of H atoms', cands.map((c) => c.lab + ': ' + c.mol.toFixed(2) + ' mol H').join('<br>')), step('Pick the biggest', 'CH₄ has 4 H per molecule at about 1 mol of molecules, so (D). Answer choices are usually designed so a quick estimate is enough.')],
      answer: '(D) 16 g of CH₄ (about ' + cands[3].mol.toFixed(2) + ' mol of H atoms).' };
  })();
  function chainChoice(R) {
    for (let tries = 0; tries < 40; tries++) {
      const [Fm, el] = R.pick(POOL.insideCompound.filter((p) => { const P = parse(p[0]); return P.ok && P.order.length > 1 && P.counts[p[1]] >= 2; })), val = R.num(2, 90, 3), pl = plan(Fm, 'g', 'atoms', el), ft = pl.facts;
      const right = chainHtml(String(val), pl.U.g, ft, { result: '? ' + pl.U.atoms });
      const noSub = chainHtml(String(val), pl.U.g, [ft[0], ft[1], { n: 1, d: 1, tv: '1', tu: pl.U.atoms, bv: '1', bu: pl.U.part, sf: 99, says: '', kind: 'n' }], { result: '? atoms' });
      const flip = chainHtml(String(val), pl.U.g, [{ tv: pl.Ms, tu: pl.U.g, bv: '1', bu: pl.U.mol, kind: 'k' }, ft[1], ft[2]], { cancel: false, result: '? ' + pl.U.atoms });
      const lit = chainHtml(String(val), pl.U.g, [{ tv: '1', tu: pl.U.mol, bv: '22.4', bu: pl.U.L, kind: 'k' }, ft[1], ft[2]], { cancel: false, result: '? ' + pl.U.atoms });
      const ch = R.shuffle([{ h: right, ok: true }, { h: noSub, ok: false }, { h: flip, ok: false }, { h: lit, ok: false }]);
      return { q: 'Which setup gives the number of <b>' + el + ' atoms</b> in ' + F(val, 3) + ' g of ' + fm(Fm) + '? (Cancel units, then check the final unit.)', choices: ch.map((c) => c.h), ans: ch.findIndex((c) => c.ok),
        show: 'The correct chain is: ' + right + 'Wrong ones either leave the units uncancelled (a flipped molar mass, or 22.4 L/mol, which applies only to gases), or stop at ' + CH.particleWord(pl.P) + ' instead of ' + el + ' atoms because the subscript (' + pl.sub + ' ' + el + ' per ' + CH.particleSingular(pl.word) + ') is missing.' };
    }
  }
  const combo = (R) => {
    const kind = R.int(1, 3);
    for (let tries = 0; tries < 60; tries++) {
      const [Fm, el] = R.pick(POOL.insideCompound.filter((p) => { const P = parse(p[0]); return P.ok && P.order.length > 1 && P.counts[p[1]]; })), P = parse(Fm), sub = P.counts[el];
      if (kind === 1) { const val = R.num(5, 90, 3), pl = plan(Fm, 'g', 'atoms', el), ev = evalPlan(pl, val, 3), ans = MG.round(ev.value, ev.sf);
        return { q: 'How many ' + el + ' atoms are in ' + F(val, 3) + ' g of ' + fm(Fm) + '?', ans, unit: 'atoms', hint: 'g → mol of compound → formula units → atoms of ' + el + ' (× ' + sub + ').', show: solveHtml(Fm, 'g', 'atoms', F(val, 3), val, 3, el) }; }
      if (kind === 2) { const mol = R.num(0.5, 8, 3), ans = mol * sub * EL[el].mass;
        return { q: 'What mass of ' + EL[el].name.toLowerCase() + ' is in ' + F(mol, 3) + ' mol of ' + fm(Fm) + '?', ans: MG.round(ans, 3), unit: 'g', hint: 'Moles of ' + el + ' = moles of compound × ' + sub + ', then × the molar mass of ' + el + '.',
          show: F(mol, 3) + ' mol × ' + n(sub) + ' = ' + F(mol * sub, 3) + ' mol ' + el + '<br>' + F(mol * sub, 3) + ' mol × ' + k(m2(EL[el].mass)) + ' g/mol = ' + f(F(ans, 3) + ' g') }; }
      const N = valPart(R, 22, 24), pl = plan(Fm, 'atoms', 'g', el), ev = evalPlan(pl, N, 3), ans = MG.round(ev.value, ev.sf);
      return { q: 'What mass of ' + fm(Fm) + ' contains ' + F(N, 3) + ' ' + el + ' atoms?', ans, unit: 'g', hint: 'Atoms → moles of atoms → ÷ ' + sub + ' → moles of compound → grams.', show: solveHtml(Fm, 'atoms', 'g', F(N, 3), N, 3, el) };
    }
  };
  const topic7 = {
    id: 'u6-combined', title: 'Putting the mole to work', summary: 'Multi-step problems, estimating first, and a chain-building drill set.',
    sections: [
      { title: 'Learn it', blocks: [
        'Real test questions mix steps: you start with grams of a <i>compound</i> and are asked about atoms of one <i>element</i>. The plan is always the same: <b>get to moles of the compound, use the subscript, then go to the unit asked.</b>',
        { t: 'diagram', caption: 'The generic plan for a combined problem. The subscript is the bridge from compound to part.', svg: strategyDiagram },
        { t: 'key', items: ['Compound → element: <b>moles of element = moles of compound × subscript</b>. Element → compound: divide by the subscript.', 'Molar mass of the <b>compound</b> goes with grams of the compound; the molar mass of the <b>element</b> goes with grams of the element.', 'Write units on every number. Units must cancel and the last unit must be the one asked for.', 'Keep unrounded values until the end; give the answer with the fewest sig figs in the data.'] },
        { t: 'tip', title: 'Multiple-choice strategy', items: ['<b>Estimate first.</b> Round molar masses (H₂O ≈ 18, CO₂ ≈ 44) and powers of ten; you often only need the order of magnitude to eliminate choices.', '<b>Check units.</b> Wrong choices often come from a flipped fraction or a missing subscript.', '<b>Size check:</b> grams of an element in a compound must be less than the grams of the compound; atoms of one element are a multiple of the number of molecules.', 'Look for the answer that is a power of ten off (a forgotten N<sub>A</sub>) or twice/half (a missed subscript).'] }
      ] },
      { title: 'Worked examples', blocks: [ex7a, ex7b, ex7c, ex7d] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'How many moles of oxygen atoms are in 2.0 mol of ' + fm('Ca(NO3)2') + '?', choices: ['2.0', '4.0', '6.0', '12'], answer: 3, why: 'Ca(NO₃)₂ has 2 × 3 = 6 O per formula unit, so 2.0 × 6 = 12 mol of O atoms.' },
        { t: 'check', q: 'Which has more atoms: 10 g of ' + fm('Ne') + ' or 10 g of ' + fm('Ar') + '?', choices: ['10 g of Ne: more moles because Ne is lighter', '10 g of Ar', 'They have the same number', 'Cannot be determined'], answer: 0, why: 'Same mass, but Ne has the smaller molar mass (20.18 vs 39.95 g/mol), so it has more moles and so more atoms.' },
        { t: 'check', q: 'You need grams of nitrogen in 3.0 mol of ' + fm('(NH4)2SO4') + '. The best first step is:', choices: ['3.0 × 132.17 g/mol', '3.0 mol × 2 mol N/mol, then × 14.01 g/mol', '3.0 × 14.01 g/mol', '3.0 ÷ 22.4'], answer: 1, why: 'The subscript outside the parentheses gives 2 N per formula unit; then use the molar mass of nitrogen.' },
        { t: 'drill', title: 'Chain-building: pick the correct setup', make: (R) => chainChoice(R) },
        { t: 'drill', title: 'Combined problems', make: (R) => combo(R) },
        { t: 'drill', title: 'Combined problems (more)', make: (R) => combo(R) }
      ] }
    ]
  };

  /* ================= REGISTER ================= */
  MG.registerUnit({
    id: 'u6', num: 6, short: 'The mole', title: 'The Mole and Molar Quantities', color: '#2f8a3a',
    tagline: 'Count atoms by weighing them: moles, molar mass, conversions, percent composition and formulas.',
    skills: ['Explain what a mole is and use Avogadro\'s number (' + NAs + ') to count atoms, molecules and formula units.', 'Find the molar mass of any formula, including parentheses and hydrates.',
      'Convert among grams, moles, particles and liters of gas at STP with dimensional analysis and correct sig figs.', 'Calculate the percent composition of a compound and use it to compare substances.',
      'Find empirical formulas from percents or masses, and molecular formulas from molar mass.', 'Solve multi-step mole problems, including atoms or grams of one element inside a compound.', '(Extra) Find the formula of a hydrate from the mass lost on heating.'],
    topics: [topic1, topic2, topic3, topic4, topic5, topic6, topic7]
  });
})();
