/* unit7.js: Unit 7, Stoichiometry, limiting reactants and yield.
 * Every number in a worked example is computed here from MG.molarMass (2 decimals); nothing is typed in by hand.
 * Rounding rule used throughout: carry extra digits through every step, round only the final answer to the sig figs of the data. */
(function () {
  'use strict';
  const { h, ctl, fm, g, f, k, n, cx, frac, eq } = MG;
  const NAV = 6.022e23, VSTP = 22.4;

  /* ---------------- number helpers ---------------- */
  const M = (fo) => +MG.molarMass(fo).toFixed(2);          // molar mass, 2 decimals
  const mmS = (fo) => M(fo).toFixed(2);
  const F = (x, s) => MG.fmt(x, s || 3);                    // final-answer style (html)
  const T = (x, s) => MG.fmtText(x, s || 3);                // plain text
  const X = (x) => MG.fmt(x, 5);                            // intermediate value, extra digits kept
  const pretty = (v) => String(parseFloat(Number(v).toPrecision(3)));
  const sciH = MG.sci(6.022, 23);

  /* ---------------- reaction library (every equation is checked for balance when the page loads) ---------------- */
  const GASES = ['H2', 'O2', 'N2', 'CO2', 'CH4', 'C3H8', 'C2H6', 'Cl2', 'NH3', 'CO', 'SO2'];
  function rxn(str) {
    const parts = str.split('->').map((s) => s.trim());
    const side = (s, sd) => s.split(' + ').map((t) => { const m = /^(\d*)\s*(\S+)$/.exec(t.trim()); return { c: m[1] ? +m[1] : 1, f: m[2], side: sd, gas: GASES.indexOf(m[2]) >= 0 }; });
    const sp = side(parts[0], 'r').concat(side(parts[1], 'p'));
    const tot = (sd) => { const t = {}; sp.filter((s) => s.side === sd).forEach((s) => { const c = MG.chem.parseFormula(s.f).counts; for (const e in c) t[e] = (t[e] || 0) + c[e] * s.c; }); return t; };
    const L = tot('r'), Rr = tot('p');
    Object.keys(L).concat(Object.keys(Rr)).forEach((e) => { if (L[e] !== Rr[e]) throw new Error('Unit 7: equation not balanced: ' + str); });
    return { str, sp, r: sp.filter((s) => s.side === 'r'), p: sp.filter((s) => s.side === 'p') };
  }
  const RX = {
    haber: rxn('N2 + 3 H2 -> 2 NH3'),
    thermite: rxn('2 Al + 3 CuCl2 -> 2 AlCl3 + 3 Cu'),
    propane: rxn('C3H8 + 5 O2 -> 3 CO2 + 4 H2O'),
    chlorate: rxn('2 KClO3 -> 2 KCl + 3 O2'),
    pbki: rxn('Pb(NO3)2 + 2 KI -> PbI2 + 2 KNO3'),
    water: rxn('2 H2 + O2 -> 2 H2O'),
    mgacid: rxn('Mg + 2 HCl -> MgCl2 + H2'),
    znacid: rxn('Zn + 2 HCl -> ZnCl2 + H2'),
    alacid: rxn('2 Al + 6 HCl -> 2 AlCl3 + 3 H2'),
    ethane: rxn('2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O'),
    methane: rxn('CH4 + 2 O2 -> CO2 + 2 H2O'),
    rust: rxn('4 Fe + 3 O2 -> 2 Fe2O3'),
    iron: rxn('Fe2O3 + 3 CO -> 2 Fe + 3 CO2'),
    bacl: rxn('BaCl2 + Na2SO4 -> BaSO4 + 2 NaCl'),
    cacl: rxn('CaCl2 + Na2CO3 -> CaCO3 + 2 NaCl'),
    mgo: rxn('2 Mg + O2 -> 2 MgO'),
    neut: rxn('2 NaOH + H2SO4 -> Na2SO4 + 2 H2O'),
    agcl: rxn('3 AgNO3 + AlCl3 -> 3 AgCl + Al(NO3)3')
  };
  const RXL = Object.keys(RX).map((id) => RX[id]);
  const TWO = RXL.filter((r) => r.r.length === 2);
  const co = (rx, fo) => rx.sp.find((s) => s.f === fo).c;
  const isGas = (rx, fo) => rx.sp.find((s) => s.f === fo).gas;
  const eqT = (rx) => rx.r.map((s) => (s.c > 1 ? s.c + ' ' : '') + fm(s.f)).join(' + ') + ' → ' + rx.p.map((s) => (s.c > 1 ? s.c + ' ' : '') + fm(s.f)).join(' + ');
  const eqPlain = (rx) => { const t = (s) => (s.c > 1 ? s.c + ' ' : '') + MG.chem.fmtFormulaText(s.f); return rx.r.map(t).join(' + ') + ' → ' + rx.p.map(t).join(' + '); };
  const eqBlank = (rx) => rx.r.map((s) => '1'.replace('1', s.c) + ' ' + fm(s.f)).join(' + ') + ' → ' + rx.p.map((s) => s.c + ' ' + fm(s.f)).join(' + ');  // every coefficient shown, even 1

  /* ---------------- dimensional-analysis chains ---------------- */
  const unitLab = (fo, u) => (u === 'g' ? 'g ' : u === 'mol' ? 'mol ' : u === 'L' ? 'L ' : 'particles ') + fm(fo);
  function chain(startHtml, startUnit, factors, result) {
    let s = startHtml + ' ' + cx(startUnit);
    factors.forEach((fa, i) => { const last = i === factors.length - 1; s += ' × ' + frac(fa.nv + ' ' + (last ? fa.nu : cx(fa.nu)), fa.dv + ' ' + cx(fa.du)); });
    return s + ' = ' + result;
  }
  /* amount of A (in unit au: g, mol, L, p) -> amount of B (unit bu) with the balanced equation */
  function route(rx, A, amt, au, B, bu, sf) {
    sf = sf || 3;
    const ca = co(rx, A), cb = co(rx, B), fac = [], one = k('1');
    let molA = amt;
    if (au === 'g') { molA = amt / M(A); fac.push({ nv: one, nu: unitLab(A, 'mol'), dv: k(mmS(A)), du: unitLab(A, 'g') }); }
    else if (au === 'L') { molA = amt / VSTP; fac.push({ nv: one, nu: unitLab(A, 'mol'), dv: k('22.4'), du: unitLab(A, 'L') }); }
    else if (au === 'p') { molA = amt / NAV; fac.push({ nv: one, nu: unitLab(A, 'mol'), dv: k(sciH), du: unitLab(A, 'p') }); }
    const molB = molA * cb / ca;
    fac.push({ nv: n(cb), nu: unitLab(B, 'mol'), dv: n(ca), du: unitLab(A, 'mol') });
    let val = molB;
    if (bu === 'g') { val = molB * M(B); fac.push({ nv: k(mmS(B)), nu: unitLab(B, 'g'), dv: one, du: unitLab(B, 'mol') }); }
    else if (bu === 'L') { val = molB * VSTP; fac.push({ nv: k('22.4'), nu: unitLab(B, 'L'), dv: one, du: unitLab(B, 'mol') }); }
    else if (bu === 'p') { val = molB * NAV; fac.push({ nv: k(sciH), nu: unitLab(B, 'p'), dv: one, du: unitLab(B, 'mol') }); }
    return { molA, molB, val, html: chain(g(F(amt, sf)), unitLab(A, au), fac, f(F(val, sf) + ' ' + unitLab(B, bu))) };
  }

  /* ---------------- the full limiting / theoretical / excess / percent-yield calculation ---------------- */
  function full(rx, A, mA, B, mB, P) {
    const nA = mA / M(A), nB = mB / M(B), cA = co(rx, A), cB = co(rx, B), cP = co(rx, P);
    const yA = nA * cP / cA, yB = nB * cP / cB;                  // mol P each reactant could make
    const limA = yA <= yB, L = limA ? A : B, E = limA ? B : A;
    const nL = limA ? nA : nB, nE = limA ? nB : nA, cL = co(rx, L), cE = co(rx, E);
    const molP = Math.min(yA, yB), theo = molP * M(P);
    const usedE = nL * cE / cL, leftMol = nE - usedE, leftG = leftMol * M(E), usedG = usedE * M(E);
    return { rx, A, B, P, mA, mB, nA, nB, cA, cB, cP, yA, yB, gA: yA * M(P), gB: yB * M(P), L, E, nL, nE, cL, cE, molP, theo, usedE, usedG, leftMol, leftG,
      ratA: nA / cA, ratB: nB / cB, reqE: nL * cE / cL };
  }
  const pctOf = (actual, theo) => actual / theo * 100;

  /* ---------------- worked-example step builders ---------------- */
  function sGiven(rx, A, mA, B, mB, sf) {
    return { h: 'Write the balanced equation and sort the data', html: MG.eq(eqT(rx)) + 'Given: ' + g(F(mA, sf) + ' g ' + fm(A)) + ' and ' + g(F(mB, sf) + ' g ' + fm(B)) + '. Two amounts means a <b>limiting reactant</b> problem.',
      why: 'When two reactant amounts are given, one of them will run out first. You must find it before you can say how much product forms.' };
  }
  function sMoles(r, sf) {
    return { h: 'Convert both masses to moles', html: chain(g(F(r.mA, sf)), 'g ' + fm(r.A), [{ nv: k('1'), nu: 'mol ' + fm(r.A), dv: k(mmS(r.A)), du: 'g ' + fm(r.A) }], f(X(r.nA) + ' mol ' + fm(r.A))) + '<br>' +
      chain(g(F(r.mB, sf)), 'g ' + fm(r.B), [{ nv: k('1'), nu: 'mol ' + fm(r.B), dv: k(mmS(r.B)), du: 'g ' + fm(r.B) }], f(X(r.nB) + ' mol ' + fm(r.B))),
      why: 'The equation compares moles, never grams, so every mass is converted first. Extra digits are kept (not rounded yet).' };
  }
  function sM1(r, sf) {
    const pa = route(r.rx, r.A, r.mA, 'g', r.P, 'g', sf), pb = route(r.rx, r.B, r.mB, 'g', r.P, 'g', sf);
    return { h: 'Method 1: how much product can each reactant make?', html: 'From ' + fm(r.A) + ':<br>' + pa.html + '<br>From ' + fm(r.B) + ':<br>' + pb.html +
      '<br>The <b>smaller</b> amount of product wins: ' + f(fm(r.L) + ' is limiting') + ' (it makes only ' + F(r.theo, sf) + ' g ' + fm(r.P) + ').',
      why: 'Each reactant "promises" some product. The reactant that promises less runs out first and decides the real amount.' };
  }
  function sM2(r) {
    return { h: 'Method 2: divide each mole amount by its coefficient', html: fm(r.A) + ': ' + X(r.nA) + ' mol ÷ ' + n(r.cA) + ' = ' + X(r.ratA) + '<br>' + fm(r.B) + ': ' + X(r.nB) + ' mol ÷ ' + n(r.cB) + ' = ' + X(r.ratB) +
      '<br>The <b>smaller</b> number belongs to the limiting reactant: ' + f(fm(r.L)) + '.',
      why: 'Moles ÷ coefficient tells you how many "batches" of the recipe each reactant can supply. The smaller number is the bottleneck.' };
  }
  function sReq(r, sf) {
    const needB = r.nA * r.cB / r.cA, short = needB > r.nB;
    return { h: 'Method 3: how much ' + fm(r.B) + ' would all of ' + fm(r.A) + ' need?', html: X(r.nA) + ' mol ' + fm(r.A) + ' × ' + frac(n(r.cB) + ' mol ' + fm(r.B), n(r.cA) + ' mol ' + fm(r.A)) + ' = ' + X(needB) + ' mol ' + fm(r.B) + ' needed, and we have ' + X(r.nB) + ' mol.<br>' +
      (short ? fm(r.B) + ' is short, so ' + f(fm(r.B) + ' is limiting') + '.' : fm(r.B) + ' is plentiful, so ' + f(fm(r.A) + ' is limiting') + '.'),
      why: 'If the second reactant is short of what the first one needs, the second runs out first.' };
  }
  function sTheo(r, sf) {
    const rt = route(r.rx, r.L, r.L === r.A ? r.mA : r.mB, 'g', r.P, 'g', sf);
    return { h: 'Theoretical yield from the limiting reactant', html: rt.html, why: 'Only the limiting reactant is used for the product. This is the most product the reaction could possibly make.' };
  }
  function sExcess(r, sf) {
    const mE = r.E === r.A ? r.mA : r.mB;
    return { h: 'Excess reactant left over', html: 'Used: ' + X(r.nL) + ' mol ' + fm(r.L) + ' × ' + frac(n(r.cE) + ' mol ' + fm(r.E), n(r.cL) + ' mol ' + fm(r.L)) + ' = ' + X(r.usedE) + ' mol ' + fm(r.E) + ' = ' + X(r.usedG) + ' g ' + fm(r.E) +
      '<br>Left: ' + g(F(mE, sf) + ' g') + ' − ' + X(r.usedG) + ' g = ' + f(F(r.leftG, sf) + ' g ' + fm(r.E)),
      why: 'Excess left = what you started with − what the limiting reactant used up. Check by subtracting in grams or in moles; the answer is the same.' };
  }
  function sPct(r, actual, sf) {
    return { h: 'Percent yield', html: MG.eq(f('% yield') + ' = ' + frac('actual', 'theoretical') + ' × 100') + MG.eq(frac(g(F(actual, sf) + ' g'), X(r.theo) + ' g') + ' × 100 = ' + f(F(pctOf(actual, r.theo), 3) + ' %')),
      why: 'Actual yield is what you measured. Theoretical yield is the calculated maximum. Both must be in the same unit.' };
  }

  /* ---------------- little drawing helpers ---------------- */
  const tile = (b, x, y, lab, col, w) => b.box(x, y, w || 56, 28, lab, { stroke: col, sw: 2, size: 14 });
  function nice(x) { const p = Math.pow(10, Math.floor(Math.log10(x))); for (const m of [1, 2, 4, 5, 8, 10]) if (m * p >= x) return m * p; return 10 * p; }

  /* clean before/after bar chart (moles). items: [{lab, sub, before, after, col}] */
  function barChart(items, ttl) {
    const W = 640, H = 290, L = 76, R = 620, T = 48, B = 216, nn = items.length;
    const b = SV.make(W, H, { title: ttl || 'Before and after bar chart', desc: 'Moles of each substance before the reaction and after it has gone to completion.' });
    const mx = Math.max.apply(null, items.map((i) => Math.max(i.before, i.after)).concat([1e-9]));
    const top = nice(mx * 1.15), sc = (v) => B - (v / top) * (B - T);
    b.line(L, T - 6, L, B, { stroke: SV.C.ink, sw: 1.5 });
    b.line(L, B, R, B, { stroke: SV.C.ink, sw: 1.5 });
    for (let i = 0; i <= 4; i++) {
      const v = top * i / 4, y = sc(v);
      if (i > 0) b.line(L - 6, y, L - 1, y, { stroke: SV.C.ink, sw: 1.2 });
      b.text(L - 10, y + 4, pretty(v), { size: 12, anchor: 'end', fill: SV.C.muted });
    }
    b.text(16, (T + B) / 2, 'moles', { size: 13, rot: -90, fill: SV.C.muted });
    b.rect(L + 6, 14, 14, 14, { fill: SV.C.panel2, stroke: SV.C.ink, sw: 1.5 });
    b.text(L + 26, 26, 'before', { size: 13, anchor: 'start' });
    b.rect(L + 96, 14, 14, 14, { fill: SV.C.ink, stroke: SV.C.ink, sw: 1.5 });
    b.text(L + 116, 26, 'after (solid)', { size: 13, anchor: 'start' });
    items.forEach((it, j) => {
      const cxx = L + (R - L) * (j + 0.5) / nn, bw = 48;
      [[it.before, cxx - bw - 4, false], [it.after, cxx + 4, true]].forEach((a) => {
        const v = a[0], x = a[1], hh = (v / top) * (B - T);
        if (hh > 0.5) b.rect(x, B - hh - 1.5, bw, hh, { fill: a[2] ? it.col : SV.C.panel2, stroke: it.col, sw: 2 });
        b.text(x + bw / 2, B - hh - 8, pretty(v), { size: 12 });
      });
      b.text(cxx, B + 24, it.lab, { size: 14, weight: 600 });
      b.text(cxx, B + 44, it.sub, { size: 12, fill: SV.C.muted });
    });
    return b.html();
  }

  /* ---------------- diagrams ---------------- */
  function dgRecipe() {
    const b = SV.make(720, 250, { title: 'N2 + 3 H2 to 2 NH3 in particles, moles and grams', desc: 'Particle tiles for the equation with a table of particles, moles and grams below.' });
    const cN = 170, cH = 355, cA = 585, y = 18;
    tile(b, cN - 28, y, 'N_{2}', SV.C.g);
    [0, 1, 2].forEach((i) => tile(b, cH - 92 + i * 64, y, 'H_{2}', SV.C.k));
    [0, 1].forEach((i) => tile(b, cA - 60 + i * 64, y, 'NH_{3}', SV.C.f));
    b.text((cN + 28 + cH - 92) / 2, y + 20, '+', { size: 20 });
    b.line(cH + 100, y + 14, cA - 70, y + 14, { arrow: 'end', sw: 2 });
    const rows = [['Particles', '1 molecule', '3 molecules', '2 molecules'], ['Moles', '1 mol', '3 mol', '2 mol'],
      ['Grams', T(M('N2'), 4) + ' g', T(3 * M('H2'), 3) + ' g', T(2 * M('NH3'), 4) + ' g']];
    rows.forEach((rw, i) => {
      const yy = 96 + i * 36;
      b.text(14, yy, rw[0], { size: 14, anchor: 'start', weight: 700, fill: SV.C.muted });
      [cN, cH, cA].forEach((c, j) => b.text(c, yy, rw[j + 1], { size: 15 }));
    });
    b.text(14, 96 + 3 * 36, 'Ratio', { size: 14, anchor: 'start', weight: 700, fill: SV.C.muted });
    b.text((cN + cA) / 2, 96 + 3 * 36, 'Particles and moles: 1 : 3 : 2', { size: 15, weight: 700, fill: SV.C.f });
    b.text((cN + cA) / 2, 96 + 3 * 36 + 26, 'Grams: ' + T(M('N2'), 4) + ' : ' + T(3 * M('H2'), 3) + ' : ' + T(2 * M('NH3'), 4) + '  (not 1 : 3 : 2)', { size: 15, weight: 700, fill: SV.C.bad });
    return b.html();
  }
  function dgPicker() {
    const b = SV.make(720, 200, { title: 'Reading a mole ratio from coefficients', desc: 'The equation 2 Al + 3 CuCl2 gives 2 AlCl3 + 3 Cu with the coefficients of Al and Cu joined into the ratio 3 mol Cu per 2 mol Al.' });
    const labs = ['2 Al', '3 CuCl_{2}', '2 AlCl_{3}', '3 Cu'], sty = [SV.C.g, SV.C.ink, SV.C.ink, SV.C.f];
    const ws = labs.map((l) => Math.ceil(SV.tw(l, 15, 600) + 22)), plus = 30, arr = 56;
    const total = ws.reduce((a, c) => a + c, 0) + plus * 2 + arr; let x = (720 - total) / 2; const xs = [], y = 24;
    labs.forEach((l, i) => {
      b.box(x, y, ws[i], 36, l, { size: 15, stroke: sty[i], sw: i === 0 || i === 3 ? 3 : 1.5 }); xs.push(x + ws[i] / 2); x += ws[i];
      if (i === 0 || i === 2) { b.text(x + plus / 2, y + 24, '+', { size: 20 }); x += plus; }
      if (i === 1) { b.line(x + 8, y + 18, x + arr - 8, y + 18, { arrow: 'end', sw: 2 }); x += arr; }
    });
    b.path('M' + xs[0] + ' ' + (y + 36) + ' V102 H' + xs[3] + ' V' + (y + 36), { stroke: SV.C.accent, sw: 2.5 });
    b.line((xs[0] + xs[3]) / 2, 102, (xs[0] + xs[3]) / 2, 124, { stroke: SV.C.accent, sw: 2.5 });
    b.text((xs[0] + xs[3]) / 2, 148, 'mole ratio  =  3 mol Cu  /  2 mol Al', { size: 17, weight: 700, fill: SV.C.accent });
    b.text((xs[0] + xs[3]) / 2, 178, 'Use the coefficients in front. Never the subscripts inside a formula.', { size: 14, fill: SV.C.muted });
    return b.html();
  }
  function dgRoad() {
    const b = SV.make(720, 250, { title: 'The stoichiometry road map', desc: 'Grams of A to moles of A to moles of B to grams of B, with the conversion factor on each arrow.' });
    const bw = 100, bh = 60, y = 90, gap = (720 - 28 - 4 * bw) / 3;
    const names = ['grams of A\n(given)', 'moles of A', 'moles of B', 'grams of B\n(wanted)'], cols = [SV.C.g, SV.C.ink, SV.C.ink, SV.C.f];
    const lab = [['÷ molar mass', 'of A'], ['× mole ratio', '(coefficients)'], ['× molar mass', 'of B']], sub = ['g to mol', 'A to B', 'mol to g'];
    names.forEach((nm, i) => b.box(14 + i * (bw + gap), y, bw, bh, nm, { stroke: cols[i], sw: i === 0 || i === 3 ? 3 : 1.5, size: 14 }));
    for (let i = 0; i < 3; i++) {
      const x1 = 14 + i * (bw + gap) + bw, x2 = x1 + gap, mid = (x1 + x2) / 2;
      b.line(x1, y + bh / 2, x2, y + bh / 2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
      b.text(mid, y + bh / 2 - 30, lab[i][0], { size: 12, weight: 700 });
      b.text(mid, y + bh / 2 - 15, lab[i][1], { size: 12, weight: 700 });
      b.text(mid, y + bh / 2 + 22, sub[i], { size: 12, fill: SV.C.muted });
    }
    b.text(360, 205, 'There is no shortcut from grams of A straight to grams of B:', { size: 14, fill: SV.C.muted });
    b.text(360, 227, 'the mole ratio only works on moles.', { size: 14, fill: SV.C.muted });
    return b.html();
  }
  function dgLimiting() {
    const b = SV.make(720, 252, { title: 'Before and after: hydrogen runs out first', desc: 'Before: 3 N2 and 6 H2 particles. After: 4 NH3 particles and 1 N2 left over.' });
    b.rect(20, 34, 300, 150, { fill: 'none', stroke: SV.C.line, sw: 1.5, rx: 8 });
    b.rect(400, 34, 300, 150, { fill: 'none', stroke: SV.C.line, sw: 1.5, rx: 8 });
    b.text(170, 24, 'Before: 3 N_{2} and 6 H_{2}', { size: 14, weight: 700 });
    b.text(550, 24, 'After the reaction stops', { size: 14, weight: 700 });
    [0, 1, 2].forEach((i) => tile(b, 46 + i * 64, 50, 'N_{2}', SV.C.g));
    [0, 1, 2, 3].forEach((i) => tile(b, 46 + i * 64, 94, 'H_{2}', SV.C.k));
    [0, 1].forEach((i) => tile(b, 46 + i * 64, 138, 'H_{2}', SV.C.k));
    b.line(334, 109, 386, 109, { arrow: 'end', sw: 2.5 });
    [0, 1, 2, 3].forEach((i) => tile(b, 426 + i * 64, 50, 'NH_{3}', SV.C.f));
    tile(b, 426, 94, 'N_{2}', SV.C.g);
    b.text(496, 113, '1 N_{2} left over (excess)', { size: 13, anchor: 'start' });
    b.text(360, 214, 'Every 1 N_{2} needs 3 H_{2}. Six H_{2} are enough for only 2 N_{2}, so H_{2} is limiting.', { size: 14, fill: SV.C.muted });
    b.text(360, 236, 'The limiting reactant is used up completely; the excess reactant is what remains.', { size: 14, fill: SV.C.muted });
    return b.html();
  }
  function dgFlow() {
    const b = SV.make(720, 300, { title: 'Flowchart for a full stoichiometry problem', desc: 'Six steps: balance, convert to moles, find the limiting reactant, theoretical yield, excess left, percent yield.' });
    const bw = 200, bh = 74, xs = [20, 260, 500], y1 = 16, y2 = 142;
    const step = (x, y, a, c1, c2, col) => { b.rect(x, y, bw, bh, { fill: SV.C.panel2, stroke: col || SV.C.ink, sw: 2, rx: 8 }); b.text(x + bw / 2, y + 30, a, { size: 15, weight: 700 }); b.text(x + bw / 2, y + 52, c1, { size: 13, fill: SV.C.muted }); };
    step(xs[0], y1, '1  Balance', 'coefficients = mole ratios', SV.C.g);
    step(xs[1], y1, '2  Grams to moles', 'divide by molar mass', SV.C.g);
    step(xs[2], y1, '3  Limiting reactant', 'smaller product (or ratio)', SV.C.k);
    step(xs[2], y2, '4  Theoretical yield', 'mol product, then grams', SV.C.f);
    step(xs[1], y2, '5  Excess left over', 'start − used', SV.C.k);
    step(xs[0], y2, '6  Percent yield', 'actual ÷ theoretical × 100', SV.C.f);
    b.line(xs[0] + bw, y1 + bh / 2, xs[1], y1 + bh / 2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
    b.line(xs[1] + bw, y1 + bh / 2, xs[2], y1 + bh / 2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
    b.line(xs[2] + bw / 2, y1 + bh, xs[2] + bw / 2, y2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
    b.line(xs[2], y2 + bh / 2, xs[1] + bw, y2 + bh / 2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
    b.line(xs[1], y2 + bh / 2, xs[0] + bw, y2 + bh / 2, { arrow: 'end', sw: 2.2, stroke: SV.C.accent });
    b.text(360, 262, 'Moles are the middle of every step. Grams only appear at the start and the end.', { size: 14, fill: SV.C.muted });
    b.text(360, 284, 'Skip steps 5 or 6 only if the question does not ask for them.', { size: 14, fill: SV.C.muted });
    return b.html();
  }
  function dgYield(theo, actual) {
    const b = SV.make(720, 240, { title: 'Percent yield as a bar', desc: 'A long bar is the theoretical yield, the filled part is the actual yield, and three reasons the actual yield falls short.' });
    const x0 = 40, wB = 640, y = 62, hB = 40, pct = actual / theo, xe = x0 + 3 + (wB - 6) * pct;
    b.text(x0, 50, '0 g', { size: 13, anchor: 'start', fill: SV.C.muted });
    b.text(x0 + wB, 50, 'theoretical yield ' + T(theo, 3) + ' g (100 %)', { size: 13, anchor: 'end', fill: SV.C.muted });
    b.rect(x0, y, wB, hB, { fill: SV.C.panel2, stroke: SV.C.ink, sw: 2, rx: 6 });
    b.rect(x0 + 3, y + 3, xe - x0 - 3, hB - 6, { fill: SV.C.f, stroke: SV.C.f, sw: 1, rx: 4 });
    b.text(x0 + 18, y + 26, T(pctOf(actual, theo), 3) + ' %', { size: 16, weight: 700, anchor: 'start', fill: '#ffffff' });
    b.line(xe, y + hB, xe, y + hB + 22, { stroke: SV.C.ink, sw: 1.5 });
    b.text(xe, y + hB + 40, 'actual yield ' + T(actual, 3) + ' g', { size: 14, weight: 700 });
    b.text(360, 156, 'Why the actual yield falls short', { size: 14, weight: 700, fill: SV.C.muted });
    ['Side reactions make\nother products', 'Product lost while\nfiltering or transferring', 'Reaction stops before\nall reactant is used'].forEach((s, i) => b.box(40 + i * 220, 168, 200, 52, s, { size: 13, weight: 500 }));
    return b.html();
  }

  /* ---------------- widgets ---------------- */
  const sel = (root, i) => root.querySelectorAll('select')[i];
  const fire = (el, v, ev) => { el.value = v; el.dispatchEvent(new Event(ev || 'change', { bubbles: true })); };
  const tbl = (head, rows, hlRow) => '<div class="tablewrap"><table class="dt"><thead><tr>' + head.map((x) => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r, i) => '<tr' + (i === hlRow ? ' class="u7-hl"' : '') + '>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  MG.addStyle('.u7-hl td{background:var(--panel2);font-weight:700}.u7-note{margin:.4rem 0;color:var(--ink2);font-size:.92rem}.u7-steps li{margin:.35rem 0}.u7-steps{padding-left:1.2rem}');
  const rxOpts = (list) => list.map((r) => ({ v: String(RXL.indexOf(r)), t: eqPlain(r) }));

  function wRecipe() {
    return { t: 'widget', title: 'Recipe scaler', desc: 'Pick an equation, one substance, and how many moles of it you have. See how much of everything else is involved.',
      build(root) {
        let rx = RXL[0], idx = 0, amt = 2.5;
        const out = h('div'); let spSel;
        const holder = h('div');
        const mkSp = () => { holder.innerHTML = ''; spSel = ctl.select('Substance you know', rx.sp.map((s, i) => ({ v: String(i), t: MG.chem.fmtFormulaText(s.f) + (s.side === 'r' ? ' (reactant)' : ' (product)') })), String(idx), (v) => { idx = +v; draw(); }); holder.appendChild(spSel); };
        const draw = () => {
          if (!(amt > 0)) { out.innerHTML = '<p class="u7-note">Type a positive number of moles.</p>'; return; }
          const s0 = rx.sp[idx], scale = amt / s0.c;
          out.innerHTML = '<p>' + MG.eq(eqT(rx)) + '</p>' + tbl(['Substance', 'Role', 'Coefficient', 'Moles (coefficient × ' + pretty(scale) + ')', 'Grams (moles × molar mass)'],
            rx.sp.map((s) => [fm(s.f), s.side === 'r' ? 'reactant (used)' : 'product (made)', String(s.c), F(s.c * scale, 3) + ' mol', F(s.c * scale * M(s.f), 3) + ' g'])) +
            '<p class="u7-note">Scale factor = ' + F(amt, 3) + ' mol ÷ ' + s0.c + ' = ' + X(scale) + '. Multiply every coefficient by it to get moles. Grams then come from each substance\'s own molar mass, so the grams are <b>not</b> in the coefficient ratio.</p>';
        };
        root.appendChild(ctl.row(ctl.select('Equation', rxOpts(RXL), '0', (v) => { rx = RXL[+v]; idx = 0; mkSp(); draw(); }), holder, ctl.number('Moles', amt, (v) => { amt = v; draw(); }, { min: 0, unit: 'mol' })));
        root.appendChild(out); mkSp(); draw();
      },
      states: [{ name: 'Haber', set(r) { fire(sel(r, 0), '0'); } }, { name: 'Propane', set(r) { fire(sel(r, 0), String(RXL.indexOf(RX.propane))); fire(sel(r, 1), '1'); } }, { name: 'Ethane product', set(r) { fire(sel(r, 0), String(RXL.indexOf(RX.ethane))); fire(sel(r, 1), '3'); } }] };
  }

  function wRoute() {
    return { t: 'widget', title: 'Road-map builder', desc: 'Choose a reaction, the substance you know, how much you have, and what you want. The setup, with canceling units, appears below.',
      build(root) {
        let rx = RXL[1], ia = 0, ib = 2, amt = 12.5, au = 'g', bu = 'g';
        const out = h('div'), holder = h('div');
        const spOpts = () => rx.sp.map((s, i) => ({ v: String(i), t: MG.chem.fmtFormulaText(s.f) }));
        const uOpts = [{ v: 'g', t: 'grams' }, { v: 'mol', t: 'moles' }, { v: 'L', t: 'liters of gas at STP' }, { v: 'p', t: 'particles' }];
        const uName = { g: 'grams', mol: 'moles', L: 'liters at STP', p: 'particles' };
        const draw = () => {
          const A = rx.sp[ia].f, B = rx.sp[ib].f;
          if (A === B) { out.innerHTML = '<p class="u7-note">Choose two different substances.</p>'; return; }
          if (!(amt > 0)) { out.innerHTML = '<p class="u7-note">Type a positive amount.</p>'; return; }
          if ((au === 'L' && !isGas(rx, A)) || (bu === 'L' && !isGas(rx, B))) { out.innerHTML = '<p class="u7-note">Liters at STP only make sense for a gas. ' + (au === 'L' && !isGas(rx, A) ? fm(A) : fm(B)) + ' is not a gas here. Pick grams or moles instead.</p>'; return; }
          const r = route(rx, A, amt, au, B, bu, 3), steps = [];
          if (au !== 'mol') steps.push('Convert ' + uName[au] + ' of ' + fm(A) + ' to moles: ' + X(r.molA) + ' mol ' + fm(A) + '.');
          steps.push('Use the mole ratio ' + n(co(rx, B) + ' mol ' + fm(B)) + ' per ' + n(co(rx, A) + ' mol ' + fm(A)) + ': ' + X(r.molB) + ' mol ' + fm(B) + '.');
          if (bu !== 'mol') steps.push('Convert moles of ' + fm(B) + ' to ' + uName[bu] + ': ' + F(r.val, 3) + '.');
          out.innerHTML = MG.eq(eqT(rx)) + '<ol class="u7-steps">' + steps.map((s) => '<li>' + s + '</li>').join('') + '</ol><p style="overflow-x:auto">' + r.html + '</p><p class="u7-note">Struck-through units cancel. The unit left over is the unit you asked for. Answer to 3 sig figs.</p>';
        };
        const mkSp = () => { holder.innerHTML = ''; holder.appendChild(ctl.row(ctl.select('You know', spOpts(), String(ia), (v) => { ia = +v; draw(); }), ctl.select('You want', spOpts(), String(ib), (v) => { ib = +v; draw(); }))); };
        root.appendChild(ctl.row(ctl.select('Equation', rxOpts(RXL), String(RXL.indexOf(rx)), (v) => { rx = RXL[+v]; ia = 0; ib = rx.sp.length - 1; mkSp(); draw(); })));
        root.appendChild(holder);
        root.appendChild(ctl.row(ctl.number('Amount you have', amt, (v) => { amt = v; draw(); }, { min: 0 }), ctl.select('Given unit', uOpts, 'g', (v) => { au = v; draw(); }), ctl.select('Wanted unit', uOpts, 'g', (v) => { bu = v; draw(); })));
        root.appendChild(out); mkSp(); draw();
      },
      states: [{ name: 'Al to Cu in grams', set(r) { fire(sel(r, 0), String(RXL.indexOf(RX.thermite))); } },
        { name: 'Zn to liters H2', set(r) { fire(sel(r, 0), String(RXL.indexOf(RX.znacid))); fire(sel(r, 1), '0'); fire(sel(r, 2), '3'); fire(sel(r, 4), 'L'); } },
        { name: 'moles to particles', set(r) { fire(sel(r, 0), String(RXL.indexOf(RX.water))); fire(sel(r, 1), '0'); fire(sel(r, 2), '2'); fire(sel(r, 3), 'mol'); fire(sel(r, 4), 'p'); } }] };
  }

  function limHtml(r) {
    const rows = [[fm(r.A), F(r.mA, 3) + ' g', mmS(r.A) + ' g/mol', X(r.nA) + ' mol', r.cA, X(r.ratA), F(r.gA, 3) + ' g ' + fm(r.P)],
      [fm(r.B), F(r.mB, 3) + ' g', mmS(r.B) + ' g/mol', X(r.nB) + ' mol', r.cB, X(r.ratB), F(r.gB, 3) + ' g ' + fm(r.P)]];
    const li = r.L === r.A ? 0 : 1;
    rows[li][0] += ' (limiting)';
    let s = tbl(['Reactant', 'Mass', 'Molar mass', 'Moles', 'Coefficient', 'Moles ÷ coefficient', 'Product it could make'], rows, li);
    s += '<p class="u7-note">The reactant with the <b>smaller</b> "moles ÷ coefficient" (and the smaller possible product) is limiting: <b>' + fm(r.L) + '</b>. Theoretical yield = <b>' + F(r.theo, 3) + ' g ' + fm(r.P) + '</b>. Excess <b>' + fm(r.E) + '</b> left over: ' + F(r.leftG, 3) + ' g (' + F(r.leftMol, 3) + ' mol).</p>';
    const items = [{ lab: MG.chem.fmtFormulaText(r.A), sub: li === 0 ? 'limiting' : 'excess', before: r.nA, after: li === 0 ? 0 : r.leftMol, col: SV.C.g },
      { lab: MG.chem.fmtFormulaText(r.B), sub: li === 1 ? 'limiting' : 'excess', before: r.nB, after: li === 1 ? 0 : r.leftMol, col: SV.C.k },
      { lab: MG.chem.fmtFormulaText(r.P), sub: 'product', before: 0, after: r.molP, col: SV.C.f }];
    items[0].lab = r.A.replace(/(\d+)/g, '_{$1}'); items[1].lab = r.B.replace(/(\d+)/g, '_{$1}'); items[2].lab = r.P.replace(/(\d+)/g, '_{$1}');
    return s + '<div class="dg">' + barChart(items, 'Before and after for ' + eqPlain(r.rx)) + '</div>';
  }
  function wLimiting() {
    return { t: 'widget', title: 'Limiting reactant lab', desc: 'Slide the grams of each reactant. Watch the limiting reactant switch, and see the before/after moles.',
      build(root) {
        let rx = TWO[0], gA = 10, gB = 10, pi = 0;
        const out = h('div'), cr = h('div');
        const draw = () => { const A = rx.r[0].f, B = rx.r[1].f; out.innerHTML = '<p>' + MG.eq(eqT(rx)) + '</p>' + limHtml(full(rx, A, gA, B, gB, rx.p[pi].f)); };
        const build = () => {
          cr.innerHTML = '';
          const A = rx.r[0].f, B = rx.r[1].f, fmtG = (v) => v.toFixed(1) + ' g';
          cr.appendChild(ctl.row(ctl.slider('Grams of ' + fm(A), 1, 60, 0.5, gA, (v) => { gA = v; draw(); }, fmtG), ctl.slider('Grams of ' + fm(B), 1, 60, 0.5, gB, (v) => { gB = v; draw(); }, fmtG)));
          if (rx.p.length > 1) cr.appendChild(ctl.row(ctl.select('Product to track', rx.p.map((s, i) => ({ v: String(i), t: MG.chem.fmtFormulaText(s.f) })), String(pi), (v) => { pi = +v; draw(); })));
        };
        root.appendChild(ctl.row(ctl.select('Reaction', TWO.map((r) => ({ v: String(TWO.indexOf(r)), t: eqPlain(r) })), '0', (v) => { rx = TWO[+v]; pi = 0; build(); draw(); })));
        root.appendChild(cr); root.appendChild(out); build(); draw();
      },
      states: [{ name: 'Default', set(r) { fire(sel(r, 0), '0'); } },
        { name: 'A tiny, B large', set(r) { fire(sel(r, 0), String(TWO.indexOf(RX.water))); const s = r.querySelectorAll('input[type=range]'); fire(s[0], '2', 'input'); fire(s[1], '55', 'input'); } },
        { name: 'A large, B tiny', set(r) { const s = r.querySelectorAll('input[type=range]'); fire(s[0], '58', 'input'); fire(s[1], '3', 'input'); } },
        { name: 'two products', set(r) { fire(sel(r, 0), String(TWO.indexOf(RX.pbki))); } }] };
  }

  function fullHtml(r, actual, sf) {
    sf = sf || 3;
    const li = r.L === r.A ? r.A : r.B;
    const steps = ['Moles: ' + fm(r.A) + ' = ' + X(r.nA) + ' mol, ' + fm(r.B) + ' = ' + X(r.nB) + ' mol.',
      'Limiting reactant (moles ÷ coefficient): ' + fm(r.A) + ' ' + X(r.ratA) + ', ' + fm(r.B) + ' ' + X(r.ratB) + '. The smaller one is limiting: <b>' + fm(li) + '</b>.',
      'Theoretical yield of ' + fm(r.P) + ': ' + X(r.molP) + ' mol × ' + mmS(r.P) + ' g/mol = <b>' + F(r.theo, sf) + ' g</b>.',
      'Excess <b>' + fm(r.E) + '</b>: used ' + X(r.usedG) + ' g, so left over = ' + F(r.E === r.A ? r.mA : r.mB, sf) + ' − ' + X(r.usedG) + ' = <b>' + F(r.leftG, sf) + ' g</b>.'];
    if (actual > 0) steps.push('Percent yield = ' + F(actual, sf) + ' ÷ ' + X(r.theo) + ' × 100 = <b>' + F(pctOf(actual, r.theo), 3) + ' %</b>' + (actual > r.theo ? ' (over 100 %: impossible in a perfect experiment, so the product is probably wet or impure)' : '') + '.');
    else steps.push('Enter an actual yield above to get the percent yield.');
    return '<ol class="u7-steps">' + steps.map((s) => '<li>' + s + '</li>').join('') + '</ol>';
  }
  function wFull() {
    return { t: 'widget', title: 'Full problem solver', desc: 'Choose a reaction and masses, then type the actual yield you collected. All the steps are shown.',
      build(root) {
        let rx = TWO[0], gA = 8.5, gB = 12, pi = 0, act = 4;
        const out = h('div'), holder = h('div');
        const draw = () => {
          if (!(gA > 0 && gB > 0)) { out.innerHTML = '<p class="u7-note">Enter positive masses for both reactants.</p>'; return; }
          const A = rx.r[0].f, B = rx.r[1].f, r = full(rx, A, gA, B, gB, rx.p[pi].f);
          out.innerHTML = '<p>' + MG.eq(eqT(rx)) + '</p>' + fullHtml(r, act, 3);
        };
        const build = () => {
          holder.innerHTML = ''; const A = rx.r[0].f, B = rx.r[1].f;
          holder.appendChild(ctl.row(ctl.number('Mass of ' + fm(A), gA, (v) => { gA = v; draw(); }, { min: 0, unit: 'g' }), ctl.number('Mass of ' + fm(B), gB, (v) => { gB = v; draw(); }, { min: 0, unit: 'g' })));
          holder.appendChild(ctl.row(ctl.select('Product', rx.p.map((s, i) => ({ v: String(i), t: MG.chem.fmtFormulaText(s.f) })), String(pi), (v) => { pi = +v; draw(); }), ctl.number('Actual yield', act, (v) => { act = v; draw(); }, { min: 0, unit: 'g' })));
        };
        root.appendChild(ctl.row(ctl.select('Reaction', TWO.map((r) => ({ v: String(TWO.indexOf(r)), t: eqPlain(r) })), '0', (v) => { rx = TWO[+v]; pi = 0; build(); draw(); })));
        root.appendChild(holder); root.appendChild(out); build(); draw();
      },
      states: [{ name: 'Default', set(r) { fire(sel(r, 0), '0'); } }, { name: 'Precipitation', set(r) { fire(sel(r, 0), String(TWO.indexOf(RX.pbki))); } },
        { name: 'Combustion', set(r) { fire(sel(r, 0), String(TWO.indexOf(RX.methane))); const nn = r.querySelectorAll('input[type=number]'); fire(nn[2], '0', 'input'); } },
        { name: 'Bad input', set(r) { const nn = r.querySelectorAll('input[type=number]'); fire(nn[0], '', 'input'); } }] };
  }

  /* ---------------- practice generators ---------------- */
  const pickRx = (R, list) => R.pick(list || RXL);
  function drMole(R) {
    const rx = pickRx(R), two = R.pickN(rx.sp, 2), a = two[0], b = two[1], amt = R.num(0.5, 9, 3);
    const ans = amt * b.c / a.c;
    return { q: 'Using ' + MG.eq(eqT(rx)) + F(amt, 3) + ' mol of ' + fm(a.f) + (a.side === 'r' ? ' react completely' : ' form') + '. How many moles of ' + fm(b.f) + (b.side === 'r' ? ' are used up?' : ' are formed?'),
      ans, unit: 'mol', hint: 'Mole ratio = ' + b.c + ' mol ' + b.f + ' per ' + a.c + ' mol ' + a.f + ' (coefficients).',
      show: F(amt, 3) + ' mol ' + fm(a.f) + ' × ' + frac(n(b.c) + ' mol ' + fm(b.f), n(a.c) + ' mol ' + fm(a.f)) + ' = ' + f(F(ans, 3) + ' mol ' + fm(b.f)) };
  }
  function drMass(R) {
    const rx = pickRx(R), A = R.pick(rx.r).f, B = R.pick(rx.sp.filter((s) => s.f !== A)).f, amt = R.num(2, 40, 3), r = route(rx, A, amt, 'g', B, 'g', 3);
    return { q: 'Using ' + MG.eq(eqT(rx)) + 'what mass of ' + fm(B) + ' is ' + (rx.sp.find((s) => s.f === B).side === 'r' ? 'needed to react completely with' : 'produced from') + ' ' + F(amt, 3) + ' g of ' + fm(A) + '?',
      ans: r.val, unit: 'g ' + fm(B), hint: 'grams A → moles A → moles B → grams B', show: r.html };
  }
  function drGas(R) {
    const rx = R.pick([RX.mgacid, RX.znacid, RX.alacid, RX.chlorate, RX.propane]), A = rx.r[0].f, B = rx.p.filter((s) => s.gas)[0].f, amt = R.num(2, 25, 3), r = route(rx, A, amt, 'g', B, 'L', 3);
    return { q: 'Using ' + MG.eq(eqT(rx)) + 'how many liters of ' + fm(B) + ' gas at STP form from ' + F(amt, 3) + ' g of ' + fm(A) + '? (1 mol of gas = 22.4 L at STP)', ans: r.val, unit: 'L',
      hint: 'Finish with × 22.4 L / 1 mol instead of a molar mass.', show: r.html };
  }
  function limProblem(R) {
    const rx = R.pick(TWO), A = rx.r[0].f, B = rx.r[1].f;
    // choose masses so that neither reactant is hugely in excess
    const mA = R.num(3, 30, 3), nA = mA / M(A), nBneed = nA * co(rx, B) / co(rx, A), mB = R.num(Math.max(1.5, nBneed * M(B) * 0.5), nBneed * M(B) * 1.6 + 2, 3);
    return { rx, A, B, mA, mB, r: full(rx, A, mA, B, mB, rx.p[0].f) };
  }
  function drLim(R) {
    const p = limProblem(R), r = p.r;
    return { q: 'For ' + MG.eq(eqT(p.rx)) + F(p.mA, 3) + ' g of ' + fm(p.A) + ' reacts with ' + F(p.mB, 3) + ' g of ' + fm(p.B) + '. Which is the limiting reactant?', choices: [fm(p.A), fm(p.B)], ans: r.L === p.A ? 0 : 1,
      hint: 'Convert both to moles, divide each by its coefficient; the smaller is limiting.', show: sM2(r).html + '<br>' + sM2(r).why };
  }
  function drTheo(R) {
    const p = limProblem(R), r = p.r, P = p.rx.p[0].f;
    return { q: 'For ' + MG.eq(eqT(p.rx)) + F(p.mA, 3) + ' g of ' + fm(p.A) + ' reacts with ' + F(p.mB, 3) + ' g of ' + fm(p.B) + '. What is the theoretical yield of ' + fm(P) + '?', ans: r.theo, unit: 'g ' + fm(P),
      hint: 'Find the limiting reactant first, then use only it.', show: sM1(r, 3).html };
  }
  function drExcess(R) {
    const p = limProblem(R), r = p.r;
    return { q: 'For ' + MG.eq(eqT(p.rx)) + F(p.mA, 3) + ' g of ' + fm(p.A) + ' reacts with ' + F(p.mB, 3) + ' g of ' + fm(p.B) + '. How many grams of the excess reactant remain after the reaction?', ans: r.leftG, unit: 'g',
      hint: 'Limiting reactant → moles of the other reactant used → grams used → subtract.', show: sM2(r).html + '<br>' + sExcess(r, 3).html };
  }
  function drPct(R) {
    const p = limProblem(R), r = p.r, actual = MG.round(r.theo * R.num(0.55, 0.95, 2), 3);
    return { q: 'For ' + MG.eq(eqT(p.rx)) + F(p.mA, 3) + ' g of ' + fm(p.A) + ' reacts with ' + F(p.mB, 3) + ' g of ' + fm(p.B) + '. The experiment collects ' + F(actual, 3) + ' g of ' + fm(p.rx.p[0].f) + '. What is the percent yield?', ans: pctOf(actual, r.theo), unit: '%',
      hint: 'Theoretical yield comes from the limiting reactant.', show: sM2(r).html + '<br>' + sTheo(r, 3).html + '<br>' + sPct(r, actual, 3).html };
  }
  function drBack(R) {
    const rx = R.pick(RXL), P = R.pick(rx.p).f, A = R.pick(rx.r).f, mA = R.num(3, 40, 3), pct = R.num(55, 96, 2), r = route(rx, A, mA, 'g', P, 'g', 3), ans = r.val * pct / 100;
    return { q: 'In ' + MG.eq(eqT(rx)) + F(mA, 3) + ' g of ' + fm(A) + ' reacts completely (plenty of everything else). The percent yield is ' + F(pct, 2) + ' %. What mass of ' + fm(P) + ' is actually collected?', ans, unit: 'g ' + fm(P),
      hint: 'Actual = theoretical × percent yield ÷ 100.', show: r.html + '<br>Actual = ' + X(r.val) + ' g × ' + F(pct, 2) + ' ÷ 100 = ' + f(F(ans, 3) + ' g ' + fm(P)) };
  }
  function drNeed(R) {
    const rx = R.pick(RXL.filter((r2) => r2.r.length >= 1)), P = R.pick(rx.p).f, A = R.pick(rx.r).f, want = R.num(5, 40, 3), pct = R.num(60, 92, 2);
    const theo = want / (pct / 100), r = route(rx, P, theo, 'g', A, 'g', 3);
    return { q: 'In ' + MG.eq(eqT(rx)) + 'the percent yield of ' + fm(P) + ' is ' + F(pct, 2) + ' %. What mass of ' + fm(A) + ' must react to collect ' + F(want, 3) + ' g of ' + fm(P) + '?', ans: r.val, unit: 'g ' + fm(A),
      hint: 'First find the theoretical yield you would have to make: actual ÷ (percent yield ÷ 100).', show: 'Theoretical yield needed = ' + F(want, 3) + ' ÷ ' + F(pct / 100, 3) + ' = ' + X(theo) + ' g ' + fm(P) + '.<br>' + r.html };
  }

  const ck = (q, choices, answer, why) => ({ t: 'check', q, choices, answer, why });
  const exm = (title, problem, steps, answer) => ({ t: 'example', title, problem, steps, answer });

  /* =============== TOPIC 1: the equation as a recipe =============== */
  const topic1 = (() => {
    const e = RX.ethane, hab = RX.haber;
    const gR = e.r.map((s) => s.c * M(s.f)), gP = e.p.map((s) => s.c * M(s.f));
    const sumR = gR.reduce((a, c) => a + c, 0), sumP = gP.reduce((a, c) => a + c, 0);
    const pr = RX.propane, scaleAmt = 0.80;
    return {
      id: 'u7-recipe', title: 'The balanced equation as a recipe', summary: 'Coefficients are mole ratios, not mass ratios.',
      sections: [
        { title: 'Learn it', blocks: [
          'A cake recipe says <b>2 eggs + 1 cup sugar make 1 cake</b>. Double the recipe and you need 4 eggs and 2 cups of sugar. A balanced chemical equation is a recipe written for particles. The numbers in front of the formulas, called <b>coefficients</b>, tell you how many of each particle take part.',
          { t: 'diagram', caption: 'N₂ + 3 H₂ → 2 NH₃ at the particle level, with moles and grams. The coefficients give 1 : 3 : 2 for particles and moles. The grams are not in that ratio.', svg: dgRecipe },
          { t: 'key', title: 'Key ideas', items: [
            'Coefficients give the ratio of <b>particles</b> and, because a mole is a fixed number of particles, the ratio of <b>moles</b>.',
            'Coefficients do <b>not</b> give a ratio of grams (or liters of liquid or solid). Each substance has its own molar mass.',
            'In ' + fm('N2') + ' + 3 ' + fm('H2') + ' → 2 ' + fm('NH3') + ': 1 mol ' + fm('N2') + ' reacts with 3 mol ' + fm('H2') + ' to make 2 mol ' + fm('NH3') + '.',
            'Mass is still conserved: the total grams of reactants equal the total grams of products. Only the ratio of grams between substances is not the coefficient ratio.',
            'A <b>mole ratio</b> is any two coefficients written as a fraction, such as 2 mol ' + fm('NH3') + ' / 3 mol ' + fm('H2') + '.'] },
          { t: 'warn', title: 'Watch out', items: ['"1 g of N₂ reacts with 3 g of H₂" is wrong. Read coefficients as <b>moles</b> (or molecules), never grams.', 'A coefficient multiplies the <b>whole formula</b>: 3 H₂ means 6 H atoms, and 2 ' + fm('Al2O3') + ' means 4 Al and 6 O.'] }
        ] },
        { title: 'Balance first', blocks: [
          'Atoms cannot be created or destroyed, so a correct recipe has the same atoms on both sides. Only a <b>balanced</b> equation has coefficients that are true mole ratios.',
          { t: 'table', caption: 'Why you balance before using ratios', head: ['Equation', 'H atoms (left / right)', 'O atoms (left / right)', 'Balanced?', 'Ratio it would give'],
            rows: [[fm('H2') + ' + ' + fm('O2') + ' → ' + fm('H2O'), '2 / 2', '2 / 1', 'No', '1 : 1 : 1 (wrong)'], ['2 ' + fm('H2') + ' + ' + fm('O2') + ' → 2 ' + fm('H2O'), '4 / 4', '2 / 2', 'Yes', '2 : 1 : 2 (correct)']] },
          { t: 'p', html: 'With the unbalanced version a student would say each mole of water needs 1 mol of ' + fm('O2') + '. The balanced equation shows 2 mol of water need only 1 mol of ' + fm('O2') + ', which is 0.5 mol per mole of water. Using the unbalanced ratio gives an answer twice too large.' },
          { t: 'tip', title: 'Test tip', html: 'If a stoichiometry question gives an <b>unbalanced</b> equation, balance it first. The first thing to do with any equation is count atoms on each side.' }
        ] },
        { title: 'Worked examples', blocks: [
          exm('Read an equation three ways', 'Read ' + eqT(e) + ' in particles, in moles and in grams. Do the grams match the coefficient ratio?', [
            { h: 'Particles', html: e.r.map((s) => s.c + ' molecules of ' + fm(s.f)).join(' + ') + ' make ' + e.p.map((s) => s.c + ' molecules of ' + fm(s.f)).join(' + ') + '.' },
            { h: 'Moles', html: 'Multiply everything by ' + MG.sci(6.022, 23) + ' and the same ratio is in moles: ' + e.r.map((s) => s.c + ' mol ' + fm(s.f)).join(' + ') + ' → ' + e.p.map((s) => s.c + ' mol ' + fm(s.f)).join(' + ') + '.' },
            { h: 'Grams', html: 'Moles × molar mass:<br>' + e.sp.map((s) => s.c + ' mol ' + fm(s.f) + ' × ' + k(mmS(s.f)) + ' g/mol = ' + F(s.c * M(s.f), 5) + ' g').join('<br>'), why: 'Each substance has a different molar mass, so the gram numbers are not 2 : 7 : 4 : 6.' },
            { h: 'Check conservation of mass', html: 'Reactants: ' + F(sumR, 5) + ' g. Products: ' + F(sumP, 5) + ' g. The totals agree, which confirms the equation is balanced.' }
          ], 'Ratio 2 : 7 : 4 : 6 for particles and moles; grams are ' + e.sp.map((s) => F(s.c * M(s.f), 5)).join(' : ') + '. Total mass is conserved.'),
          exm('Scale the recipe', 'In ' + eqT(pr) + ', ' + F(scaleAmt, 2) + ' mol of ' + fm('C3H8') + ' burns completely. How many moles of each other substance are involved?', [
            { h: 'Find the scale factor', html: 'The equation has 1 mol ' + fm('C3H8') + '. You have ' + g(F(scaleAmt, 2)) + ' mol, so everything is multiplied by ' + F(scaleAmt, 2) + '.', why: 'Scale factor = amount you have ÷ its coefficient.' },
            { h: 'Multiply every coefficient', html: pr.sp.filter((s) => s.f !== 'C3H8').map((s) => fm(s.f) + ': ' + n(s.c) + ' × ' + F(scaleAmt, 2) + ' = ' + f(F(s.c * scaleAmt, 3) + ' mol')).join('<br>') }
          ], pr.sp.filter((s) => s.f !== 'C3H8').map((s) => F(s.c * scaleAmt, 3) + ' mol ' + fm(s.f)).join(', ') + '.'),
          exm('Balance first, then read it', 'Iron rusts: Fe + O₂ → Fe₂O₃ (not balanced). How many moles of ' + fm('O2') + ' react with 8.0 mol of Fe?', [
            { h: 'Balance', html: 'Fe on the right is 2, O on the right is 3. Use 2 Fe₂O₃ (4 Fe, 6 O), then 4 Fe and 3 O₂: ' + MG.eq(eqT(RX.rust)), why: 'Always balance before reading ratios. The unbalanced version would suggest 1 mol O₂ per mol Fe.' },
            { h: 'Mole ratio', html: n('3 mol ' + fm('O2')) + ' per ' + n('4 mol Fe') },
            { h: 'Calculate', html: g('8.0') + ' mol Fe × ' + frac(n('3 mol ' + fm('O2')), n('4 mol Fe')) + ' = ' + f(F(8 * 3 / 4, 2) + ' mol ' + fm('O2')) }
          ], F(8 * 3 / 4, 2) + ' mol ' + fm('O2') + '.')
        ] },
        { title: 'Explore', blocks: [wRecipe()] },
        { title: 'Practice', blocks: [
          ck('In a balanced equation, the coefficients give the ratio of', ['grams of each substance', 'moles (and particles) of each substance', 'liters of each substance, whatever its state', 'atoms inside one formula'], 1, 'Coefficients count particles, so they count moles too. Grams depend on the molar masses.'),
          ck('For ' + eqT(hab) + ', which statement is correct?', ['1 g N₂ reacts with 3 g H₂', '1 mol N₂ reacts with 3 mol H₂ to make 2 mol NH₃', '4 mol of reactants make 2 mol of product, so mass is lost', '2 mol NH₃ weigh the same as 1 mol N₂ and 3 mol H₂ would not'], 1, 'Only the mole statement is true. The mass of 2 mol NH₃ (' + F(2 * M('NH3'), 4) + ' g) does equal the total mass of the reactants, so the last option is also false: no mass is lost.'),
          ck('Why must you balance an equation before using its coefficients as mole ratios?', ['It makes the reaction go faster', 'Only a balanced equation shows how atoms are conserved, so only then are the coefficients the real ratios', 'Unbalanced equations have no products', 'Balancing changes the subscripts to fit'], 1, 'Balancing never changes the subscripts. It only finds the coefficients so atoms match on both sides.'),
          { t: 'drill', title: 'Scale a recipe', make: drMole }
        ] }
      ]
    };
  })();

  /* =============== TOPIC 2: mole to mole =============== */
  const topic2 = (() => {
    const th = RX.thermite, ru = RX.rust, hab = RX.haber;
    const e1 = 0.75, e2 = 1.20, e3 = 5.0;
    return {
      id: 'u7-mole', title: 'Mole-to-mole stoichiometry', summary: 'The mole ratio as a conversion factor.',
      sections: [
        { title: 'Learn it', blocks: [
          'Mole-to-mole problems are the simplest kind: you know moles of one substance and want moles of another. The balanced equation supplies the conversion factor, called the <b>mole ratio</b>.',
          { t: 'diagram', caption: 'Pick the two substances in the question. Their coefficients become the top and bottom of the conversion factor.', svg: dgPicker },
          { t: 'rule', title: 'Mole ratio as a conversion factor', html: 'moles wanted = moles given × ' + frac('coefficient of wanted', 'coefficient of given') },
          { t: 'key', title: 'Key ideas', items: ['The <b>wanted</b> substance\'s coefficient goes on top and the <b>given</b> substance\'s coefficient goes on the bottom, so the given unit cancels.',
            'The units in the ratio carry the substance name, "3 mol Cu / 2 mol Al", so you can see what cancels.', 'Only the coefficients are used. Subscripts inside formulas are never part of the mole ratio.', 'One-step setup: <b>given × (wanted ÷ given)</b>.'] },
          { t: 'warn', title: 'Common error: subscripts instead of coefficients', items: ['In ' + fm('Al2O3') + ' the subscripts 2 and 3 describe the atoms inside one formula unit. Only the number <b>in front</b> counts as a mole ratio.', 'Do not flip the fraction: wanted on top, given on the bottom. If your answer has the "wrong" size (more product than reactant when the ratio says less), you flipped it.'] }
        ] },
        { title: 'Worked examples', blocks: [
          exm('One step, simple ratio', 'How many moles of NH₃ form when ' + F(e1, 2) + ' mol of H₂ reacts completely with N₂? (' + eqT(hab) + ')', [
            { h: 'Pick the ratio', html: 'From the equation: ' + n('2 mol ' + fm('NH3')) + ' for every ' + n('3 mol ' + fm('H2')) + '.' },
            { h: 'Set up', html: g(F(e1, 2)) + ' mol ' + cx(fm('H2')) + ' × ' + frac(n('2 mol ' + fm('NH3')), n('3 mol ') + cx(fm('H2'))) },
            { h: 'Calculate', html: F(e1, 2) + ' × 2 ÷ 3 = ' + X(e1 * 2 / 3) + ' → ' + f(F(e1 * 2 / 3, 2) + ' mol ' + fm('NH3')), why: 'Only 2 significant figures in 0.75, so the answer has 2.' }
          ], F(e1 * 2 / 3, 2) + ' mol ' + fm('NH3') + '.'),
          exm('Avoid the subscript trap', 'In ' + eqT(th) + ', how many moles of ' + fm('AlCl3') + ' form from ' + F(e2, 3) + ' mol of ' + fm('CuCl2') + '?', [
            { h: 'Find the coefficients (not subscripts)', html: fm('CuCl2') + ' has coefficient ' + n('3') + ' (the 2 in ' + fm('CuCl2') + ' is a subscript). ' + fm('AlCl3') + ' has coefficient ' + n('2') + ' (the 3 is a subscript).', why: 'A student who used the subscripts would multiply by 3/2 instead of 2/3 and get ' + F(e2 * 3 / 2, 3) + ' mol, which is wrong.' },
            { h: 'Calculate', html: g(F(e2, 3)) + ' mol ' + cx(fm('CuCl2')) + ' × ' + frac(n('2 mol ' + fm('AlCl3')), n('3 mol ') + cx(fm('CuCl2'))) + ' = ' + f(F(e2 * 2 / 3, 3) + ' mol ' + fm('AlCl3')) }
          ], F(e2 * 2 / 3, 3) + ' mol ' + fm('AlCl3') + '. (Using the subscripts would wrongly give ' + F(e2 * 3 / 2, 3) + ' mol.)'),
          exm('Working backward to a reactant', 'To make ' + F(e3, 2) + ' mol of Fe₂O₃, how many moles of Fe and of O₂ are needed? (' + eqT(ru) + ')', [
            { h: 'Iron', html: g(F(e3, 2)) + ' mol ' + cx(fm('Fe2O3')) + ' × ' + frac(n('4 mol Fe'), n('2 mol ') + cx(fm('Fe2O3'))) + ' = ' + f(F(e3 * 4 / 2, 2) + ' mol Fe') },
            { h: 'Oxygen', html: g(F(e3, 2)) + ' mol ' + cx(fm('Fe2O3')) + ' × ' + frac(n('3 mol ' + fm('O2')), n('2 mol ') + cx(fm('Fe2O3'))) + ' = ' + f(F(e3 * 3 / 2, 2) + ' mol ' + fm('O2')), why: 'The mole ratio works in either direction: products to reactants as well as reactants to products.' }
          ], F(e3 * 4 / 2, 2) + ' mol Fe and ' + F(e3 * 3 / 2, 2) + ' mol ' + fm('O2') + '.')
        ] },
        { title: 'Practice', blocks: [
          ck('For 4 Al + 3 O₂ → 2 Al₂O₃, which factor converts moles of O₂ to moles of Al₂O₃?', [frac('2 mol Al₂O₃', '3 mol O₂'), frac('3 mol O₂', '2 mol Al₂O₃'), frac('3 mol Al₂O₃', '2 mol O₂'), frac('2 mol Al₂O₃', '4 mol Al')], 0, 'Wanted on top (2 for Al₂O₃), given on the bottom (3 for O₂). The second is flipped, the third swaps the coefficients and the last uses Al.'),
          ck('For 2 H₂ + O₂ → 2 H₂O, how many moles of H₂O form from 0.60 mol of O₂?', [F(0.30, 2) + ' mol', F(0.60, 2) + ' mol', F(0.60 * 2, 2) + ' mol', F(0.60 * 3, 2) + ' mol'], 2, '0.60 mol O₂ × (2 mol H₂O / 1 mol O₂) = 1.2 mol. A 1 : 1 ratio or a flipped ratio gives 0.60 or 0.30.'),
          ck('In 4 Fe + 3 O₂ → 2 Fe₂O₃, which number belongs in a mole ratio for Fe₂O₃?', ['2, the coefficient', '3, the subscript of O', '5, the total atoms', '1, because there is one formula'], 0, 'Only the coefficient in front of the formula counts. Subscripts describe what is inside one formula unit.'),
          ck('Stretch: how many moles of O₂ are needed to react completely with 2.0 mol of Fe in 4 Fe + 3 O₂ → 2 Fe₂O₃?', [F(2.0 * 3 / 4, 2) + ' mol', F(2.0 * 4 / 3, 2) + ' mol', F(2.0, 2) + ' mol', F(2.0 * 3 / 2, 2) + ' mol'], 0, '2.0 mol Fe × (3 mol O₂ / 4 mol Fe) = 1.5 mol. The ratio is wanted over given.'),
          { t: 'drill', title: 'Mole-to-mole drill', make: drMole },
          { t: 'drill', title: 'Another one', make: drMole }
        ] }
      ]
    };
  })();

  /* =============== TOPIC 3: mass to mass =============== */
  const topic3 = (() => {
    const mkEx = (title, rx, A, mA, B, extra) => {
      const r = route(rx, A, mA, 'g', B, 'g', 3), hasM = (fo) => mmS(fo);
      return exm(title, 'Using ' + eqT(rx) + ' find the mass of ' + fm(B) + ' ' + (rx.sp.find((s) => s.f === B).side === 'r' ? 'needed to react completely with' : 'produced from') + ' ' + F(mA, 3) + ' g of ' + fm(A) + '.' + (extra || ''), [
        { h: 'Balanced equation and the road map', html: MG.eq(eqT(rx)) + 'Road: ' + g('grams ' + fm(A)) + ' → moles ' + fm(A) + ' → moles ' + fm(B) + ' → ' + f('grams ' + fm(B)) + '.' },
        { h: 'Grams of ' + fm(A) + ' to moles', html: g(F(mA, 3)) + ' g ÷ ' + k(mmS(A)) + ' g/mol = ' + X(r.molA) + ' mol ' + fm(A), why: 'Molar mass of ' + fm(A) + ' = ' + mmS(A) + ' g/mol (periodic table).' },
        { h: 'Moles of ' + fm(A) + ' to moles of ' + fm(B), html: X(r.molA) + ' mol ' + fm(A) + ' × ' + frac(n(co(rx, B) + ' mol ' + fm(B)), n(co(rx, A) + ' mol ' + fm(A))) + ' = ' + X(r.molB) + ' mol ' + fm(B), why: 'This is the only step that uses the coefficients.' },
        { h: 'Moles of ' + fm(B) + ' to grams', html: X(r.molB) + ' mol × ' + k(mmS(B)) + ' g/mol = ' + X(r.val) + ' g ' + fm(B) },
        { h: 'The same thing in one line', html: r.html, why: 'Units cancel diagonally and leave grams of ' + fm(B) + '. Round only here, to 3 sig figs.' }
      ], F(r.val, 3) + ' g ' + fm(B) + '.');
    };
    const zn = RX.znacid, wt = RX.water;
    const rz = route(zn, 'Zn', 5.00, 'g', 'H2', 'L', 3), rw = route(wt, 'H2', 1.50, 'g', 'H2O', 'p', 3);
    return {
      id: 'u7-mass', title: 'Mass-to-mass stoichiometry', summary: 'The road map: grams A to moles A to moles B to grams B.',
      sections: [
        { title: 'Learn it', blocks: [
          'A balance measures grams, but the equation counts moles. So every mass problem has three jobs: <b>into moles, across the equation, back out to grams</b>.',
          { t: 'diagram', caption: 'The stoichiometry road map. The middle arrow is the only step that uses the balanced equation.', svg: dgRoad },
          { t: 'key', title: 'Key ideas', items: ['Step 1: grams of A ÷ molar mass of A = moles of A.', 'Step 2: moles of A × (coefficient of B / coefficient of A) = moles of B.', 'Step 3: moles of B × molar mass of B = grams of B.', 'Molar masses come from the periodic table (add the atomic masses of the formula).',
            'Write each conversion with units, cancel diagonally, and make sure the units that are left are what you want.', 'Always balance the equation first.'] },
          { t: 'warn', title: 'Common mistakes', items: ['Using the coefficient ratio on grams (for example 3 g Cu per 2 g Al). The ratio is only for moles.', 'Using the molar mass of the wrong substance in step 1 or step 3.', 'Rounding after every step. Keep extra digits until the very end.'] },
          { t: 'tip', title: 'Test tip', html: 'Multiple-choice answers often include the numbers you would get if you skipped a step. If your answer is one of two nearly identical options, re-check which molar mass you used.' }
        ] },
        { title: 'Worked examples', blocks: [
          mkEx('Metal replacing a metal ion', RX.thermite, 'Al', 12.5, 'Cu'),
          mkEx('Hydrocarbon combustion', RX.propane, 'C3H8', 10.0, 'CO2'),
          mkEx('Decomposition', RX.chlorate, 'KClO3', 25.0, 'O2'),
          mkEx('Precipitation reaction', RX.pbki, 'KI', 8.00, 'PbI2', ' (Both reactants are dissolved; PbI₂ is the yellow solid.)')
        ] },
        { title: 'Gas volume and particles', blocks: [
          'The road map also works when the given or wanted amount is a <b>volume of gas at STP</b> or a <b>number of particles</b>. Only the first or last conversion changes; the middle (the mole ratio) is the same.',
          { t: 'table', caption: 'Swap the first or last step', head: ['Quantity', 'To moles', 'From moles'], rows: [['grams', '÷ molar mass', '× molar mass'], ['liters of gas at STP', '÷ 22.4 L/mol', '× 22.4 L/mol'], ['particles', '÷ ' + sciH, '× ' + sciH]] },
          { t: 'warn', html: '22.4 L/mol applies only to <b>gases at STP</b> (0 °C and 1 atm). Never use it for liquids or solids such as water or zinc.' },
          exm('Grams to liters of gas', 'Using ' + eqT(zn) + ' how many liters of H₂ at STP form from ' + F(5.00, 3) + ' g of zinc?', [
            { h: 'Road', html: 'g Zn → mol Zn → mol H₂ → L H₂.' }, { h: 'Set up', html: rz.html, why: 'The last factor is 22.4 L per 1 mol of any gas at STP.' }], F(rz.val, 3) + ' L ' + fm('H2') + '.'),
          exm('Grams to particles', 'Using ' + eqT(wt) + ' how many water molecules form from ' + F(1.50, 3) + ' g of H₂?', [
            { h: 'Road', html: 'g H₂ → mol H₂ → mol H₂O → molecules H₂O.' }, { h: 'Set up', html: rw.html, why: 'Moles times Avogadro\'s number gives the number of particles.' }], F(rw.val, 3) + ' molecules of ' + fm('H2O') + '.'),
          { t: 'drill', title: 'Grams to liters at STP', make: drGas }
        ] },
        { title: 'Explore', blocks: [wRoute()] },
        { title: 'Practice', blocks: [
          ck('What is the correct order of the three conversions in a mass-to-mass problem?', ['grams A → grams B → moles B', 'grams A → moles A → moles B → grams B', 'moles A → grams A → grams B', 'grams A → moles B → moles A → grams B'], 1, 'Into moles of A, across the equation to moles of B, then out to grams of B.'),
          ck('A student multiplies 10.0 g of A directly by the coefficient ratio 3/2 to get grams of B. What is wrong?', ['Nothing, ratios work on any unit', 'The coefficient ratio is a ratio of moles, so the grams must be converted to moles first', 'The ratio should be flipped to 2/3', 'The student should have used liters'], 1, 'Mole ratios apply to moles only. Convert with molar mass before and after.'),
          ck('For 2 KClO₃ → 2 KCl + 3 O₂, the mass of O₂ from 12.25 g of KClO₃ is', [F(12.25 / M('KClO3') * 1.5 * M('O2'), 3) + ' g', F(12.25 / M('KClO3') * 2 / 3 * M('O2'), 3) + ' g', F(12.25 / M('KClO3') * M('O2'), 3) + ' g', F(12.25 * 1.5, 3) + ' g'], 0, 'Moles KClO₃ = 12.25 ÷ ' + mmS('KClO3') + ' = ' + X(12.25 / M('KClO3')) + '; × 3/2 for O₂; × 32.00. The second flips the ratio, the third skips it, the fourth skips both molar masses.'),
          ck('At STP, 1.00 mol of any gas occupies about', ['1.00 L', '22.4 L', '24.5 L at any temperature', '6.022 × 10²³ L'], 1, '22.4 L/mol is the molar volume of an ideal gas at STP.'),
          { t: 'drill', title: 'Mass to mass', make: drMass },
          { t: 'drill', title: 'Mass to mass, another reaction', make: drMass }
        ] }
      ]
    };
  })();

  /* =============== TOPIC 4: limiting reactant =============== */
  const topic4 = (() => {
    const rA = full(RX.thermite, 'Al', 4.80, 'CuCl2', 18.5, 'Cu');
    const rB = full(RX.water, 'H2', 6.00, 'O2', 40.0, 'H2O');
    const rC = full(RX.bacl, 'BaCl2', 12.0, 'Na2SO4', 15.0, 'BaSO4');
    return {
      id: 'u7-limit', title: 'Limiting reactant', summary: 'The reactant that runs out first decides how much product forms.',
      sections: [
        { title: 'Learn it', blocks: [
          'Think about making bicycles: each needs <b>1 frame and 2 wheels</b>. With 12 frames and 20 wheels, you can build only 10 bikes, because the wheels run out first. You are left with 2 frames. The wheels are the <b>limiting reactant</b>; the frames are the <b>excess reactant</b>.',
          { t: 'diagram', caption: 'Three N₂ and six H₂ react. Each N₂ needs three H₂, so the H₂ runs out after two N₂ have reacted. One N₂ remains.', svg: dgLimiting },
          { t: 'vocab', items: [{ term: 'Limiting reactant', def: 'The reactant that is completely used up first. It determines the amount of product.' }, { term: 'Excess reactant', def: 'The reactant that is left over when the reaction stops.' }] },
          { t: 'key', title: 'Key ideas', items: ['The limiting reactant is <b>not</b> the one with the smallest mass or the fewest moles. It depends on the mole ratio in the equation.', 'The limiting reactant makes the <b>smallest</b> amount of product. The theoretical yield is based on it.', 'You always need a balanced equation and moles of both reactants.',
            'Adding more of the limiting reactant makes more product. Adding more of an excess reactant changes nothing.'] }
        ] },
        { title: 'Two methods', blocks: [
          { t: 'cols', cols: [[{ t: 'h', html: 'Method 1: product from each reactant' }, { t: 'p', html: 'Use the road map on <b>each</b> reactant to the same product. The reactant that gives <b>less</b> product is limiting, and that smaller amount is the theoretical yield.' }, { t: 'tip', html: 'Best when the question asks for grams of product anyway.' }],
            [{ t: 'h', html: 'Method 2: compare the mole ratios' }, { t: 'p', html: 'Convert both masses to moles and divide each by its coefficient. The reactant with the <b>smaller</b> value is limiting. (Equivalent: compare the ratio you have to the ratio the equation needs.)' }, { t: 'tip', html: 'Best when the question only asks which reactant is limiting.' }]] },
          { t: 'tip', title: 'Which method does the multiple-choice question expect?', items: ['If every answer choice is a mass of product, use <b>Method 1</b> and take the smaller one.', 'If the choices are names or formulas ("A. Al is limiting"), use <b>Method 2</b>, it is quicker.', 'If the choices include "excess left", find the limiting reactant, then work from it.', 'Trap: a larger mass does not mean excess. Always compare in <b>moles</b> and use the coefficients.'] },
          { t: 'warn', title: 'Watch out', items: ['Dividing moles by coefficient finds the limiting reactant only. It is not the amount of product.', 'Compare moles ÷ coefficient, not just the raw moles. With 2 H₂ + O₂ → 2 H₂O, 3.0 mol H₂ looks like more than 2.0 mol O₂, but 3.0 ÷ 2 = 1.5 is less than 2.0 ÷ 1 = 2.0, so H₂ is limiting.'] }
        ] },
        { title: 'Worked examples', blocks: [
          exm('Method 1 with grams of both', 'In ' + eqT(RX.thermite) + ' ' + F(4.80, 3) + ' g of Al reacts with ' + F(18.5, 3) + ' g of CuCl₂. Which is limiting and what mass of Cu forms?', [
            sGiven(RX.thermite, 'Al', 4.80, 'CuCl2', 18.5, 3), sMoles(rA, 3), sM1(rA, 3)], F(rA.theo, 3) + ' g Cu; ' + fm(rA.L) + ' is limiting.'),
          exm('Method 2 with a mole-ratio comparison', 'In ' + eqT(RX.water) + ' ' + F(6.00, 3) + ' g of H₂ and ' + F(40.0, 3) + ' g of O₂ are mixed and ignited. Which gas is limiting?', [
            sGiven(RX.water, 'H2', 6.00, 'O2', 40.0, 3), sMoles(rB, 3), sM2(rB), sReq(rB, 3)], fm(rB.L) + ' is limiting. (It would be used up while some ' + fm(rB.E) + ' remains.)'),
          exm('Stretch: ions in water', 'In ' + eqT(RX.bacl) + ' ' + F(12.0, 3) + ' g of BaCl₂ is mixed with ' + F(15.0, 3) + ' g of Na₂SO₄. What mass of BaSO₄ precipitates?', [
            sGiven(RX.bacl, 'BaCl2', 12.0, 'Na2SO4', 15.0, 3), sMoles(rC, 3), sM1(rC, 3)], F(rC.theo, 3) + ' g BaSO₄; ' + fm(rC.L) + ' is limiting.')
        ] },
        { title: 'Explore', blocks: [wLimiting()] },
        { title: 'Practice', blocks: [
          ck('Each bicycle needs 1 frame and 2 wheels. With 15 frames and 24 wheels, which is limiting and how many bikes can be built?', ['Frames, 15 bikes', 'Wheels, 12 bikes', 'Wheels, 24 bikes', 'Frames, 12 bikes'], 1, '24 wheels ÷ 2 per bike = 12 bikes, fewer than the 15 the frames allow. Wheels are limiting; 3 frames remain.'),
          ck('The limiting reactant is the reactant that', ['has the smallest mass', 'has the smallest number of moles', 'would make the least product', 'has the smallest molar mass'], 2, 'Only the amount of product it could make matters. Mass and moles alone ignore the coefficients.'),
          ck('For 2 H₂ + O₂ → 2 H₂O with 3.0 mol H₂ and 2.0 mol O₂, which is limiting?', ['O₂, because 2.0 is smaller than 3.0', 'H₂, because 3.0 ÷ 2 = 1.5 is less than 2.0 ÷ 1 = 2.0', 'Neither, the amounts are equal', 'O₂, because it has the smaller coefficient'], 1, 'Divide by the coefficients: H₂ gives 1.5 batches and O₂ gives 2.0. The smaller number is limiting.'),
          ck('More of the excess reactant is added after the reaction has finished. How much extra product forms?', ['More, in proportion to the added amount', 'None, the limiting reactant is already used up', 'It doubles the product', 'It lowers the percent yield'], 1, 'The limiting reactant is gone. Nothing more can react until it is added.'),
          { t: 'drill', title: 'Which reactant is limiting?', make: drLim },
          { t: 'drill', title: 'Theoretical yield from two masses', make: drTheo }
        ] }
      ]
    };
  })();

  /* before / after table in grams for the two reactants and the main product */
  function baTable(r, sf) {
    const mAll = { [r.A]: r.mA, [r.B]: r.mB };
    const chg = (s) => (s === r.L ? -mAll[s] : -r.usedG);
    const rows = [[fm(r.A), fm(r.B), fm(r.P)]];
    const cell = (v) => F(v, sf) + ' g';
    const aft = (s) => (s === r.L ? 0 : mAll[s] + chg(s));
    return tbl(['', fm(r.A) + (r.L === r.A ? ' (limiting)' : ' (excess)'), fm(r.B) + (r.L === r.B ? ' (limiting)' : ' (excess)'), fm(r.P) + ' (product)'], [
      ['Before', cell(r.mA), cell(r.mB), '0'], ['Change', '− ' + cell(-chg(r.A)), '− ' + cell(-chg(r.B)), '+ ' + cell(r.theo)],
      ['After', (r.L === r.A ? '0' : cell(aft(r.A))), (r.L === r.B ? '0' : cell(aft(r.B))), cell(r.theo)]]);
  }

  /* =============== TOPIC 5: excess reactant =============== */
  const topic5 = (() => {
    const mol = { N2: 2.50, H2: 6.00 };
    const limH = mol.H2 / 3 < mol.N2 / 1, usedN = mol.H2 / 3, leftN = mol.N2 - usedN, nh3 = mol.H2 * 2 / 3;
    const r1 = full(RX.thermite, 'Al', 7.20, 'CuCl2', 30.0, 'Cu');
    const r2 = full(RX.propane, 'C3H8', 11.0, 'O2', 45.0, 'CO2');
    const r3 = full(RX.neut, 'NaOH', 5.00, 'H2SO4', 6.00, 'Na2SO4');
    return {
      id: 'u7-excess', title: 'Excess reactant left over', summary: 'How much of the reactant that did not run out is still there?',
      sections: [
        { title: 'Learn it', blocks: [
          'After the limiting reactant is gone, some of the other reactant has not been used. To find how much, work from the <b>limiting reactant</b>: calculate how much excess reactant it would use, then subtract from what you started with.',
          { t: 'rule', title: 'Excess left', html: 'excess left = amount you started with − amount used up by the limiting reactant' },
          { t: 'diagram', caption: 'Start with ' + F(mol.N2, 3) + ' mol N₂ and ' + F(mol.H2, 3) + ' mol H₂. H₂ is limiting. It uses ' + F(usedN, 3) + ' mol N₂, so ' + F(leftN, 2) + ' mol N₂ remains.', svg: () => barChart([
            { lab: 'N_{2}', sub: limH ? 'excess' : 'limiting', before: mol.N2, after: leftN, col: SV.C.g }, { lab: 'H_{2}', sub: 'limiting', before: mol.H2, after: 0, col: SV.C.k }, { lab: 'NH_{3}', sub: 'product', before: 0, after: nh3, col: SV.C.f }], 'N2 + 3 H2 to 2 NH3 before and after') },
          { t: 'key', title: 'Key ideas', items: ['The limiting reactant is <b>always completely used up</b>: nothing of it is left.', 'Excess left = start − used. Do the calculation in moles or in grams, but keep the units consistent.', 'Used amount of the excess reactant comes from the <b>limiting reactant</b> through the mole ratio (never from the excess reactant itself).', 'A before / after (change) table shows the whole reaction: Before, Change (− used, + formed), After.'] },
          { t: 'warn', title: 'Watch out', items: ['Do not subtract the limiting reactant\'s mass from the excess reactant\'s mass. Different substances, different molar masses.', 'Excess left must be less than what you started with, and not negative. If it is negative, you picked the wrong limiting reactant.'] }
        ] },
        { title: 'Worked examples', blocks: [
          exm('Excess copper chloride', 'In ' + eqT(RX.thermite) + ' ' + F(7.20, 3) + ' g of Al reacts with ' + F(30.0, 3) + ' g of CuCl₂. How many grams of the excess reactant remain?', [
            sGiven(RX.thermite, 'Al', 7.20, 'CuCl2', 30.0, 3), sMoles(r1, 3), sM2(r1), sExcess(r1, 3), { h: 'Before and after table', html: baTable(r1, 3), why: 'Check: the "After" row of the reactants plus the product should still add to the starting mass.' }], F(r1.leftG, 3) + ' g of ' + fm(r1.E) + ' remains.'),
          exm('Excess oxygen in combustion', 'In ' + eqT(RX.propane) + ' ' + F(11.0, 3) + ' g of propane burns with ' + F(45.0, 3) + ' g of O₂. Which is in excess, and how many grams are left?', [
            sGiven(RX.propane, 'C3H8', 11.0, 'O2', 45.0, 3), sMoles(r2, 3), sM2(r2), sExcess(r2, 3)], F(r2.leftG, 3) + ' g of ' + fm(r2.E) + ' remains; ' + fm(r2.L) + ' is limiting.'),
          exm('Before / after table', 'In ' + eqT(RX.neut) + ' ' + F(5.00, 3) + ' g of NaOH is mixed with ' + F(6.00, 3) + ' g of H₂SO₄. Make a before / after table in grams for the reactants and Na₂SO₄.', [
            sGiven(RX.neut, 'NaOH', 5.00, 'H2SO4', 6.00, 3), sMoles(r3, 3), sM2(r3), sTheo(r3, 3), sExcess(r3, 3), { h: 'Fill in the table', html: baTable(r3, 3) }],
            'Limiting: ' + fm(r3.L) + '; ' + F(r3.theo, 3) + ' g ' + fm('Na2SO4') + ' formed; ' + F(r3.leftG, 3) + ' g ' + fm(r3.E) + ' left over.')
        ] },
        { title: 'Practice', blocks: [
          ck('A reaction stops because the limiting reactant is gone. What can you say about the amount of the limiting reactant left?', ['It is the same as the excess left', 'It is zero', 'It is half the original', 'It cannot be known'], 1, 'Limiting means it is used up completely.'),
          ck('To find grams of excess reactant left, you calculate how much of the excess reactant is used from', ['the excess reactant\'s own mass', 'the limiting reactant, through the mole ratio', 'the product mass only', 'the molar masses alone'], 1, 'The limiting reactant sets how much of everything else reacts. Then subtract that used amount from the starting amount.'),
          ck('In N₂ + 3 H₂ → 2 NH₃, ' + F(mol.N2, 3) + ' mol N₂ and ' + F(mol.H2, 3) + ' mol H₂ react. How many moles of N₂ remain?', [F(leftN, 2) + ' mol', F(mol.N2 - mol.H2, 2) + ' mol', F(0, 2) + ' mol', F(mol.N2 - mol.H2 / 2, 2) + ' mol'], 0, 'H₂ is limiting. It uses ' + F(mol.H2, 3) + ' ÷ 3 = ' + F(usedN, 3) + ' mol N₂. Left: ' + F(mol.N2, 3) + ' − ' + F(usedN, 3) + ' = ' + F(leftN, 2) + ' mol.'),
          ck('A student gets a negative number for excess left. Most likely they', ['used the wrong limiting reactant', 'forgot to round', 'used moles instead of grams', 'balanced the equation'], 0, 'If the "used" amount is larger than what you started with, the other reactant is the one that runs out.'),
          { t: 'drill', title: 'Excess reactant remaining', make: drExcess },
          { t: 'drill', title: 'Another excess problem', make: drExcess }
        ] }
      ]
    };
  })();

  /* =============== TOPIC 6: yield =============== */
  const topic6 = (() => {
    const rm = route(RX.mgo, 'Mg', 3.00, 'g', 'MgO', 'g', 3), actM = 4.62;
    const back = 24.6, pb = 78.0, aBack = back * pb / 100;
    const want = 25.0, pw = 62.0, theoW = want / (pw / 100), rN = route(RX.haber, 'NH3', theoW, 'g', 'N2', 'g', 3);
    return {
      id: 'u7-yield', title: 'Theoretical, actual and percent yield', summary: 'How much you could make, how much you did make, and the ratio.',
      sections: [
        { title: 'Learn it', blocks: [
          'Stoichiometry predicts the most product a reaction could make. Real experiments rarely reach it. Chemists compare the two numbers.',
          { t: 'vocab', items: [{ term: 'Theoretical yield', def: 'The maximum mass of product, calculated from the limiting reactant and the balanced equation. A calculation, not a measurement.' }, { term: 'Actual yield', def: 'The mass of product you really collect and measure in the lab.' }, { term: 'Percent yield', def: 'The actual yield as a percent of the theoretical yield.' }] },
          { t: 'rule', title: 'Percent yield', html: '% yield = ' + frac('actual yield', 'theoretical yield') + ' × 100' },
          { t: 'diagram', caption: 'The bar is the theoretical yield (100 %). The filled part is the actual yield, here 11.2 g out of 14.0 g, an 80.0 % yield.', svg: () => dgYield(14.0, 11.2) },
          { t: 'key', title: 'Key ideas', items: ['The actual yield is usually <b>less</b> than the theoretical yield, so percent yield is below 100 %.', 'Both yields must be in the same unit (grams with grams, moles with moles).', 'The theoretical yield always uses the <b>limiting reactant</b>.', 'Rearranged: actual = theoretical × (percent ÷ 100), and theoretical = actual ÷ (percent ÷ 100).', 'Percent yield above 100 % usually means the product still contains water or impurities, or there was a measurement or calculation error.'] },
          { t: 'warn', title: 'Common mistakes', items: ['Turning the fraction upside down (theoretical ÷ actual).', 'Forgetting to multiply by 100.', 'Using the mass of a reactant as the theoretical yield.'] }
        ] },
        { title: 'Worked examples', blocks: [
          exm('Percent yield from lab data', 'Burning ' + F(3.00, 3) + ' g of magnesium in excess oxygen, a student collects ' + F(actM, 3) + ' g of MgO. What is the percent yield? (' + eqT(RX.mgo) + ')', [
            { h: 'Theoretical yield', html: rm.html, why: 'Oxygen is in excess, so Mg is limiting and sets the theoretical yield.' },
            { h: 'Percent yield', html: MG.eq(frac(g(F(actM, 3) + ' g'), X(rm.val) + ' g') + ' × 100 = ' + f(F(pctOf(actM, rm.val), 3) + ' %')) }
          ], F(pctOf(actM, rm.val), 3) + ' %.'),
          exm('Find the actual yield', 'A reaction has a theoretical yield of ' + F(back, 3) + ' g and a percent yield of ' + F(pb, 3) + ' %. How many grams are actually collected?', [
            { h: 'Rearrange', html: 'actual = theoretical × percent ÷ 100', why: 'Multiply both sides of the percent-yield formula by the theoretical yield.' },
            { h: 'Calculate', html: g(F(back, 3)) + ' g × ' + g(F(pb, 3)) + ' ÷ 100 = ' + f(F(aBack, 3) + ' g') }
          ], F(aBack, 3) + ' g.'),
          exm('Stretch: how much reactant to start with?', 'The percent yield of NH₃ in the Haber process is ' + F(pw, 3) + ' %. What mass of N₂ is needed to collect ' + F(want, 3) + ' g of NH₃? (' + eqT(RX.haber) + ')', [
            { h: 'Theoretical yield required', html: 'You must <i>calculate</i> more than you collect: ' + g(F(want, 3)) + ' g ÷ ' + g(F(pw / 100, 3)) + ' = ' + X(theoW) + ' g NH₃.', why: 'Part of the product is lost, so the calculated maximum has to be larger.' },
            { h: 'Road map from NH₃ back to N₂', html: rN.html }
          ], F(rN.val, 3) + ' g N₂.')
        ] },
        { title: 'Explore', blocks: [wFull()] },
        { title: 'Practice', blocks: [
          ck('Which formula gives percent yield?', ['(theoretical ÷ actual) × 100', '(actual ÷ theoretical) × 100', 'actual − theoretical', '(actual × theoretical) ÷ 100'], 1, 'Percent yield compares what you got to what you could have got, so actual goes on top.'),
          ck('A reaction has a theoretical yield of 9.0 g and an actual yield of 7.2 g. The percent yield is', [F(pctOf(7.2, 9.0), 2) + ' %', F(pctOf(9.0, 7.2), 3) + ' %', '1.8 %', F(7.2 / 9.0, 2) + ' %'], 0, '7.2 ÷ 9.0 × 100 = 80. The second flipped the fraction; the last forgot × 100.'),
          ck('Which would <b>not</b> normally lower the actual yield?', ['A side reaction forming a different product', 'Some product sticks to the filter paper', 'The reaction stops before all the reactant is used', 'Using exactly the mole ratio of reactants'], 3, 'Mixing reactants in the correct ratio does not reduce the yield by itself. The others all lose product or make less of it.'),
          ck('A student calculates a percent yield of 112 %. The most likely explanation is', ['The reaction made extra atoms', 'The product was still wet or impure', 'The limiting reactant was in excess', 'The molar mass was exact'], 1, 'Water or leftover impurity adds mass to the product, making the actual mass appear too large.'),
          { t: 'drill', title: 'Percent yield from masses', make: drPct },
          { t: 'drill', title: 'Find the actual yield', make: drBack },
          { t: 'drill', title: 'Stretch: how much to start with?', make: drNeed }
        ] }
      ]
    };
  })();

  /* =============== TOPIC 7: putting it all together =============== */
  const topic7 = (() => {
    const pb = RX.pbki, rP = full(pb, 'Pb(NO3)2', 15.0, 'KI', 20.0, 'PbI2'), actP = MG.round(rP.theo * 0.84, 3);
    const al = RX.alacid, rG = full(al, 'Al', 3.50, 'HCl', 12.0, 'H2'), vol = route(al, rG.L, rG.L === 'Al' ? 3.50 : 12.0, 'g', 'H2', 'L', 3);
    const cm = RX.methane, rC = full(cm, 'CH4', 4.00, 'O2', 12.0, 'CO2'), actC = MG.round(rC.theo * 0.78, 3);
    return {
      id: 'u7-all', title: 'Putting it all together', summary: 'The full decision path for a multi-part stoichiometry problem.',
      sections: [
        { title: 'Learn it', blocks: [
          'A long question usually asks for several things from one pair of reactant masses: the limiting reactant, the theoretical yield, the excess left, and the percent yield. You do the work once, in order.',
          { t: 'diagram', caption: 'Follow the boxes in order. Each answer feeds the next.', svg: dgFlow },
          { t: 'key', title: 'Key ideas', items: ['Balance the equation, then change <b>both</b> masses to moles.', 'Decide the limiting reactant (smaller product, or smaller moles ÷ coefficient).', 'Theoretical yield: from the limiting reactant only.', 'Excess left: start − used, where "used" comes from the limiting reactant.', 'Percent yield: actual ÷ theoretical × 100.', 'Keep extra digits in the middle, round only the final answer to the sig figs of the data.'] },
          { t: 'table', caption: 'Question words and what they ask for', head: ['The question says', 'You find'], rows: [['"reacts completely", "plenty of", "excess ..." with one amount only', 'No limiting step. Use the one given amount.'], ['masses of two reactants are given', 'Limiting reactant first, then everything else from it.'], ['"how many grams remain / are left over"', 'Excess left = start − used.'], ['"collected", "isolated", "experiment gave"', 'This is the actual yield. Compute percent yield with it.'], ['"liters of gas at STP"', 'Use 22.4 L/mol as the last (or first) conversion.']] },
          { t: 'tip', title: 'Test tips for multi-part questions', items: ['Do the parts in the order asked, but remember each part reuses the earlier ones. A wrong limiting reactant ruins every part, so check it twice.', 'If a later part asks for a number you already found, do not recompute it. Copy it.', 'Write units on every number. If the final unit is wrong, a step is missing.', 'Multiple-choice answers often include the result of using the wrong reactant. Make sure your limiting reactant is correct before you pick.', 'Estimate: the product mass cannot exceed the total mass of reactants.'] }
        ] },
        { title: 'Worked examples', blocks: [
          exm('Precipitation reaction (Method 1, grams all the way)', 'A solution containing ' + F(15.0, 3) + ' g of Pb(NO₃)₂ is mixed with a solution containing ' + F(20.0, 3) + ' g of KI. ' + eqT(pb) + '. (a) Find the limiting reactant. (b) Find the theoretical yield of PbI₂. (c) How many grams of the excess reactant remain? (d) The solid collected has mass ' + F(actP, 3) + ' g. What is the percent yield?', [
            sGiven(pb, 'Pb(NO3)2', 15.0, 'KI', 20.0, 3), sMoles(rP, 3), sM1(rP, 3), sExcess(rP, 3), sPct(rP, actP, 3)],
            '(a) ' + fm(rP.L) + ' ; (b) ' + F(rP.theo, 3) + ' g PbI₂ ; (c) ' + F(rP.leftG, 3) + ' g ' + fm(rP.E) + ' ; (d) ' + F(pctOf(actP, rP.theo), 3) + ' %.'),
          exm('Metal + acid with gas volume (Method 2, mole ratios)', eqT(al) + '. ' + F(3.50, 3) + ' g of aluminum is added to ' + F(12.0, 3) + ' g of HCl. (a) Which is limiting? (b) What volume of H₂ forms at STP? (c) How many grams of the excess reactant remain?', [
            sGiven(al, 'Al', 3.50, 'HCl', 12.0, 3), sMoles(rG, 3), sM2(rG),
            { h: 'Volume of H₂ at STP from the limiting reactant', html: vol.html, why: 'The last factor is 22.4 L per mole of a gas at STP, in place of a molar mass.' }, sExcess(rG, 3)],
            '(a) ' + fm(rG.L) + ' ; (b) ' + F(vol.val, 3) + ' L H₂ ; (c) ' + F(rG.leftG, 3) + ' g ' + fm(rG.E) + '.'),
          exm('Combustion (Method 3, how much would be needed?)', eqT(cm) + '. ' + F(4.00, 3) + ' g of methane burns with ' + F(12.0, 3) + ' g of oxygen. The CO₂ collected has mass ' + F(actC, 3) + ' g. Find the limiting reactant, the theoretical yield, the excess left and the percent yield.', [
            sGiven(cm, 'CH4', 4.00, 'O2', 12.0, 3), sMoles(rC, 3), sReq(rC, 3), sTheo(rC, 3), sExcess(rC, 3), sPct(rC, actC, 3)],
            fm(rC.L) + ' limiting; ' + F(rC.theo, 3) + ' g CO₂ theoretical; ' + F(rC.leftG, 3) + ' g ' + fm(rC.E) + ' left; ' + F(pctOf(actC, rC.theo), 3) + ' % yield.')
        ] },
        { title: 'Practice', blocks: [
          ck('What is the correct order for a full problem with two reactant masses?', ['theoretical yield, limiting reactant, moles, percent yield', 'moles of both, limiting reactant, theoretical yield, excess / percent yield', 'percent yield, theoretical yield, moles', 'excess, limiting reactant, balance'], 1, 'Balance → moles of both → limiting reactant → theoretical yield → excess and percent yield.'),
          ck('A problem says "ammonia reacts with plenty of oxygen". How many limiting-reactant steps do you need?', ['One: ammonia is limiting because oxygen is in excess', 'Two, compare both', 'None, you cannot solve it', 'Three'], 0, '"Plenty of" tells you which reactant is in excess. Use the other one.'),
          ck('The actual yield is ' + F(rP.theo * 0.5, 3) + ' g and the theoretical yield is ' + F(rP.theo, 3) + ' g. Using the other reactant would have given a larger number. Which should you use for percent yield?', ['The larger theoretical number', 'The smaller theoretical number (the limiting reactant)', 'The average', 'Either one'], 1, 'The limiting reactant sets the real maximum, which is the smaller of the two possible yields.'),
          ck('Which statement is always true at the end of a reaction that has a limiting reactant?', ['Both reactants are completely used up', 'The limiting reactant is completely used up', 'The excess reactant has the larger mass', 'The percent yield is 100 %'], 1, 'Only the limiting reactant is gone. Percent yield depends on the actual experiment.'),
          { t: 'drill', title: 'Mixed problem: limiting reactant', make: drLim },
          { t: 'drill', title: 'Mixed problem: theoretical yield', make: drTheo },
          { t: 'drill', title: 'Mixed problem: excess left', make: drExcess },
          { t: 'drill', title: 'Mixed problem: percent yield', make: drPct },
          { t: 'drill', title: 'Mixed problem: gas volume at STP', make: drGas }
        ] }
      ]
    };
  })();

  MG.registerUnit({
    id: 'u7', num: 7, short: 'Stoichiometry', title: 'Stoichiometry, Limiting Reactants and Yield', color: '#a0522d',
    tagline: 'Use a balanced equation like a recipe to predict how much product you can make.',
    skills: ['Read a balanced equation as <b>mole ratios</b> (not mass ratios) and explain why it must be balanced first.', 'Do mole-to-mole, mass-to-mass, mass-to-gas-volume (STP) and mass-to-particles conversions with <b>dimensional analysis</b>.',
      'Find the <b>limiting reactant</b> using the product method or the moles ÷ coefficient method.', 'Calculate the <b>theoretical yield</b> and the grams of <b>excess reactant</b> left over.', 'Calculate <b>percent yield</b>, and work backwards from it.', 'Solve a complete multi-part problem step by step with correct sig figs.'],
    topics: [topic1, topic2, topic3, topic4, topic5, topic6, topic7]
  });
})();
