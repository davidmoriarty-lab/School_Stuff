/* unit5.js: Unit 5, Chemical Reactions. Sections: engine (formulas, balancing, ions, solubility, activity series),
 * diagrams, widgets, then the seven topics. Every static equation in the text goes through E(), which refuses to
 * render an equation that is not balanced in atoms and charge, so the page can not show an unbalanced equation by accident. */
(function () {
  'use strict';
  const { h, ctl, fm, g, f, k, n, rand } = MG;
  const SV = window.SV, C = SV.C, CH = MG.chem;
  const P = (s) => CH.parseFormula(s);
  const sub = (s) => CH.toSub(s);
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const GOOD = 'var(--good)', BAD = 'var(--bad)';

  /* ======================= formulas, balancing, checking ======================= */
  /* "Na^+" and "SO4^2-" are ions: split the charge from the formula */
  function parseTerm(s) {
    const parts = String(s).split('^'), p = P(parts[0]);
    if (!p.ok) throw new Error('Bad formula ' + s + ': ' + p.error);
    let q = 0;
    if (parts[1]) { const m = /^(\d*)([+-])$/.exec(parts[1]); q = (m[1] ? +m[1] : 1) * (m[2] === '+' ? 1 : -1); }
    return { counts: p.counts, q };
  }
  function tallySide(terms) {   // terms: [[coef, formula, state?], ...]
    const t = {}; let q = 0;
    terms.forEach((x) => { const p = parseTerm(x[1]); Object.keys(p.counts).forEach((e) => { t[e] = (t[e] || 0) + p.counts[e] * x[0]; }); q += p.q * x[0]; });
    return { t, q };
  }
  function isBalanced(L, R) {
    const a = tallySide(L), b = tallySide(R);
    if (a.q !== b.q) return false;
    const ks = new Set(Object.keys(a.t).concat(Object.keys(b.t)));
    for (const e of ks) if ((a.t[e] || 0) !== (b.t[e] || 0)) return false;
    return true;
  }
  /* smallest whole-number coefficients, by solving the atom (and charge) equations; null if impossible */
  function solveCoefs(re, pr) {
    const sp = re.concat(pr), els = [], cnt = sp.map((s) => { const p = parseTerm(s); Object.keys(p.counts).forEach((e) => { if (els.indexOf(e) < 0) els.push(e); }); return p; });
    const sign = (i) => (i < re.length ? 1 : -1);
    const m = els.map((e) => sp.map((s, i) => (cnt[i].counts[e] || 0) * sign(i)));
    if (cnt.some((c) => c.q !== 0)) m.push(sp.map((s, i) => cnt[i].q * sign(i)));
    const nC = sp.length, piv = []; let r = 0;
    for (let c = 0; c < nC && r < m.length; c++) {
      let p = -1, best = 1e-9;
      for (let i = r; i < m.length; i++) if (Math.abs(m[i][c]) > best) { best = Math.abs(m[i][c]); p = i; }
      if (p < 0) continue;
      const tmp = m[r]; m[r] = m[p]; m[p] = tmp;
      const d = m[r][c]; m[r] = m[r].map((x) => x / d);
      for (let i = 0; i < m.length; i++) if (i !== r) { const fc = m[i][c]; if (Math.abs(fc) > 1e-12) m[i] = m[i].map((x, j) => x - fc * m[r][j]); }
      piv.push(c); r++;
    }
    const free = []; for (let c = 0; c < nC; c++) if (piv.indexOf(c) < 0) free.push(c);
    if (free.length !== 1) return null;
    const v = new Array(nC).fill(0); v[free[0]] = 1; piv.forEach((c, i) => { v[c] = -m[i][free[0]]; });
    for (let mult = 1; mult <= 240; mult++) {
      const w = v.map((x) => x * mult);
      if (w.every((x) => Math.abs(x - Math.round(x)) < 1e-6)) {
        const a = w.map(Math.round);
        if (a.every((x) => x > 0)) return a;
        if (a.every((x) => x < 0)) return a.map((x) => -x);
        return null;
      }
    }
    return null;
  }
  const termHtml = (x) => (x[0] > 1 ? x[0] + ' ' : '') + fm(x[1] + (x[2] ? '(' + x[2] + ')' : ''));
  const sideHtml = (L) => L.map(termHtml).join(' + ');
  /* checked equation: E([[2,'H2','g'],[1,'O2','g']], [[2,'H2O','l']]) */
  function E(L, R, arrow) {
    if (!isBalanced(L, R)) throw new Error('Unbalanced equation in unit 5 text: ' + sideHtml(L) + ' -> ' + sideHtml(R));
    return sideHtml(L) + ' ' + (arrow || '→') + ' ' + sideHtml(R);
  }
  const S = (L, R, arrow) => sideHtml(L) + ' ' + (arrow || '→') + ' ' + sideHtml(R);   // unchecked (skeleton or deliberately wrong equations)
  /* build term lists from formula lists plus solved coefficients */
  function terms(fs, co, sts) { return fs.map((x, i) => [co[i], x, sts ? sts[i] : undefined]); }
  function solved(re, pr, sts) { const co = solveCoefs(re, pr); if (!co) throw new Error('cannot balance ' + re + ' -> ' + pr); return { co, L: terms(re, co.slice(0, re.length), sts && sts.slice(0, re.length)), R: terms(pr, co.slice(re.length), sts && sts.slice(re.length)) }; }
  const plainEq = (re, pr, co) => re.map((x, i) => (co && co[i] > 1 ? co[i] + ' ' : '') + sub(x)).join(' + ') + ' → ' + pr.map((x, i) => (co && co[re.length + i] > 1 ? co[re.length + i] + ' ' : '') + sub(x)).join(' + ');
  const atomTotal = (x) => Object.values(P(x).counts).reduce((a, b) => a + b, 0);
  const ELNAME = { H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', Na: 'sodium', Mg: 'magnesium', Al: 'aluminum', S: 'sulfur', P: 'phosphorus', Cl: 'chlorine', K: 'potassium', Ca: 'calcium', Fe: 'iron', Cu: 'copper', Zn: 'zinc', Ba: 'barium', Pb: 'lead', Ag: 'silver', Br: 'bromine', I: 'iodine', Li: 'lithium', F: 'fluorine', Cr: 'chromium', Ni: 'nickel' };
  /* tally table (html) for a worked solution: rows = elements */
  function tallyTable(re, pr, co) {
    const L = terms(re, co.slice(0, re.length)), R = terms(pr, co.slice(re.length)), a = tallySide(L), b = tallySide(R);
    const els = Object.keys(a.t).concat(Object.keys(b.t).filter((e) => !(e in a.t)));
    return '<table class="dt"><thead><tr><th>Atom</th><th>Reactant side</th><th>Product side</th><th>Equal?</th></tr></thead><tbody>' +
      els.map((e) => '<tr><td>' + e + '</td><td>' + a.t[e] + '</td><td>' + b.t[e] + '</td><td>' + (a.t[e] === b.t[e] ? '✓' : '✗') + '</td></tr>').join('') + '</tbody></table>';
  }

  /* ======================= ions, compounds, solubility ======================= */
  const CAT = {}, AN = {};
  [['H', 'H', 1, 'hydrogen'], ['Li', 'Li', 1, 'lithium'], ['Na', 'Na', 1, 'sodium'], ['K', 'K', 1, 'potassium'], ['NH4', 'NH4', 1, 'ammonium', 1], ['Ag', 'Ag', 1, 'silver'],
    ['Mg', 'Mg', 2, 'magnesium'], ['Ca', 'Ca', 2, 'calcium'], ['Ba', 'Ba', 2, 'barium'], ['Sr', 'Sr', 2, 'strontium'], ['Zn', 'Zn', 2, 'zinc'], ['Cu', 'Cu', 2, 'copper(II)'],
    ['Pb', 'Pb', 2, 'lead(II)'], ['Ni', 'Ni', 2, 'nickel(II)'], ['Sn', 'Sn', 2, 'tin(II)'], ['Fe2', 'Fe', 2, 'iron(II)'], ['Fe3', 'Fe', 3, 'iron(III)'], ['Al', 'Al', 3, 'aluminum']]
    .forEach((a) => { CAT[a[0]] = { key: a[0], sym: a[1], q: a[2], name: a[3], poly: !!a[4], cat: true }; });
  [['Cl', 'Cl', 1, 'chloride'], ['Br', 'Br', 1, 'bromide'], ['I', 'I', 1, 'iodide'], ['F', 'F', 1, 'fluoride'], ['NO3', 'NO3', 1, 'nitrate', 1], ['CH3COO', 'CH3COO', 1, 'acetate', 1],
    ['OH', 'OH', 1, 'hydroxide', 1], ['SO4', 'SO4', 2, 'sulfate', 1], ['CO3', 'CO3', 2, 'carbonate', 1], ['CrO4', 'CrO4', 2, 'chromate', 1], ['PO4', 'PO4', 3, 'phosphate', 1], ['S', 'S', 2, 'sulfide']]
    .forEach((a) => { AN[a[0]] = { key: a[0], sym: a[1], q: a[2], name: a[3], poly: !!a[4] }; });
  const ionStr = (ion, sign) => ion.sym + '^' + (ion.q > 1 ? ion.q : '') + sign;
  const part = (ion, num) => (num === 1 ? ion.sym : (ion.poly ? '(' + ion.sym + ')' : ion.sym) + num);
  function compoundF(c, a) {
    if (c.key === 'H' && a.key === 'OH') return 'H2O';
    const gg = gcd(c.q, a.q);
    return part(c, a.q / gg) + part(a, c.q / gg);
  }
  const ACID = { HCl: 'hydrochloric acid', HNO3: 'nitric acid', H2SO4: 'sulfuric acid', H2CO3: 'carbonic acid', H2S: 'hydrogen sulfide', CH3COOH: 'acetic acid', HBr: 'hydrobromic acid', HI: 'hydroiodic acid' };
  function compName(c, a) {
    const fo = compoundF(c, a);
    if (c.key === 'H') return ACID[fo] || ('hydrogen ' + a.name);
    return c.name + ' ' + a.name;
  }
  function mk(ck, ak) { const c = CAT[ck], a = AN[ak], fo = compoundF(c, a); return { cat: c, an: a, f: fo, name: compName(c, a) }; }
  const ionsOf = (c, a) => { const gg = gcd(c.q, a.q); return [{ f: ionStr(c, '+'), n: a.q / gg, ion: c }, { f: ionStr(a, '-'), n: c.q / gg, ion: a }]; };

  const G1 = ['Li', 'Na', 'K', 'NH4'];
  const RULE = {
    nit: 'All nitrates (NO₃⁻) and acetates (CH₃COO⁻) are soluble.',
    g1: 'All compounds of group 1 ions (Li⁺, Na⁺, K⁺) and of ammonium (NH₄⁺) are soluble.',
    hal: 'Chlorides, bromides and iodides are soluble, except those of Ag⁺, Pb²⁺ and Hg₂²⁺.',
    sul: 'Sulfates are soluble, except those of Ba²⁺, Sr²⁺, Pb²⁺, Ca²⁺ and Ag⁺.',
    oh: 'Hydroxides and sulfides are insoluble, except with group 1, NH₄⁺, Ba²⁺, Sr²⁺ (and Ca²⁺, which is only slightly soluble).',
    ins: 'Carbonates, phosphates and chromates are insoluble, except with group 1 and NH₄⁺.',
    acid: 'Common acids (HCl, HNO₃, H₂SO₄) are strong electrolytes: they dissolve and split into ions.',
    fl: 'Fluorides of group 1 are soluble (a group 1 compound).'
  };
  /* solubility lookup: { sol, slight, rule } */
  function solInfo(c, a) {
    const yes = (r) => ({ sol: true, rule: RULE[r] }), no = (r) => ({ sol: false, rule: RULE[r] });
    if (c.key === 'H') return yes('acid');
    if (a.key === 'NO3' || a.key === 'CH3COO') return yes('nit');
    if (G1.indexOf(c.key) >= 0) return yes('g1');
    if (a.key === 'Cl' || a.key === 'Br' || a.key === 'I') return (c.key === 'Ag' || c.key === 'Pb') ? no('hal') : yes('hal');
    if (a.key === 'SO4') return ['Ba', 'Sr', 'Pb', 'Ca', 'Ag'].indexOf(c.key) >= 0 ? no('sul') : yes('sul');
    if (a.key === 'OH' || a.key === 'S') {
      if (c.key === 'Ba' || c.key === 'Sr') return yes('oh');
      if (c.key === 'Ca') return { sol: true, slight: true, rule: RULE.oh };
      return no('oh');
    }
    if (a.key === 'CO3' || a.key === 'PO4' || a.key === 'CrO4') return no('ins');
    if (a.key === 'F') return c.key === 'Ca' || c.key === 'Ba' || c.key === 'Pb' || c.key === 'Mg' ? { sol: false, rule: 'Most metal fluorides other than group 1 are insoluble (not on every sheet).' } : yes('g1');
    return yes('nit');
  }
  const ambiguous = (c, a) => (a.key === 'S' && ['Ca', 'Sr', 'Mg', 'Ba'].indexOf(c.key) >= 0) || (a.key === 'OH' && (c.key === 'Ca' || c.key === 'Sr')) || a.key === 'F';

  /* curated list of aqueous compounds the widgets let the student mix */
  const SALT_PAIRS = [['Na', 'Cl'], ['Na', 'NO3'], ['Na', 'SO4'], ['Na', 'CO3'], ['Na', 'PO4'], ['Na', 'OH'], ['Na', 'S'], ['Na', 'I'], ['Na', 'CrO4'],
    ['K', 'Cl'], ['K', 'NO3'], ['K', 'I'], ['K', 'CO3'], ['K', 'OH'], ['K', 'CrO4'], ['NH4', 'Cl'], ['NH4', 'NO3'], ['NH4', 'SO4'], ['NH4', 'CO3'],
    ['Ag', 'NO3'], ['Mg', 'Cl'], ['Mg', 'NO3'], ['Mg', 'SO4'], ['Zn', 'Cl'], ['Zn', 'NO3'], ['Zn', 'SO4'], ['Zn', 'CH3COO'], ['Cu', 'Cl'], ['Cu', 'NO3'], ['Cu', 'SO4'],
    ['Fe3', 'Cl'], ['Fe3', 'NO3'], ['Al', 'Cl'], ['Al', 'NO3'], ['Al', 'SO4'], ['Pb', 'NO3'], ['Ba', 'Cl'], ['Ba', 'NO3'], ['Ba', 'OH'], ['Ca', 'Cl'], ['Ca', 'NO3']];
  const ACID_PAIRS = [['H', 'Cl'], ['H', 'NO3'], ['H', 'SO4']];
  const COMPOUNDS = SALT_PAIRS.map((p) => Object.assign(mk(p[0], p[1]), { kind: p[1] === 'OH' ? 'base' : 'salt' })).concat(ACID_PAIRS.map((p) => Object.assign(mk(p[0], p[1]), { kind: 'acid' })));
  const SALTS = COMPOUNDS.filter((x) => x.kind === 'salt');
  const byF = (fo) => COMPOUNDS.find((x) => x.f === fo);
  COMPOUNDS.forEach((x) => { x.plain = sub(x.f) + '  (' + x.name + ')'; });

  /* species produced when cation c meets anion a: gases, water, solids or dissolved ions */
  function speciesOf(c, a) {
    const fo = compoundF(c, a);
    if (c.key === 'H' && a.key === 'OH') return [{ f: 'H2O', st: 'l' }];
    if (c.key === 'H' && a.key === 'CO3') return [{ f: 'H2O', st: 'l', from: 'H2CO3' }, { f: 'CO2', st: 'g', from: 'H2CO3' }];
    if (c.key === 'H' && a.key === 'S') return [{ f: 'H2S', st: 'g' }];
    if (c.key === 'NH4' && a.key === 'OH') return [{ f: 'NH3', st: 'g', from: 'NH4OH' }, { f: 'H2O', st: 'l', from: 'NH4OH' }];
    if (c.key === 'H' && a.key === 'CH3COO') return [{ f: 'CH3COOH', st: 'aq', weak: true }];
    const s = solInfo(c, a);
    return [{ f: fo, st: s.sol ? 'aq' : 's', ions: ionsOf(c, a), cat: c, an: a, info: s, name: compName(c, a) }];
  }
  const reactantSpecies = (A) => ({ f: A.f, st: 'aq', ions: ionsOf(A.cat, A.an), cat: A.cat, an: A.an, name: A.name });

  /* full analysis of mixing two aqueous compounds A and B */
  function analyze(A, B) {
    if (!A || !B || A.f === B.f) return { err: 'Pick two different compounds to mix.' };
    const res = { A, B, left: [reactantSpecies(A), reactantSpecies(B)] };
    if (A.cat.key === B.cat.key || A.an.key === B.an.key) {
      res.same = true; res.reacts = false; res.driving = [];
      res.why = A.cat.key === B.cat.key ? 'Both compounds contain the same cation (' + fm(ionStr(A.cat, '+')) + '), so swapping partners gives the same two compounds back. Nothing new can form.' :
        'Both compounds contain the same anion (' + fm(ionStr(A.an, '-')) + '), so swapping partners gives the same two compounds back. Nothing new can form.';
      res.ionsAll = []; res.right = []; res.coL = [1, 1]; res.coR = []; res.net = { L: [], R: [] };
      res.after = []; res.left.forEach((x) => x.ions.forEach((io) => { const e = res.after.find((u) => u.f === io.f); if (e) e.c += io.n; else res.after.push({ type: 'ion', f: io.f, c: io.n, ion: io.ion }); }));
      return res;
    }
    res.X = { cat: A.cat, an: B.an }; res.Y = { cat: B.cat, an: A.an };
    res.right = speciesOf(res.X.cat, res.X.an).concat(speciesOf(res.Y.cat, res.Y.an));
    const names = res.right.map((x) => x.f);
    if (names.length !== new Set(names).size) return { err: 'This pair makes two copies of the same product; pick another pair.' };
    const co = solveCoefs(res.left.map((x) => x.f), names);
    if (!co) return { err: 'This pair could not be balanced automatically; pick another pair.' };
    res.co = co;
    res.coL = co.slice(0, 2); res.coR = co.slice(2);
    res.molecular = { L: res.left.map((x, i) => [res.coL[i], x.f, x.st]), R: res.right.map((x, i) => [res.coR[i], x.f, x.st]) };
    const drv = [];
    if (res.right.some((x) => x.st === 's')) drv.push('precipitate');
    if (res.right.some((x) => x.st === 'g')) drv.push('gas');
    if (res.right.some((x) => x.f === 'H2O' && x.st === 'l' && !x.from)) drv.push('water');
    if (res.right.some((x) => x.weak)) drv.push('weak electrolyte');
    res.driving = drv; res.reacts = drv.length > 0 || res.right.some((x) => x.from);
    if (res.right.some((x) => x.from === 'NH4OH' || x.from === 'H2CO3') && drv.indexOf('gas') < 0) drv.push('gas');
    // complete ionic: split dissolved strong electrolytes
    const expand = (list, cos) => { const out = []; list.forEach((x, i) => { if (x.ions) x.ions.forEach((io) => out.push([cos[i] * io.n, io.f, 'aq'])); else out.push([cos[i], x.f, x.st]); }); return out; };
    const merge = (arr) => { const o = []; arr.forEach((t) => { const e = o.find((u) => u[1] === t[1] && u[2] === t[2]); if (e) e[0] += t[0]; else o.push(t.slice()); }); return o; };
    const cl = merge(expand(res.left, res.coL)), cr = merge(expand(res.right.map((x) => (x.st === 's' ? Object.assign({}, x, { ions: null }) : x)), res.coR));
    res.complete = { L: cl, R: cr };
    // spectators: ions on both sides
    const sp = [];
    cl.forEach((t) => { const u = cr.find((v) => v[1] === t[1] && v[2] === 'aq' && t[2] === 'aq'); if (u) sp.push({ f: t[1], c: Math.min(t[0], u[0]) }); });
    res.spectators = sp;
    const sub0 = (arr, side) => arr.map((t) => { const s = sp.find((x) => x.f === t[1] && t[2] === 'aq'); return [t[0] - (s ? s.c : 0), t[1], t[2]]; }).filter((t) => t[0] > 0);
    let nl = sub0(cl), nr = sub0(cr);
    const gg = nl.concat(nr).reduce((a, t) => gcd(a, t[0]), 0) || 1;
    nl = nl.map((t) => [t[0] / gg, t[1], t[2]]); nr = nr.map((t) => [t[0] / gg, t[1], t[2]]);
    res.net = { L: nl, R: nr };
    res.reacts = nl.length > 0;
    // particle lists for the beaker picture: what is in the beaker after mixing
    res.after = [];
    res.right.forEach((x, i) => {
      if (x.st === 'aq' && x.ions) x.ions.forEach((io) => res.after.push({ type: 'ion', f: io.f, c: res.coR[i] * io.n, ion: io.ion }));
      else if (x.st === 's') res.after.push({ type: 'solid', f: x.f, c: res.coR[i], ions: x.ions });
      else if (x.st === 'g') res.after.push({ type: 'gas', f: x.f, c: res.coR[i] });
      else res.after.push({ type: 'mol', f: x.f, c: res.coR[i] });
    });
    // merge identical ions (the same spectator can come from both products)
    const mm = []; res.after.forEach((t) => { const e = mm.find((u) => u.type === 'ion' && t.type === 'ion' && u.f === t.f); if (e) e.c += t.c; else mm.push(t); });
    res.after = mm;
    return res;
  }
  const chargeOf = (terms_) => tallySide(terms_).q;
  /* prints the three equations of an analysis (html strings) */
  function eqText(a) {
    const m = S(a.molecular.L, a.molecular.R);
    const ci = S(a.complete.L, a.complete.R);
    const net = a.net.L.length ? S(a.net.L, a.net.R) : 'No net reaction';
    return { m, ci, net };
  }

  /* ======================= activity series and single replacement ======================= */
  const SERIES = ['Li', 'K', 'Ba', 'Ca', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Au'];
  const SERIES_NAME = { Li: 'lithium', K: 'potassium', Ba: 'barium', Ca: 'calcium', Na: 'sodium', Mg: 'magnesium', Al: 'aluminum', Zn: 'zinc', Fe: 'iron', Ni: 'nickel', Sn: 'tin', Pb: 'lead', H: 'hydrogen', Cu: 'copper', Hg: 'mercury', Ag: 'silver', Au: 'gold' };
  const METAL_ION = { Li: 'Li', K: 'K', Ba: 'Ba', Ca: 'Ca', Na: 'Na', Mg: 'Mg', Al: 'Al', Zn: 'Zn', Fe: 'Fe2', Ni: 'Ni', Sn: 'Sn', Pb: 'Pb', Cu: 'Cu', Ag: 'Ag' };
  const HALOGENS = ['F2', 'Cl2', 'Br2', 'I2'], HAL_ANION = { F2: 'F', Cl2: 'Cl', Br2: 'Br', I2: 'I' };
  const rankOf = (s) => SERIES.indexOf(s);
  /* single replacement of a metal in the compound comp ({cat, an, f}); returns the verdict and the balanced equation */
  function singleMetal(sym, comp) {
    const rM = rankOf(sym), rC = rankOf(comp.cat.sym);
    const res = { sym, comp, rM, rC, reacts: rM < rC };
    const acid = comp.cat.key === 'H';
    if (!res.reacts) return res;
    const ion = CAT[METAL_ION[sym]], newF = compoundF(ion, comp.an), el = acid ? 'H2' : comp.cat.sym;
    const sv = solved([sym, comp.f], [newF, el], ['s', 'aq', 'aq', acid ? 'g' : 's']);
    res.newF = newF; res.el = el; res.eq = sv; res.ion = ion;
    return res;
  }
  function singleHalogen(hal, salt) {   // salt: {cat, an, f} halide
    const rH = HALOGENS.indexOf(hal), rS = HALOGENS.indexOf(salt.an.key + '2');
    const res = { hal, salt, rH, rS, reacts: rH < rS };
    if (!res.reacts) return res;
    const newAn = AN[HAL_ANION[hal]], newF = compoundF(salt.cat, newAn), el = salt.an.key + '2';
    res.newF = newF; res.el = el; res.eq = solved([hal, salt.f], [newF, el], [hal === 'Br2' ? 'l' : (hal === 'I2' ? 's' : 'g'), 'aq', 'aq', el === 'Br2' ? 'l' : (el === 'I2' ? 's' : 'g')]);
    return res;
  }
  const METAL_COMPOUNDS = [['Na', 'Cl'], ['Na', 'NO3'], ['K', 'NO3'], ['Ca', 'NO3'], ['Mg', 'Cl'], ['Mg', 'SO4'], ['Al', 'Cl'], ['Al', 'NO3'], ['Zn', 'Cl'], ['Zn', 'SO4'], ['Zn', 'NO3'], ['Fe2', 'Cl'], ['Fe2', 'SO4'],
    ['Ni', 'NO3'], ['Sn', 'Cl'], ['Pb', 'NO3'], ['Cu', 'Cl'], ['Cu', 'SO4'], ['Cu', 'NO3'], ['Ag', 'NO3'], ['H', 'Cl'], ['H', 'SO4']].map((p) => mk(p[0], p[1]));
  const HALIDES = [['Na', 'F'], ['Na', 'Cl'], ['K', 'Br'], ['Na', 'I'], ['K', 'I'], ['Mg', 'Br'], ['K', 'Cl'], ['Na', 'Br']].map((p) => mk(p[0], p[1]));

  /* ======================= pool of equations (formulas only; coefficients are solved in code) ======================= */
  const POOL = [
    { re: ['H2', 'O2'], pr: ['H2O'], type: 'syn' }, { re: ['N2', 'H2'], pr: ['NH3'], type: 'syn' }, { re: ['Al', 'O2'], pr: ['Al2O3'], type: 'syn' },
    { re: ['Fe', 'O2'], pr: ['Fe2O3'], type: 'syn' }, { re: ['Na', 'Cl2'], pr: ['NaCl'], type: 'syn' }, { re: ['Ca', 'N2'], pr: ['Ca3N2'], type: 'syn' },
    { re: ['Al', 'Cl2'], pr: ['AlCl3'], type: 'syn' }, { re: ['Li', 'N2'], pr: ['Li3N'], type: 'syn' }, { re: ['SO2', 'O2'], pr: ['SO3'], type: 'syn' },
    { re: ['CaO', 'H2O'], pr: ['Ca(OH)2'], type: 'syn' }, { re: ['Na', 'O2'], pr: ['Na2O'], type: 'syn' }, { re: ['K', 'Br2'], pr: ['KBr'], type: 'syn' }, { re: ['Mg', 'N2'], pr: ['Mg3N2'], type: 'syn' },
    { re: ['H2O'], pr: ['H2', 'O2'], type: 'dec' }, { re: ['KClO3'], pr: ['KCl', 'O2'], type: 'dec' }, { re: ['Al2O3'], pr: ['Al', 'O2'], type: 'dec' },
    { re: ['CaCO3'], pr: ['CaO', 'CO2'], type: 'dec' }, { re: ['NH3'], pr: ['N2', 'H2'], type: 'dec' }, { re: ['H2O2'], pr: ['H2O', 'O2'], type: 'dec' },
    { re: ['Ag2O'], pr: ['Ag', 'O2'], type: 'dec' }, { re: ['NaHCO3'], pr: ['Na2CO3', 'H2O', 'CO2'], type: 'dec' }, { re: ['Mg(OH)2'], pr: ['MgO', 'H2O'], type: 'dec' },
    { re: ['H2CO3'], pr: ['H2O', 'CO2'], type: 'dec' }, { re: ['Fe2O3'], pr: ['Fe', 'O2'], type: 'dec' },
    { re: ['Zn', 'HCl'], pr: ['ZnCl2', 'H2'], type: 'single' }, { re: ['Al', 'HCl'], pr: ['AlCl3', 'H2'], type: 'single' }, { re: ['Al', 'CuCl2'], pr: ['AlCl3', 'Cu'], type: 'single' },
    { re: ['Fe', 'CuSO4'], pr: ['FeSO4', 'Cu'], type: 'single' }, { re: ['Al', 'H2SO4'], pr: ['Al2(SO4)3', 'H2'], type: 'single' }, { re: ['Zn', 'AgNO3'], pr: ['Zn(NO3)2', 'Ag'], type: 'single' },
    { re: ['Li', 'MgBr2'], pr: ['LiBr', 'Mg'], type: 'single' }, { re: ['Cl2', 'NaBr'], pr: ['NaCl', 'Br2'], type: 'single' }, { re: ['Na', 'H2O'], pr: ['NaOH', 'H2'], type: 'single' },
    { re: ['Mg', 'Fe(NO3)3'], pr: ['Mg(NO3)2', 'Fe'], type: 'single' }, { re: ['Al', 'AgNO3'], pr: ['Al(NO3)3', 'Ag'], type: 'single' }, { re: ['Br2', 'KI'], pr: ['KBr', 'I2'], type: 'single' },
    { re: ['Pb(NO3)2', 'KI'], pr: ['PbI2', 'KNO3'], type: 'double' }, { re: ['AgNO3', 'CaCl2'], pr: ['AgCl', 'Ca(NO3)2'], type: 'double' }, { re: ['BaCl2', 'Na2SO4'], pr: ['BaSO4', 'NaCl'], type: 'double' },
    { re: ['FeCl3', 'NaOH'], pr: ['Fe(OH)3', 'NaCl'], type: 'double' }, { re: ['Na3PO4', 'CaCl2'], pr: ['Ca3(PO4)2', 'NaCl'], type: 'double' }, { re: ['H2SO4', 'NaOH'], pr: ['Na2SO4', 'H2O'], type: 'double', sub: 'neutralization' },
    { re: ['HCl', 'Ba(OH)2'], pr: ['BaCl2', 'H2O'], type: 'double', sub: 'neutralization' }, { re: ['Al(OH)3', 'HCl'], pr: ['AlCl3', 'H2O'], type: 'double', sub: 'neutralization' },
    { re: ['K2CO3', 'HCl'], pr: ['KCl', 'H2O', 'CO2'], type: 'double' }, { re: ['(NH4)2SO4', 'Ba(NO3)2'], pr: ['BaSO4', 'NH4NO3'], type: 'double' }, { re: ['Al2(SO4)3', 'NaOH'], pr: ['Al(OH)3', 'Na2SO4'], type: 'double' },
    { re: ['CH4', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C2H6', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C3H8', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' },
    { re: ['C4H10', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C2H4', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C2H2', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' },
    { re: ['C6H6', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C2H5OH', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }, { re: ['C5H12', 'O2'], pr: ['CO2', 'H2O'], type: 'comb' }
  ];
  POOL.forEach((p) => { p.co = solveCoefs(p.re, p.pr); if (!p.co) throw new Error('pool entry cannot be balanced: ' + p.re + ' -> ' + p.pr); p.L = terms(p.re, p.co.slice(0, p.re.length)); p.R = terms(p.pr, p.co.slice(p.re.length)); if (!isBalanced(p.L, p.R)) throw new Error('pool entry check failed'); });
  const TYPES = { syn: 'Synthesis', dec: 'Decomposition', single: 'Single replacement', double: 'Double replacement', comb: 'Combustion' };
  /* an independent classifier from the reactant/product pattern; used to check the hand-written type tags */
  function autoType(re, pr) {
    const isEl = (x) => /^[A-Z][a-z]?\d*$/.test(x), isHC = (x) => /^C\d*H\d+(OH)?$/.test(x);
    if (re.length === 1) return 'dec';
    if (re.indexOf('O2') >= 0 && re.some(isHC) && pr.indexOf('CO2') >= 0) return 'comb';
    if (pr.length === 1) return 'syn';
    if (re.length === 2 && isEl(re[0]) !== isEl(re[1])) return 'single';
    if (re.length === 2 && !isEl(re[0]) && !isEl(re[1])) return 'double';
    return '?';
  }
  POOL.forEach((p) => { if (autoType(p.re, p.pr) !== p.type) throw new Error('type tag mismatch for ' + p.re + ' -> ' + p.pr); });
  const poolAt = (i) => POOL[i];

  /* ======================= drawing helpers ======================= */
  const ELC = { H: '#f1f3f5', C: '#a0a8b2', N: '#74a7ff', O: '#ff8787', Cl: '#8ce99a', F: '#b2f2bb', Br: '#e8a33d', I: '#c3a6ff', S: '#ffe066', P: '#ffa94d', Na: '#d0bfff', K: '#e599f7', Mg: '#96f2d7', Ca: '#a5d8ff', Al: '#ced4da', Fe: '#ffc078', Cu: '#f4a261', Zn: '#a5b4c4', Ag: '#dee2e6', Pb: '#adb5bd', Ba: '#99e9f2', Li: '#eebefa', Hg: '#c0c8d0', Ni: '#8fd3b6', Sn: '#bdb7a8', Cr: '#c9b6a0' };
  function atom(b, x, y, el, r) {
    b.circle(x, y, r, { fill: ELC[el] || '#ffd8a8', stroke: '#495057', sw: 1 });
    b.text(x, y + 4.3, el, { size: 12, fill: '#111', weight: 600 });
  }
  /* atoms of a formula as a list of element symbols, in order of first appearance */
  function molAtoms(fo) { const c = P(fo).counts, out = []; Object.keys(c).forEach((e) => { for (let i = 0; i < c[e]; i++) out.push(e); }); return out; }
  /* flow layout of molecules in a panel: returns draw items and the height used */
  function flowMols(list, x0, y0, W, r) {
    const items = [], step = 2 * r + 2, gapM = 12, rowH = 2 * r + 10; let x = x0, y = y0 + r;
    list.forEach((sp) => {
      const at = molAtoms(sp.f), w = at.length * step - 2;
      for (let i = 0; i < sp.c; i++) { if (x > x0 && x + w > x0 + W) { x = x0; y += rowH; } items.push({ x, y, at }); x += w + gapM; }
      x += 10;
    });
    return { items, h: y + r - y0 };
  }
  /* a column of text lines drawn left aligned; returns nothing */
  function lines(b, x, y, arr, o) { arr.forEach((s, i) => b.text(x, y + i * ((o && o.lh) || 18), s, Object.assign({ anchor: 'start', size: 13 }, o))); }
  const soft = { g: '#a5d8ff', r: '#ffa8a8', y: '#ffe08a', gr: '#b2f2bb', v: '#d0bfff', t: '#99e9f2' };
  function blk(b, x, y, label, col, w) { w = w || 34; b.rect(x, y, w, 30, { fill: col, stroke: '#495057', sw: 1.2, rx: 5 }); b.text(x + w / 2, y + 20, label, { size: 15, fill: '#111', weight: 700 }); return x + w; }
  const BW = 34, BG = 3;
  /* an A-B pair drawn as two touching-but-separate blocks; returns the end x */
  function pair(b, x, y, l1, c1, l2, c2) { blk(b, x, y, l1, c1); blk(b, x + BW + BG, y, l2, c2); return x + 2 * BW + BG; }
  const sec = (title, blocks) => ({ title, blocks });

  /* ======================= diagrams ======================= */
  /* 2 H2 + O2 -> 2 H2O, drawn with atoms */
  function dgParticles() {
    const b = SV.make(680, 232, { title: 'Particle picture of 2 H2 + O2 forming 2 H2O', desc: 'Four hydrogen atoms and two oxygen atoms rearrange into two water molecules.' });
    b.rect(10, 8, 310, 206, { fill: C.panel2, stroke: C.line, sw: 1.5, rx: 10 });
    b.rect(370, 8, 300, 206, { fill: C.panel2, stroke: C.line, sw: 1.5, rx: 10 });
    b.text(165, 32, 'Reactants', { size: 15, weight: 700 }); b.text(520, 32, 'Products', { size: 15, weight: 700 });
    const H = (x, y) => atom(b, x, y, 'H', 10), O = (x, y) => atom(b, x, y, 'O', 13);
    // 2 H2
    H(48, 88); H(70, 88); H(112, 88); H(134, 88);
    b.text(160, 94, '+', { size: 22, weight: 700 });
    O(212, 88); O(240, 88);
    b.text(91, 130, '2 H_{2}', { size: 15, weight: 600 }); b.text(226, 130, 'O_{2}', { size: 15, weight: 600 });
    b.text(165, 172, '4 H atoms and 2 O atoms', { size: 14, fill: C.ink2 || C.muted });
    b.line(326, 100, 364, 100, { arrow: 'end', sw: 2.5 });
    // 2 H2O: O in the middle, two H below left and right
    [450, 580].forEach((cx) => { const cy = 76; O(cx, cy); H(cx - 21, cy + 24); H(cx + 21, cy + 24); });
    b.text(515, 130, '2 H_{2}O', { size: 15, weight: 600 });
    b.text(520, 172, '4 H atoms and 2 O atoms', { size: 14, fill: C.muted });
    b.text(165, 200, 'same atoms, new partners', { size: 12, fill: C.muted }); b.text(520, 200, 'same atoms, new partners', { size: 12, fill: C.muted });
    return b.html();
  }

  /* balancing method: 5 boxes */
  function dgBalanceSteps() {
    const b = SV.make(680, 190, { title: 'Steps for balancing an equation', desc: 'Write formulas, tally atoms, fix one element at a time, clear fractions, recount.' });
    const labels = ['1  Write the\ncorrect formulas', '2  Tally the atoms\non each side', '3  Change\ncoefficients', '4  Clear any\nfractions', '5  Recount every\natom to check'];
    const subs = ['never edit\nsubscripts', 'treat a\npolyatomic ion\nas one group', 'one element at\na time; H and O\nlast', 'multiply all by 2,\nthen reduce', 'both sides\nmust match'];
    const cols = ['#a5d8ff', '#b2f2bb', '#ffe08a', '#ffc9a8', '#d0bfff'];
    labels.forEach((t, i) => {
      const x = 8 + i * 133;
      b.box(x, 14, 122, 62, t, { size: 13, fill: cols[i], tc: '#111', stroke: '#495057' });
      subs[i].split('\n').forEach((s, j) => b.text(x + 61, 104 + j * 18, s, { size: 13, fill: C.muted }));
      if (i < 4) b.line(x + 124, 45, x + 131, 45, { arrow: 'end', sw: 2 });
    });
    return b.html();
  }

  /* general forms of the five reaction types: one drawing function per type (b = builder, y = top of the row) */
  const TYPE_DRAW = {
    syn: (b, y) => { let x = 200; blk(b, x, y, 'A', soft.g); x += BW + 12; b.text(x + 8, y + 21, '+', { size: 20, weight: 700 }); x += 26; blk(b, x, y, 'B', soft.r); b.line(x + BW + 12, y + 15, x + BW + 56, y + 15, { arrow: 'end', sw: 2 }); pair(b, x + BW + 70, y, 'A', soft.g, 'B', soft.r); },
    dec: (b, y) => { let x = 200; pair(b, x, y, 'A', soft.g, 'B', soft.r); b.line(x + 82, y + 15, x + 126, y + 15, { arrow: 'end', sw: 2 }); x += 140; blk(b, x, y, 'A', soft.g); b.text(x + BW + 20, y + 21, '+', { size: 20, weight: 700 }); blk(b, x + BW + 38, y, 'B', soft.r); },
    single: (b, y) => { let x = 200; blk(b, x, y, 'A', soft.g); b.text(x + BW + 16, y + 21, '+', { size: 20, weight: 700 }); x += BW + 32; pair(b, x, y, 'B', soft.r, 'C', soft.y); x += 2 * BW + BG; b.line(x + 10, y + 15, x + 54, y + 15, { arrow: 'end', sw: 2 }); x += 68; pair(b, x, y, 'A', soft.g, 'C', soft.y); b.text(x + 2 * BW + BG + 16, y + 21, '+', { size: 20, weight: 700 }); blk(b, x + 2 * BW + BG + 32, y, 'B', soft.r); },
    double: (b, y) => { let x = 200; pair(b, x, y, 'A', soft.g, 'B', soft.r); b.text(x + 2 * BW + BG + 14, y + 21, '+', { size: 20, weight: 700 }); x += 2 * BW + BG + 28; pair(b, x, y, 'C', soft.y, 'D', soft.gr); x += 2 * BW + BG; b.line(x + 10, y + 15, x + 50, y + 15, { arrow: 'end', sw: 2 }); x += 62; pair(b, x, y, 'A', soft.g, 'D', soft.gr); b.text(x + 2 * BW + BG + 14, y + 21, '+', { size: 20, weight: 700 }); pair(b, x + 2 * BW + BG + 28, y, 'C', soft.y, 'B', soft.r); },
    comb: (b, y) => { b.text(200, y + 21, 'C_{x}H_{y}  +  O_{2}', { size: 17, anchor: 'start', weight: 600 }); b.line(352, y + 15, 396, y + 15, { arrow: 'end', sw: 2 }); b.text(410, y + 21, 'CO_{2}  +  H_{2}O', { size: 17, anchor: 'start', weight: 600 }); b.text(560, y + 21, '(+ heat, light)', { size: 13, anchor: 'start', fill: C.muted }); }
  };
  function dgTypes() {
    const b = SV.make(680, 322, { title: 'General forms of the five reaction types', desc: 'Colored blocks show how the parts rearrange in synthesis, decomposition, single replacement, double replacement and combustion.' });
    ['syn', 'dec', 'single', 'double', 'comb'].forEach((t, i) => { const y = 24 + i * 58; b.text(12, y + 21, TYPES[t], { size: 15, anchor: 'start', weight: 700 }); TYPE_DRAW[t](b, y); });
    return b.html();
  }
  function dgTypeMini(t) {
    const b = SV.make(680, 66, { title: 'General form of ' + TYPES[t], desc: 'The general pattern for this reaction type.' });
    b.text(12, 40, TYPES[t], { size: 15, anchor: 'start', weight: 700 }); TYPE_DRAW[t](b, 18);
    return b.html();
  }

  /* the activity series as a vertical list */
  function dgSeries() {
    const b = SV.make(680, 478, { title: 'The activity series of metals and halogens', desc: 'Metals listed from most active at the top to least active at the bottom, with hydrogen marked, and the halogens F2 > Cl2 > Br2 > I2.' });
    const y0 = 44, pitch = 24;
    b.text(70, 24, 'most active', { size: 13, weight: 700 });
    b.line(70, 34, 70, 436, { arrow: 'end', sw: 2.5 });
    b.text(70, 458, 'least active', { size: 13, weight: 700 });
    SERIES.forEach((s, i) => {
      const hy = s === 'H';
      b.box(114, y0 + i * pitch, 160, 21, hy ? 'H  (hydrogen)' : s + '  ' + SERIES_NAME[s], { size: 13, weight: hy ? 700 : 500, fill: hy ? '#ffe08a' : C.panel2, tc: hy ? '#111' : C.ink, stroke: hy ? '#b87400' : C.line, sw: hy ? 2 : 1.2 });
    });
    const grp = (r0, r1, label, col) => { const ya = y0 + r0 * pitch, yb = y0 + r1 * pitch + 21; b.line(292, ya, 292, yb, { stroke: col, sw: 3 }); b.text(304, (ya + yb) / 2 + 4, label, { size: 13, anchor: 'start' }); };
    grp(0, 4, 'react with cold water', '#2457d6');
    grp(5, 11, 'react with acids (replace H)', '#0a7d4f');
    grp(13, 16, 'do not react with acids', '#b3261e');
    b.text(560, 24, 'Halogens', { size: 14, weight: 700 });
    b.line(520, 34, 520, 160, { arrow: 'end', sw: 2.5 });
    HALOGENS.forEach((hx, i) => b.box(540, 40 + i * 28, 110, 24, hx.replace('2', '_{2}') + '  ' + ({ F2: 'fluorine', Cl2: 'chlorine', Br2: 'bromine', I2: 'iodine' })[hx], { size: 13, weight: 500, fill: C.panel2, tc: C.ink, stroke: C.line, sw: 1.2 }));
    b.text(560, 178, 'F_{2} is the most active', { size: 12, fill: C.muted }); b.text(560, 195, 'halogen, I_{2} the least', { size: 12, fill: C.muted });
    return b.html();
  }
  /* compact series strip with two highlighted entries (used by the single replacement widget) */
  function stripSvg(items, free, inComp, labFree, labIn) {
    const w = 680, bw = 36, gap = 2, x0 = (w - items.length * (bw + gap) + gap) / 2, y = 60;
    const b = SV.make(w, 158, { title: 'Activity series strip', desc: 'The series with the free element (blue) and the element in the compound (red) marked.' });
    items.forEach((s, i) => {
      const x = x0 + i * (bw + gap), a = s === free, c = s === inComp && s !== free, hy = s === 'H';
      b.rect(x, y, bw, 30, { fill: a ? '#a5d8ff' : c ? '#ffa8a8' : hy ? '#ffe08a' : C.panel2, stroke: a || c ? '#111' : C.line, sw: a || c ? 2.4 : 1.2, rx: 4 });
      b.text(x + bw / 2, y + 20, s.replace('2', '_{2}'), { size: 13, fill: a || c || hy ? '#111' : C.ink, weight: a || c ? 800 : 500 });
    });
    const xc = (s) => x0 + items.indexOf(s) * (bw + gap) + bw / 2;
    const lab = (s, txt, top, col) => {
      const wd = SV.tw(txt, 13, 700), cx = Math.max(wd / 2 + 8, Math.min(w - wd / 2 - 8, xc(s)));
      b.text(cx, top ? 42 : 122, txt, { size: 13, weight: 700, fill: col });
      b.line(xc(s), top ? 50 : 92, xc(s), top ? 58 : 100, { stroke: col, sw: 2 });
    };
    if (free) lab(free, labFree, true, '#1c6dd0');
    if (inComp) lab(inComp, labIn, false, '#c92a2a');
    b.text(20, 150, 'most active', { size: 13, anchor: 'start', weight: 600 });
    b.text(660, 150, 'least active', { size: 13, anchor: 'end', weight: 600 });
    b.line(112, 145, 556, 145, { arrow: 'end', sw: 1.5, stroke: C.muted });
    return b.html();
  }

  /* the ion-swap picture for double replacement (Pb(NO3)2 + 2 KI) */
  function dgSwap() {
    const b = SV.make(680, 214, { title: 'Double replacement swaps partners', desc: 'The cations and anions of two dissolved compounds trade partners; matching colors follow each ion.' });
    const ion = (x, y, label, col, w) => { b.rect(x, y, w, 30, { fill: col, stroke: '#495057', sw: 1.2, rx: 5 }); b.text(x + w / 2, y + 20, label, { size: 14, fill: '#111', weight: 700 }); return x + w; };
    const y = 24, w1 = 56;
    ion(14, y, 'Pb^{2+}', soft.g, w1); ion(14 + w1 + 3, y, 'NO_{3}^{-}', soft.r, w1);
    b.text(150, y + 21, '+', { size: 20, weight: 700 });
    ion(172, y, 'K^{+}', soft.y, w1); ion(172 + w1 + 3, y, 'I^{-}', soft.gr, w1);
    b.line(300, y + 15, 352, y + 15, { arrow: 'end', sw: 2.5 });
    ion(374, y, 'Pb^{2+}', soft.g, w1); ion(374 + w1 + 3, y, 'I^{-}', soft.gr, w1);
    b.text(510, y + 21, '+', { size: 20, weight: 700 });
    ion(532, y, 'K^{+}', soft.y, w1); ion(532 + w1 + 3, y, 'NO_{3}^{-}', soft.r, w1);
    b.text(96, 82, 'reactants (both dissolved)', { size: 13, fill: C.muted }); b.text(520, 82, 'possible products', { size: 13, fill: C.muted });
    b.box(14, 100, 200, 44, '1  Swap the partners', { size: 13, fill: C.panel2, tc: C.ink, stroke: C.line });
    b.box(240, 100, 200, 44, '2  Balance the charges\n(crisscross)', { size: 13, fill: C.panel2, tc: C.ink, stroke: C.line });
    b.box(466, 100, 200, 44, '3  Look up each product\nin the solubility rules', { size: 13, fill: C.panel2, tc: C.ink, stroke: C.line });
    b.line(216, 122, 238, 122, { arrow: 'end', sw: 2 }); b.line(442, 122, 464, 122, { arrow: 'end', sw: 2 });
    b.text(340, 176, 'PbI_{2} is insoluble (a solid precipitate); KNO_{3} is soluble (stays dissolved).', { size: 14 });
    b.text(340, 198, 'At least one new solid, gas or water is needed for a reaction to happen.', { size: 13, fill: C.muted });
    return b.html();
  }

  /* which species are split into ions in an ionic equation */
  function dgSplit() {
    const b = SV.make(680, 270, { title: 'Which species split into ions', desc: 'A flowchart: only dissolved strong electrolytes are written as separate ions.' });
    b.box(190, 8, 300, 40, 'Look at one species in the equation', { size: 14, fill: C.panel2, tc: C.ink, stroke: C.line });
    b.box(20, 88, 300, 46, 'Is it (aq) AND an ionic compound,\nstrong acid or strong base?', { size: 13, fill: '#ffe08a', tc: '#111', stroke: '#b87400' });
    b.box(380, 88, 280, 46, 'Is it (s), (l), (g), H_{2}O,\nor a weak acid or base?', { size: 13, fill: '#ffe08a', tc: '#111', stroke: '#b87400' });
    b.line(300, 48, 170, 88, { arrow: 'end', sw: 2 }); b.line(380, 48, 520, 88, { arrow: 'end', sw: 2 });
    b.box(20, 176, 300, 62, 'SPLIT it into ions\nNaCl(aq) → Na^{+}(aq) + Cl^{-}(aq)', { size: 13, fill: '#b2f2bb', tc: '#111', stroke: '#2b8a3e' });
    b.box(380, 176, 280, 62, 'KEEP it together\nAgCl(s)   H_{2}O(l)   CO_{2}(g)', { size: 13, fill: '#ffc9c9', tc: '#111', stroke: '#c92a2a' });
    b.line(170, 134, 170, 176, { arrow: 'end', sw: 2 }); b.line(520, 134, 520, 176, { arrow: 'end', sw: 2 });
    b.text(184, 160, 'yes', { size: 13, anchor: 'start', weight: 700 }); b.text(534, 160, 'yes', { size: 13, anchor: 'start', weight: 700 });
    b.text(340, 262, 'Subscripts inside a polyatomic ion stay together: SO_{4}^{2-} is one ion.', { size: 13, fill: C.muted });
    return b.html();
  }

  /* decision flowchart for predicting products */
  function dgFlow() {
    const b = SV.make(680, 368, { title: 'Decision chart for predicting the products', desc: 'Start from the reactants, name the reaction type, write the products, then check the driving force.' });
    b.box(210, 6, 260, 38, 'What are the reactants?', { size: 15, fill: C.panel2, tc: C.ink, stroke: C.ink });
    const cols = [
      ['One\nreactant', 'Decomposition', 'AB → A + B', 'needs heat or\nelectricity;\nnames: oxide,\nCO_{2}, O_{2}', '#ffc9a8'],
      ['Two\nelements', 'Synthesis', 'A + B → AB', 'one product;\ncrisscross the\ncharges', '#a5d8ff'],
      ['Hydrocarbon\n+ O_{2}', 'Combustion', 'CO_{2} + H_{2}O', 'always these\ntwo products\n(plenty of O_{2})', '#ffe08a'],
      ['Element +\ncompound', 'Single repl.', 'A + BC → AC + B', 'activity series:\nno reaction if A\nis less active', '#b2f2bb'],
      ['Two\ncompounds', 'Double repl.', 'AB + CD → AD + CB', 'need a solid, gas\nor water; else\nno reaction', '#d0bfff']
    ];
    cols.forEach((c, i) => {
      const x = 8 + i * 134, w = 124;
      b.box(x, 84, w, 46, c[0], { size: 13, fill: C.panel2, tc: C.ink, stroke: C.line });
      b.line(340, 44, x + w / 2, 84, { arrow: 'end', sw: 1.5 });
      b.box(x, 160, w, 46, c[1], { size: 14, fill: c[4], tc: '#111', stroke: '#495057' });
      b.line(x + w / 2, 130, x + w / 2, 160, { arrow: 'end', sw: 1.5 });
      b.text(x + w / 2, 232, c[2], { size: 12, weight: 700 });
      c[3].split('\n').forEach((t, j) => b.text(x + w / 2, 256 + j * 17, t, { size: 12, fill: C.muted }));
    });
    b.text(340, 336, 'Last step for every type: balance the equation (atoms and charge) and check it.', { size: 14, weight: 600 });
    return b.html();
  }

  /* ======================= widgets ======================= */
  const svl = (s) => { const p = String(s).split('^'); return p[0].replace(/([A-Za-z)])(\d+)/g, '$1_{$2}') + (p[1] ? '^{' + p[1].replace('-', '−') + '}' : ''); };
  const setSel = (sel, v) => { sel.value = v; sel.dispatchEvent(new Event('change')); };
  const okMark = (ok) => '<span style="color:' + (ok ? GOOD : BAD) + ';font-weight:700">' + (ok ? '✓' : '✗') + '</span>';

  /* ---------- balancing widget ---------- */
  function balPic(re, pr, co) {
    const r = 10, nR = re.length;
    const Lf = flowMols(re.map((x, i) => ({ f: x, c: co[i] })), 22, 46, 276, r), Rf = flowMols(pr.map((x, i) => ({ f: x, c: co[nR + i] })), 382, 46, 276, r);
    const ph = 46 - 8 + Math.max(Lf.h, Rf.h) + 14, H = ph + 20;
    const b = SV.make(680, H, { title: 'Particle picture of the equation', desc: 'Molecules drawn as rows of atoms, reactants on the left and products on the right.' });
    b.rect(10, 8, 300, ph, { fill: C.panel2, stroke: C.line, sw: 1.5, rx: 10 }); b.rect(370, 8, 300, ph, { fill: C.panel2, stroke: C.line, sw: 1.5, rx: 10 });
    b.text(160, 30, 'Reactants', { size: 14, weight: 700 }); b.text(520, 30, 'Products', { size: 14, weight: 700 });
    b.line(318, 8 + ph / 2, 362, 8 + ph / 2, { arrow: 'end', sw: 2.5 });
    [Lf, Rf].forEach((F) => F.items.forEach((it) => it.at.forEach((el, j) => atom(b, it.x + r + j * (2 * r + 2), it.y, el, r))));
    return b.html();
  }
  function balanceBuild(root) {
    const cand = POOL.map((p, i) => ({ p, i })).filter((x) => x.p.re.concat(x.p.pr).every((fo) => atomTotal(fo) <= 7));
    const MAXC = 8; let cur = cand[0].p, co = [];
    const eqBox = h('div', { class: 'bw-eq', style: 'display:flex;flex-wrap:wrap;gap:.4rem .5rem;align-items:center;margin:.5rem 0;font-size:1.05em' });
    const tbl = h('div', { class: 'bw-tbl' }), msg = h('p', { class: 'bw-msg', style: 'font-weight:600' }), pic = h('div', { class: 'dg' });
    const coSpans = [];
    const totals = () => { const nR = cur.re.length; return { a: tallySide(cur.re.map((x, i) => [co[i], x])), b: tallySide(cur.pr.map((x, i) => [co[nR + i], x])) }; };
    const upd = () => {
      coSpans.forEach((s, i) => { s.textContent = co[i]; });
      const { a, b } = totals(), els = Object.keys(a.t).concat(Object.keys(b.t).filter((e) => !(e in a.t)));
      let all = true;
      tbl.innerHTML = '<table class="dt"><thead><tr><th>Atom</th><th>Reactant side</th><th>Product side</th><th>Check</th></tr></thead><tbody>' +
        els.map((e) => { const ok = a.t[e] === b.t[e]; if (!ok) all = false; return '<tr><td>' + e + '</td><td>' + a.t[e] + '</td><td>' + b.t[e] + '</td><td>' + okMark(ok) + ' ' + (ok ? 'equal' : 'not equal') + '</td></tr>'; }).join('') + '</tbody></table>';
      const gg = co.reduce((x, y) => gcd(x, y), 0);
      if (all && gg === 1) msg.innerHTML = okMark(true) + ' Balanced, and these are the smallest whole numbers.';
      else if (all) msg.innerHTML = okMark(false) + ' Every atom matches, but the coefficients can all be divided by ' + gg + '. Write the lowest whole-number ratio.';
      else msg.innerHTML = okMark(false) + ' Not balanced yet. Change coefficients (never subscripts) until every row says equal.';
      pic.innerHTML = balPic(cur.re, cur.pr, co);
    };
    const buildEq = () => {
      eqBox.innerHTML = ''; coSpans.length = 0;
      const all = cur.re.concat(cur.pr);
      all.forEach((fo, i) => {
        if (i === cur.re.length) eqBox.appendChild(h('span', { text: '→', style: 'font-size:1.3em;padding:0 .2rem' }));
        else if (i > 0) eqBox.appendChild(h('span', { text: '+' }));
        const cs = h('span', { text: co[i], style: 'display:inline-block;min-width:1.4em;text-align:center;font-weight:800;font-size:1.15em' });
        coSpans.push(cs);
        const dec = h('button', { class: 'btn small', 'aria-label': 'decrease the coefficient of ' + sub(fo), text: '−', onclick: () => { if (co[i] > 1) { co[i]--; upd(); } } });
        const inc = h('button', { class: 'btn small', 'aria-label': 'increase the coefficient of ' + sub(fo), text: '+', onclick: () => { if (co[i] < MAXC) { co[i]++; upd(); } } });
        eqBox.appendChild(h('span', { style: 'display:inline-flex;align-items:center;gap:.2rem;border:1px solid var(--line);border-radius:10px;padding:.15rem .3rem;background:var(--panel2)' }, dec, cs, inc, h('span', { html: fm(fo), style: 'font-weight:600;margin-left:.2rem' })));
      });
    };
    const load = (poolIdx) => { cur = POOL[poolIdx]; co = cur.re.concat(cur.pr).map(() => 1); buildEq(); upd(); };
    const sel = ctl.select('Equation', cand.map((x) => ({ v: x.i, t: plainEq(x.p.re, x.p.pr) + '   [' + TYPES[x.p.type] + ']' })), cand[0].i, (v) => load(+v));
    const bShow = ctl.button('Show the answer', () => { co = cur.co.slice(); upd(); }, 'small'), bReset = ctl.button('Reset all to 1', () => { co = co.map(() => 1); upd(); }, 'small');
    root.appendChild(ctl.row(sel, bShow, bReset));
    root.appendChild(h('p', { class: 'note', html: 'Use the − and + buttons to change a coefficient. The subscripts inside each formula can not be changed.' }));
    root.appendChild(eqBox); root.appendChild(msg); root.appendChild(tbl); root.appendChild(pic);
    root.appendChild(h('p', { class: 'note', html: 'In the picture each circle is an atom. Formula units of ionic compounds are drawn as a row of atoms. Real shapes differ.' }));
    root.__api = { load, answer: () => { co = cur.co.slice(); upd(); }, bump: (i, d) => { co[i] = Math.max(1, Math.min(MAXC, co[i] + d)); upd(); } };
    load(cand[0].i);
    const idxOf = (re0) => cand.find((x) => x.p.re.join() === re0).i;
    root.__idx = idxOf;
  }
  const balanceWidget = {
    t: 'widget', title: 'Balance it yourself', desc: 'Pick an equation, then change the coefficients with the + and − buttons. The atom table and the particle picture update at once.',
    build: balanceBuild,
    states: [
      { name: 'start H2 + O2', set(root) { root.__api.load(root.__idx('H2,O2')); } },
      { name: 'answer Fe + O2', set(root) { root.__api.load(root.__idx('Fe,O2')); root.__api.answer(); } },
      { name: 'partly balanced Al + HCl', set(root) { root.__api.load(root.__idx('Al,HCl')); root.__api.bump(0, 1); root.__api.bump(1, 5); } },
      { name: 'big CH4', set(root) { root.__api.load(root.__idx('CH4,O2')); root.__api.answer(); } },
      { name: 'oversized', set(root) { root.__api.load(root.__idx('Zn,HCl')); for (let i = 0; i < 4; i++) root.__api.bump(0, 2); } }
    ]
  };

  /* ---------- classify widget ---------- */
  const CLUE = {
    syn: 'Two or more reactants join to make <b>one</b> product (A + B → AB).',
    dec: '<b>One</b> reactant breaks into two or more products (AB → A + B).',
    single: 'A free <b>element</b> trades places with an element in a <b>compound</b> (A + BC → AC + B).',
    double: 'Two <b>compounds</b> swap partners (AB + CD → AD + CB).',
    comb: 'A hydrocarbon (or alcohol) burns in O₂ and makes CO₂ and H₂O.'
  };
  function classifyBuild(root) {
    let cur = 0, done = false, score = 0, tried = 0;
    const qBox = h('div', { class: 'cw-q', style: 'font-size:1.2em;text-align:center;margin:.6rem 0' }), btns = h('div', { class: 'btns' }), fb = h('div', { class: 'fb', 'aria-live': 'polite' }), dg = h('div', { class: 'dg' }), sc = h('p', { class: 'note' });
    const show = (i) => {
      cur = i; done = false; const p = POOL[i];
      qBox.innerHTML = E(p.L.map((t) => [t[0], t[1]]), p.R.map((t) => [t[0], t[1]]));
      fb.className = 'fb'; fb.innerHTML = ''; dg.innerHTML = ''; btns.querySelectorAll('button').forEach((x) => { x.disabled = false; });
    };
    const answer = (t) => {
      if (done) return; done = true; tried++; const p = POOL[cur], ok = t === p.type; if (ok) score++;
      btns.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      fb.className = 'fb ' + (ok ? 'ok' : 'no');
      fb.innerHTML = '<b>' + (ok ? 'Correct. ' : 'Not quite. ') + '</b>This is <b>' + TYPES[p.type].toLowerCase() + '</b>' + (p.sub ? ' (an acid-base neutralization, a special double replacement that makes water)' : '') + '. ' + CLUE[p.type];
      dg.innerHTML = dgTypeMini(p.type); sc.textContent = 'Score: ' + score + ' of ' + tried;
    };
    const next = () => { let i; do { i = rand.int(0, POOL.length - 1); } while (i === cur && POOL.length > 1); show(i); };
    Object.keys(TYPES).forEach((t) => btns.appendChild(h('button', { class: 'btn', text: TYPES[t], onclick: () => answer(t) })));
    root.appendChild(qBox); root.appendChild(btns); root.appendChild(fb); root.appendChild(dg);
    root.appendChild(h('div', { class: 'btns' }, ctl.button('New equation', next, 'primary'), sc));
    root.__api = { show, answer: (t) => answer(t) };
    show(rand.int(0, POOL.length - 1));
  }
  const idxPool = (re0) => POOL.findIndex((p) => p.re.join() === re0);
  const classifyWidget = {
    t: 'widget', title: 'Classify the reaction', desc: 'You get a balanced equation. Pick its type, then read the clue that gives it away.',
    build: classifyBuild,
    states: [
      { name: 'synthesis right', set(root) { root.__api.show(idxPool('Al,Cl2')); root.__api.answer('syn'); } },
      { name: 'combustion wrong', set(root) { root.__api.show(idxPool('C3H8,O2')); root.__api.answer('syn'); } },
      { name: 'neutralization', set(root) { root.__api.show(idxPool('H2SO4,NaOH')); root.__api.answer('double'); } },
      { name: 'single', set(root) { root.__api.show(idxPool('Zn,HCl')); root.__api.answer('single'); } },
      { name: 'decomposition', set(root) { root.__api.show(idxPool('KClO3')); root.__api.answer('dec'); } }
    ]
  };

  /* ---------- single replacement widget ---------- */
  function singleBuild(root) {
    const FREE = SERIES.filter((s) => s !== 'H' && s !== 'Au' && s !== 'Hg');
    const out = h('div', { class: 'sw-out' }), dg = h('div', { class: 'dg' });
    let mode = 'metal';
    const lbl = {};
    const selMode = ctl.select('Type', [{ v: 'metal', t: 'metal + compound' }, { v: 'hal', t: 'halogen + halide' }], 'metal', (v) => { mode = v; vis(); draw(); });
    const selMetal = ctl.select('Free metal', FREE.map((s) => ({ v: s, t: s + ' (' + SERIES_NAME[s] + ')' })), 'Zn', () => draw());
    const selComp = ctl.select('Compound (aq)', METAL_COMPOUNDS.map((c) => ({ v: c.f, t: sub(c.f) + ' (' + c.name + ')' })), 'CuSO4', () => draw());
    const selHal = ctl.select('Free halogen', HALOGENS.map((x) => ({ v: x, t: sub(x) })), 'Cl2', () => draw());
    const selSalt = ctl.select('Halide (aq)', HALIDES.map((c) => ({ v: c.f, t: sub(c.f) + ' (' + c.name + ')' })), 'NaBr', () => draw());
    const vis = () => { [selMetal, selComp].forEach((x) => { x.style.display = mode === 'metal' ? '' : 'none'; }); [selHal, selSalt].forEach((x) => { x.style.display = mode === 'hal' ? '' : 'none'; }); };
    const eqLine = (sv) => '<p style="text-align:center;font-size:1.1em;margin:.5rem 0"><b>' + E(sv.L, sv.R) + '</b></p>';
    function draw() {
      let html = '', svg = '';
      if (mode === 'metal') {
        const sym = selMetal.input.value, comp = METAL_COMPOUNDS.find((c) => c.f === selComp.input.value), res = singleMetal(sym, comp), cs = comp.cat.sym;
        const same = sym === cs;
        svg = stripSvg(SERIES, sym, cs, 'free metal', comp.cat.key === 'H' ? 'H in the acid' : 'metal in the compound');
        html += '<ol style="margin:.4rem 0;padding-left:1.2rem">' +
          '<li><b>Identify the pieces.</b> The free metal is ' + fm(sym) + ' (' + SERIES_NAME[sym] + '). In ' + fm(comp.f) + ' (' + comp.name + ') the element that could be replaced is ' + fm(cs) + '.</li>' +
          '<li><b>Compare activity.</b> ' + (same ? 'These are the same element, so there is nothing to replace.' : fm(sym) + ' is number ' + (res.rM + 1) + ' in the series and ' + fm(cs) + ' is number ' + (res.rC + 1) + ' (1 = most active). ' + (res.reacts ? fm(sym) + ' is <b>more active</b>, so it can replace ' + fm(cs) + '.' : fm(sym) + ' is <b>less active</b>, so it can not replace ' + fm(cs) + '.')) + '</li>';
        if (res.reacts) {
          const ion = res.ion, an = comp.an;
          html += '<li><b>Charges and formula.</b> ' + fm(sym) + ' becomes ' + fm(ionStr(ion, '+')) + ' and joins the anion ' + fm(ionStr(an, '-')) + ': ' + fm(res.newF) + '. The element that is pushed out is ' + (comp.cat.key === 'H' ? fm('H2') + ' gas (hydrogen is diatomic)' : fm(res.el)) + '.</li><li><b>Balance.</b></li></ol>' + eqLine(res.eq);
          html += '<p class="fb ok" style="display:block"><b>A reaction occurs.</b></p>';
        } else html += '<li><b>Answer.</b> <b>NR</b>: no reaction. ' + fm(sym) + ' + ' + fm(comp.f) + ' → NR</li></ol><p class="fb no" style="display:block"><b>No reaction.</b></p>';
        if (['Li', 'K', 'Ba', 'Ca', 'Na'].indexOf(sym) >= 0) html += '<p class="note">Real life: metals this active also react with the water in the solution. Tests that use the activity series still ask the replacement question, so answer it as above.</p>';
        if (sym === 'Fe') html += '<p class="note">In this guide iron forms Fe²⁺ in single replacement (iron(II) compounds).</p>';
      } else {
        const hal = selHal.input.value, salt = HALIDES.find((c) => c.f === selSalt.input.value), res = singleHalogen(hal, salt), hx = salt.an.key + '2';
        svg = stripSvg(HALOGENS, hal, hx, 'free halogen', 'halide ion\'s halogen');
        const same = hal === hx;
        html += '<ol style="margin:.4rem 0;padding-left:1.2rem"><li><b>Identify the pieces.</b> The free halogen is ' + fm(hal) + '. The halide in ' + fm(salt.f) + ' (' + salt.name + ') is ' + fm(ionStr(salt.an, '-')) + '.</li>' +
          '<li><b>Compare activity.</b> ' + (same ? 'Same halogen: nothing to replace.' : fm(hal) + ' is number ' + (res.rH + 1) + ' and ' + fm(hx) + ' is number ' + (res.rS + 1) + ' in F₂ > Cl₂ > Br₂ > I₂. ' + (res.reacts ? 'The free halogen is <b>more active</b>, so it takes the metal\'s partner.' : 'The free halogen is <b>less active</b>, so nothing happens.')) + '</li>';
        if (res.reacts) html += '<li><b>Products and balance.</b> The metal ion ' + fm(ionStr(salt.cat, '+')) + ' pairs with ' + fm(ionStr(AN[HAL_ANION[hal]], '-')) + ' and the displaced halogen is released as ' + fm(res.el) + '.</li></ol>' + eqLine(res.eq) + '<p class="fb ok" style="display:block"><b>A reaction occurs.</b></p>';
        else html += '<li><b>Answer.</b> <b>NR</b>: ' + fm(hal) + ' + ' + fm(salt.f) + ' → NR</li></ol><p class="fb no" style="display:block"><b>No reaction.</b></p>';
      }
      dg.innerHTML = svg; out.innerHTML = html;
    }
    root.appendChild(ctl.row(selMode, selMetal, selComp, selHal, selSalt)); vis();
    root.appendChild(dg); root.appendChild(out);
    root.__api = { set: (m, a, b) => { setSel(selMode.input, m); if (m === 'metal') { setSel(selMetal.input, a); setSel(selComp.input, b); } else { setSel(selHal.input, a); setSel(selSalt.input, b); } } };
    draw();
  }
  const singleWidget = {
    t: 'widget', title: 'Will it react? Activity series checker', desc: 'Choose a free metal (or halogen) and a compound. The checker compares their places in the series, then writes the balanced equation or NR.',
    build: singleBuild,
    states: [
      { name: 'Zn + CuSO4', set(r) { r.__api.set('metal', 'Zn', 'CuSO4'); } }, { name: 'Cu + ZnCl2 NR', set(r) { r.__api.set('metal', 'Cu', 'ZnCl2'); } },
      { name: 'Al + HCl', set(r) { r.__api.set('metal', 'Al', 'HCl'); } }, { name: 'Mg + Al2(SO4)3?', set(r) { r.__api.set('metal', 'Na', 'NaCl'); } },
      { name: 'Br2 + NaI', set(r) { r.__api.set('hal', 'Br2', 'NaI'); } }, { name: 'I2 + KBr NR', set(r) { r.__api.set('hal', 'I2', 'KBr'); } }
    ]
  };

  /* ---------- the beaker picture for mixing two solutions ---------- */
  const PALETTE = ['#4dabf7', '#ff6b6b', '#51cf66', '#fcc419', '#b197fc', '#ff922b', '#20c997', '#f783ac', '#a9e34b', '#868e96'];
  function beakerPic(an) {
    const kinds = [];
    const kindOf = (key, label, r, hollow) => { let kd = kinds.find((x) => x.key === key); if (!kd) { kd = { key, label, r, hollow, color: PALETTE[kinds.length % PALETTE.length] }; kinds.push(kd); } return kd; };
    const ionKind = (io) => kindOf(io.f, io.f, io.ion && io.ion.cat ? 7 : 9, false);
    const before = (sp, co) => { const out = []; sp.ions.forEach((io) => { for (let i = 0; i < co * io.n; i++) out.push(ionKind(io)); }); return out; };
    const bA = before(an.left[0], an.coL[0]), bB = before(an.left[1], an.coL[1]);
    const solid = [], aq = [], gas = [];
    an.after.forEach((t) => {
      if (t.type === 'ion') for (let i = 0; i < t.c; i++) aq.push(ionKind(t));
      else if (t.type === 'solid') for (let u = 0; u < t.c; u++) t.ions.forEach((io) => { for (let i = 0; i < io.n; i++) solid.push(ionKind(io)); });
      else if (t.type === 'gas') for (let i = 0; i < t.c; i++) gas.push(kindOf(t.f + '(g)', t.f + '(g)', 6, true));
      else for (let i = 0; i < t.c; i++) aq.push(kindOf(t.f, t.f + '(l)', 7, false));
    });
    const bx = [16, 206, 430], bw = [150, 150, 234], by = 44, BH = 172;
    const slotsFor = (W) => { const cols = Math.floor((W - 14) / 26), x0 = (W - (cols - 1) * 26) / 2, rows = Math.floor((BH - 36 - 10) / 24), out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * 26 + (((r * 7 + c * 13) % 5) - 2) * 1.1, y: BH - 4 - 16 - r * 24 + (((r * 3 + c * 5) % 5) - 2) * 1.1, r, c }); return out; };
    const shuffled = (arr, seed) => { const a = arr.slice(); let s = seed || 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    // legend first, to know the height
    const used = []; [bA, bB, solid, aq, gas].forEach((l) => l.forEach((x) => { if (used.indexOf(x) < 0) used.push(x); }));
    const leg = []; let cx = 18, ly = by + BH + 62;
    used.forEach((kd) => { const lab = kd.hollow ? svl(kd.label) : svl(kd.label), wd = 2 * kd.r + 8 + SV.tw(lab, 13) + 26; if (cx + wd > 664) { cx = 18; ly += 26; } leg.push({ kd, x: cx, y: ly, lab }); cx += wd; });
    const H = ly + 20;
    const b = SV.make(680, H, { title: 'Before and after mixing two solutions', desc: 'Two beakers of dissolved ions are combined; the beaker on the right shows which particles are present afterwards.' });
    const drawBeaker = (i, parts, solids, bubbles, label) => {
      const x = bx[i], W = bw[i];
      b.path('M' + x + ' ' + by + ' L' + x + ' ' + (by + BH) + ' L' + (x + W) + ' ' + (by + BH) + ' L' + (x + W) + ' ' + by, { stroke: C.ink, sw: 2.5 });
      b.rect(x + 4, by + 36, W - 8, BH - 40, { fill: '#d0ebff', stroke: 'none', sw: 0 });
      const slots = slotsFor(W), taken = [];
      solids.forEach((kd, j) => { if (j < slots.length) { taken.push(j); b.circle(x + slots[j].x, by + slots[j].y, kd.r, { fill: kd.color, stroke: '#333', sw: 1 }); } });
      const free = shuffled(slots.map((s, j) => j).filter((j) => taken.indexOf(j) < 0), 11 + parts.length);
      parts.forEach((kd, j) => { if (j < free.length) { const s = slots[free[j]]; b.circle(x + s.x, by + s.y, kd.r, { fill: kd.hollow ? 'none' : kd.color, stroke: '#333', sw: 1 }); } });
      bubbles.forEach((kd, j) => { b.circle(x + 40 + j * 24, by + 18, 6, { fill: '#ffffff', stroke: C.ink, sw: 1.5 }); });
      b.text(x + W / 2, by - 12, label, { size: 14, weight: 700 });
    };
    drawBeaker(0, bA, [], [], svl(an.A.f) + '(aq)'); drawBeaker(1, bB, [], [], svl(an.B.f) + '(aq)');
    b.text(190, by + 98, '+', { size: 26, weight: 700 }); b.line(372, by + 96, 412, by + 96, { arrow: 'end', sw: 2.5 });
    drawBeaker(2, aq, solid, gas, 'After mixing');
    const cap = an.same ? 'nothing new forms' : (an.right.some((x) => x.st === 's') ? svl(an.right.find((x) => x.st === 's').f) + '(s) settles at the bottom' : (an.right.some((x) => x.st === 'g') ? svl(an.right.find((x) => x.st === 'g').f) + '(g) bubbles escape' : (an.driving.indexOf('water') >= 0 || an.driving.indexOf('weak electrolyte') >= 0 ? 'water molecules form' : 'all ions stay dissolved: no reaction')));
    b.text(bx[2] + bw[2] / 2, by + BH + 26, cap, { size: 14, weight: 600 });
    leg.forEach((e) => { b.circle(e.x + e.kd.r, e.y - 4, e.kd.r, { fill: e.kd.hollow ? '#ffffff' : e.kd.color, stroke: e.kd.hollow ? C.ink : '#333', sw: e.kd.hollow ? 1.5 : 1 }); b.text(e.x + 2 * e.kd.r + 8, e.y, e.lab, { size: 13, anchor: 'start' }); });
    return b.html();
  }

  /* ---------- double replacement mixer ---------- */
  const compOptions = () => COMPOUNDS.map((c) => ({ v: c.f, t: sub(c.f) + ' (' + c.name + ')' }));
  function drivingText(a) {
    if (!a.reacts) return 'none';
    const d = a.driving.slice(); return d.join(' + ');
  }
  function mixBuild(root) {
    const out = h('div'), dg = h('div', { class: 'dg' });
    const sA = ctl.select('Solution 1', compOptions(), 'Pb(NO3)2', () => draw()), sB = ctl.select('Solution 2', compOptions(), 'KI', () => draw());
    function draw() {
      const A = byF(sA.input.value), B = byF(sB.input.value), a = analyze(A, B);
      if (a.err) { out.innerHTML = '<p class="fb no" style="display:block">' + a.err + '</p>'; dg.innerHTML = ''; return; }
      if (a.same) { out.innerHTML = '<p>' + a.why + '</p><p class="fb no" style="display:block"><b>No reaction.</b></p>'; dg.innerHTML = beakerPic(a); return; }
      const ion = (c) => fm(ionStr(c, '+')), an_ = (x) => fm(ionStr(x, '-'));
      let html = '<ol style="margin:.4rem 0;padding-left:1.2rem">';
      html += '<li><b>Ions in solution.</b> ' + fm(A.f) + ' gives ' + ion(A.cat) + ' and ' + an_(A.an) + '. ' + fm(B.f) + ' gives ' + ion(B.cat) + ' and ' + an_(B.an) + '.</li>';
      html += '<li><b>Swap partners and balance the charges.</b> ' + ion(A.cat) + ' + ' + an_(B.an) + ' → ' + fm(a.X.cat.key === 'H' && a.X.an.key === 'OH' ? 'HOH (water)' : compoundF(a.X.cat, a.X.an)) + ';   ' + ion(B.cat) + ' + ' + an_(A.an) + ' → ' + fm(compoundF(a.Y.cat, a.Y.an)) + '.</li>';
      html += '<li><b>Look up each product.</b></li></ol><div class="tablewrap"><table class="dt"><thead><tr><th>Product</th><th>Rule used</th><th>Result</th></tr></thead><tbody>';
      [a.X, a.Y].forEach((p) => {
        const sp = speciesOf(p.cat, p.an), s0 = sp[0];
        let rule, res;
        if (s0.info) { rule = s0.info.rule; res = s0.st === 's' ? '<b>insoluble</b>: solid (s)' : 'soluble: stays (aq)'; if (s0.info.slight) res = 'slightly soluble; treated as soluble here'; }
        else if (p.cat.key === 'H' && p.an.key === 'OH') { rule = 'H⁺ and OH⁻ combine to make water.'; res = 'H₂O(l): water forms'; }
        else if (p.cat.key === 'H' && p.an.key === 'CO3') { rule = 'H₂CO₃ is unstable: it falls apart into H₂O and CO₂.'; res = 'CO₂(g) bubbles off'; }
        else if (p.cat.key === 'H' && p.an.key === 'S') { rule = 'H₂S is a gas with a rotten-egg smell.'; res = 'H₂S(g)'; }
        else if (p.cat.key === 'NH4' && p.an.key === 'OH') { rule = 'NH₄OH falls apart into NH₃ and H₂O.'; res = 'NH₃(g) is released'; }
        else { rule = 'Acetic acid is a weak acid and stays mostly as molecules.'; res = 'weak acid: stays together'; }
        html += '<tr><td>' + fm(s0.info || sp.length === 1 ? s0.f : compoundF(p.cat, p.an)) + '</td><td>' + rule + '</td><td>' + res + '</td></tr>';
      });
      html += '</tbody></table></div>';
      const ok = a.net.L.length > 0;
      html += '<p class="fb ' + (ok ? 'ok' : 'no') + '" style="display:block"><b>' + (ok ? 'A reaction occurs' : 'No reaction') + '.</b> ' + (ok ? 'Driving force: ' + a.driving.join(' and ') + '.' : 'Both products stay dissolved, so every ion is a spectator.') + '</p>';
      html += '<p style="text-align:center;font-size:1.05em"><b>' + S(a.molecular.L, a.molecular.R) + '</b></p>';
      out.innerHTML = html; dg.innerHTML = beakerPic(a);
    }
    root.appendChild(ctl.row(sA, sB)); root.appendChild(out); root.appendChild(dg);
    root.__api = { set: (x, y) => { setSel(sA.input, x); setSel(sB.input, y); } };
    draw();
  }
  const mixWidget = {
    t: 'widget', title: 'Mix two solutions', desc: 'Pick two aqueous compounds. The mixer swaps the partners, looks up the solubility rules, says what happens, and draws the beaker before and after.',
    build: mixBuild,
    states: [
      { name: 'Pb(NO3)2 + KI', set(r) { r.__api.set('Pb(NO3)2', 'KI'); } }, { name: 'NaCl + KNO3 NR', set(r) { r.__api.set('NaCl', 'KNO3'); } },
      { name: 'Na2CO3 + HCl', set(r) { r.__api.set('Na2CO3', 'HCl'); } }, { name: 'Al2(SO4)3 + NaOH', set(r) { r.__api.set('Al2(SO4)3', 'NaOH'); } },
      { name: 'HNO3 + Ba(OH)2', set(r) { r.__api.set('HNO3', 'Ba(OH)2'); } }, { name: 'same cation', set(r) { r.__api.set('NaCl', 'NaNO3'); } }
    ]
  };

  /* ---------- net ionic step builder ---------- */
  function strikeSide(list, spect) {
    return list.map((t) => { const s = spect.find((x) => x.f === t[1] && t[2] === 'aq' && x.c === t[0]); const html = termHtml(t); return s ? '<span class="cx">' + html + '</span>' : html; }).join(' + ');
  }
  function netBuild(root) {
    const out = h('div'); let stage = 1;
    const sA = ctl.select('Solution 1', compOptions(), 'BaCl2', () => { stage = 1; draw(); }), sB = ctl.select('Solution 2', compOptions(), 'Na2SO4', () => { stage = 1; draw(); });
    const bNext = ctl.button('Next step', () => { stage = Math.min(4, stage + 1); draw(); }, 'primary'), bAll = ctl.button('Show all steps', () => { stage = 4; draw(); }, 'small'), bReset = ctl.button('Start over', () => { stage = 1; draw(); }, 'small');
    const line = (title, body) => '<div class="box" style="margin:.5rem 0"><h4 style="margin:0 0 .3rem">' + title + '</h4><div style="text-align:center;font-size:1.05em">' + body + '</div></div>';
    function draw() {
      const A = byF(sA.input.value), B = byF(sB.input.value), a = analyze(A, B);
      bNext.disabled = stage >= 4; bAll.disabled = stage >= 4; bReset.disabled = stage <= 1;
      if (a.err) { out.innerHTML = '<p class="fb no" style="display:block">' + a.err + '</p>'; return; }
      if (a.same) { out.innerHTML = '<p>' + a.why + '</p><p class="fb no" style="display:block"><b>No net reaction</b> (nothing new can form).</p>'; return; }
      const m = a.molecular, ci = a.complete;
      let html = line('Step 1: Molecular equation', S(m.L, m.R) + '<p class="note" style="margin:.3rem 0 0">Swap partners, write the formulas with the charges crisscrossed, balance, and add states from the solubility rules. Atoms balanced: ' + okMark(isBalanced(m.L.map((t) => [t[0], t[1]]), m.R.map((t) => [t[0], t[1]]))) + '</p>');
      if (stage >= 2) html += line('Step 2: Complete ionic equation', S(ci.L, ci.R) + '<p class="note" style="margin:.3rem 0 0">Split every dissolved ionic compound and strong acid or base into ions. Keep solids, liquids, gases and weak electrolytes together. Charge on the left: ' + chargeOf(ci.L) + '; on the right: ' + chargeOf(ci.R) + ' ' + okMark(chargeOf(ci.L) === chargeOf(ci.R)) + '</p>');
      if (stage >= 3) html += line('Step 3: Cancel the spectator ions', strikeSide(ci.L, a.spectators) + ' → ' + strikeSide(ci.R, a.spectators) + '<p class="note" style="margin:.3rem 0 0">Spectator ions are identical on both sides (struck out): ' + (a.spectators.length ? a.spectators.map((s) => fm(s.f)).join(', ') : 'none') + '.</p>');
      if (stage >= 4) {
        const nl = a.net.L.length;
        html += line('Step 4: Net ionic equation', nl ? '<b>' + S(a.net.L, a.net.R) + '</b><p class="note" style="margin:.3rem 0 0">Reduce to the smallest whole numbers. Atoms and charge both balance: ' + okMark(isBalanced(a.net.L, a.net.R)) + ' (charge ' + chargeOf(a.net.L) + ' = ' + chargeOf(a.net.R) + ')</p>' : '<b>No net reaction</b><p class="note" style="margin:.3rem 0 0">Every ion is a spectator, so nothing happens.</p>');
      }
      out.innerHTML = html;
    }
    root.appendChild(ctl.row(sA, sB)); root.appendChild(h('div', { class: 'btns' }, bNext, bAll, bReset)); root.appendChild(out);
    root.__api = { set: (x, y, st) => { setSel(sA.input, x); setSel(sB.input, y); stage = st; draw(); } };
    draw();
  }
  const netWidget = {
    t: 'widget', title: 'Build the net ionic equation', desc: 'Pick two solutions, then step through the molecular, complete ionic and net ionic equations. Spectator ions are struck out in step 3.',
    build: netBuild,
    states: [
      { name: 'BaCl2 + Na2SO4', set(r) { r.__api.set('BaCl2', 'Na2SO4', 4); } }, { name: 'step 2', set(r) { r.__api.set('AgNO3', 'NaCl', 2); } },
      { name: 'NaCl + KNO3 none', set(r) { r.__api.set('NaCl', 'KNO3', 4); } }, { name: 'Na2CO3 + HCl', set(r) { r.__api.set('Na2CO3', 'HCl', 4); } },
      { name: 'H2SO4 + Ba(OH)2', set(r) { r.__api.set('H2SO4', 'Ba(OH)2', 4); } }, { name: 'NH4Cl + NaOH', set(r) { r.__api.set('NH4Cl', 'NaOH', 4); } }
    ]
  };

  /* ======================= small content helpers ======================= */
  const dgm = (fn, caption, id) => ({ t: 'diagram', svg: fn, caption, id });
  const ones = (a) => a.map(() => 1);
  const skeleton = (re, pr) => S(terms(re, ones(re)), terms(pr, ones(pr)));
  const ST = { Al: 's', O2: 'g' };
  const letter = (i) => 'ABCD'[i];
  /* shuffled choices with the right one tracked: items = [text, ...], right = index of right text before shuffling */
  function mix(R, items, right) { const idx = R.shuffle(items.map((x, i) => i)); return { choices: idx.map((i) => items[i]), ans: idx.indexOf(right) }; }
  /* atoms of one element in c copies of formula fo */
  const nAtoms = (c, fo, el) => c * (P(fo).counts[el] || 0);

  /* ======================= TOPIC 1: writing and reading equations ======================= */
  const t1Mass = (() => { const a = MG.molarMass('Na'), c = MG.molarMass('Cl2'), s = MG.molarMass('NaCl'); return { a, c, s, left: 2 * a + c, right: 2 * s }; })();
  const topic1 = {
    id: 'u5-writing', title: 'Writing and reading equations', summary: 'Reactants, products, coefficients vs subscripts, state symbols, the seven diatomics, and why mass is conserved.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'A <b>chemical reaction</b> turns one set of substances into different substances. No atoms are created or destroyed: the atoms just <b>rearrange into new partners</b>. A <b>chemical equation</b> is the shorthand for that rearranging.' },
        dgm(dgParticles, 'Hydrogen and oxygen react to make water. The 4 H atoms and 2 O atoms on the left are the same 4 H atoms and 2 O atoms on the right, just bonded differently. The big numbers (coefficients) count whole molecules: 2 H₂ means two H₂ molecules.', 'u5-particles'),
        { t: 'key', items: [
          'An equation reads <b>reactants → products</b>. The arrow means "yields" or "produces". Reactants are on the left, products on the right.',
          'A <b>coefficient</b> (the big number in front) says how many whole units of that substance. It multiplies <b>every</b> atom in the formula.',
          'A <b>subscript</b> (the small number inside a formula) says how many atoms of that element are in <b>one</b> unit. Subscripts define the substance and are never changed when balancing.',
          'State symbols: <b>(s)</b> solid, <b>(l)</b> liquid, <b>(g)</b> gas, <b>(aq)</b> aqueous = dissolved in water.',
          '<b>Conservation of mass:</b> atoms are not created or destroyed, so the number of each kind of atom, and the total mass, is the same on both sides.'] },
        { t: 'table', caption: 'Symbols you must read fluently', head: ['Symbol', 'Meaning', 'Example'],
          rows: [['→', 'yields / produces', fm('2H2 + O2') + ' → ' + fm('2H2O')], ['+', 'plus (reactants joined, or products joined)', fm('Zn + 2HCl')], ['coefficient', 'how many units of the whole formula', '<b>3</b> ' + fm('H2O') + ' = 3 water molecules'],
            ['subscript', 'atoms of that element in one unit', fm('H2O') + ' has 2 H and 1 O'], ['(s) (l) (g) (aq)', 'physical state', fm('NaCl(aq)') + ' = salt dissolved in water'], ['Δ above the arrow', 'heat is added', fm('CaCO3(s)') + ' →<sup>Δ</sup> ' + fm('CaO(s) + CO2(g)')]] },
        { t: 'rule', title: 'Reading an equation: count with coefficient × subscript', html: MG.eq('<b>3</b> ' + fm('Ca(NO3)2') + ' → <b>3</b> Ca, <b>6</b> N (3 × 1 × 2), <b>18</b> O (3 × 3 × 2)') + 'Multiply the coefficient by the subscript, and by the number outside any parentheses.' }
      ]),
      sec('Diatomics and evidence', [
        { t: 'p', html: 'Seven elements are never found as single atoms. When they appear <b>free</b> (not in a compound) they are <b>diatomic molecules</b>: two atoms of the same element bonded together. This is the number one thing students forget when they write equations from words.' },
        { t: 'table', caption: 'The seven diatomic elements (memory trick: "Have No Fear Of Ice Cold Beer")', head: ['Element', 'Formula', 'Normal state'],
          rows: [['hydrogen', fm('H2'), 'gas'], ['nitrogen', fm('N2'), 'gas'], ['oxygen', fm('O2'), 'gas'], ['fluorine', fm('F2'), 'gas'], ['chlorine', fm('Cl2'), 'gas'], ['bromine', fm('Br2'), '<b>liquid</b>'], ['iodine', fm('I2'), '<b>solid</b>']], rowHead: false },
        { t: 'warn', items: [
          'Only the free element is diatomic. In a compound there is no extra 2: write ' + fm('NaCl') + ', not ' + fm('NaCl2') + '; ' + fm('H2O') + ' keeps its own subscript.',
          'Metals and the noble gases are written as single atoms: <b>Mg</b>, <b>Fe</b>, <b>He</b>, never Mg₂ or He₂. (Carbon is written <b>C</b>, sulfur <b>S</b>, phosphorus <b>P</b>.)',
          '"Oxygen" in a word equation means O₂ gas. "Oxide" in a name (aluminum oxide) means a compound with the ion O²⁻.'] },
        { t: 'table', caption: 'Evidence that a chemical reaction happened (a new substance formed)', head: ['Evidence', 'Example'],
          rows: [['Gas bubbles form (not boiling)', 'Zinc in hydrochloric acid fizzes: ' + fm('H2') + ' escapes'], ['A solid forms in a liquid (precipitate)', 'Two clear solutions mix and turn cloudy'], ['Color change', 'Iron rusts to a red-brown solid'],
            ['Temperature or light change', 'Magnesium burns with a bright white flame'], ['New odor', 'Rotten-egg smell of ' + fm('H2S')]], note: 'Melting, freezing, boiling and dissolving are <b>physical</b> changes: the substances are the same before and after. Evidence is a clue, but only a new substance proves a reaction.' }
      ]),
      sec('Worked examples', [
        { t: 'example', title: 'From words to a formula equation', problem: 'Write the balanced equation, with state symbols: <i>solid aluminum reacts with oxygen gas to form solid aluminum oxide.</i>',
          steps: [
            { h: 'Write each formula', html: 'Aluminum metal is a single atom: ' + MG.n(fm('Al')) + '. Oxygen is diatomic: ' + MG.n(fm('O2')) + '. Aluminum oxide is a compound of ' + fm('Al^3+') + ' and ' + fm('O^2-') + '; crisscross the charges to get ' + MG.n(fm('Al2O3')) + '.', why: 'The diatomic rule applies to the free element O₂, not to the oxide ion.' },
            { h: 'Write the skeleton', html: MG.eq(S([[1, 'Al', 's'], [1, 'O2', 'g']], [[1, 'Al2O3', 's']])), why: 'Not balanced yet: 1 Al and 2 O on the left, 2 Al and 3 O on the right.' },
            { h: 'Balance with coefficients', html: 'The O count is 2 and 3, so use a common multiple of 6: 3 O₂ and 2 Al₂O₃. Then 4 Al on the left. ' + tallyTable(['Al', 'O2'], ['Al2O3'], [4, 3, 2]) }
          ], answer: MG.eq(E([[4, 'Al', 's'], [3, 'O2', 'g']], [[2, 'Al2O3', 's']])) },
        { t: 'example', title: 'Reading an equation and checking conservation of mass', problem: 'For ' + MG.eq(E([[2, 'Na', 's'], [1, 'Cl2', 'g']], [[2, 'NaCl', 's']])) + 'say what each part means, then show that mass is conserved.',
          steps: [
            { h: 'Read it in words', html: 'Two atoms of sodium react with one molecule of chlorine gas to produce two formula units of sodium chloride. (Coefficients count units; Cl₂ has a subscript because chlorine is diatomic.)' },
            { h: 'Count the atoms', html: 'Left: 2 Na and 2 Cl (one Cl₂ has two atoms). Right: 2 NaCl has 2 Na and 2 Cl. ' + MG.n('Atoms match.') },
            { h: 'Compare the masses', html: 'Left: 2 × ' + MG.k(t1Mass.a.toFixed(2)) + ' + ' + MG.k(t1Mass.c.toFixed(2)) + ' = ' + MG.f(t1Mass.left.toFixed(2) + ' g/mol') + '.<br>Right: 2 × ' + MG.k(t1Mass.s.toFixed(2)) + ' = ' + MG.f(t1Mass.right.toFixed(2) + ' g/mol') + '.', why: 'Equal masses on both sides: the law of conservation of mass.' }
          ], answer: 'Atoms and mass are the same on both sides (' + t1Mass.left.toFixed(2) + ' g/mol of reactants and products).' },
        { t: 'example', title: 'Counting atoms with coefficients', problem: 'How many atoms of each element are shown by <b>2 ' + fm('Al2(SO4)3') + '</b>?',
          steps: [
            { h: 'One unit first', html: fm('Al2(SO4)3') + ': Al = 2; S = 1 × 3 = 3; O = 4 × 3 = 12.', why: 'The 3 outside the parentheses multiplies everything inside: the 1 S and the 4 O.' },
            { h: 'Multiply by the coefficient', html: 'Al: 2 × 2 = ' + MG.f(nAtoms(2, 'Al2(SO4)3', 'Al')) + '; S: 2 × 3 = ' + MG.f(nAtoms(2, 'Al2(SO4)3', 'S')) + '; O: 2 × 12 = ' + MG.f(nAtoms(2, 'Al2(SO4)3', 'O')) + '.' }
          ], answer: nAtoms(2, 'Al2(SO4)3', 'Al') + ' Al, ' + nAtoms(2, 'Al2(SO4)3', 'S') + ' S, ' + nAtoms(2, 'Al2(SO4)3', 'O') + ' O' }
      ]),
      sec('Practice', [
        { t: 'check', q: 'Which of these elements exists as a diatomic molecule when it is a free element?', choices: ['Helium', 'Bromine', 'Magnesium', 'Argon'], answer: 1, why: 'Bromine is Br₂ (a liquid). Helium and argon are noble gases (single atoms) and magnesium is a metal (single atoms in the formula).' },
        { t: 'check', q: 'How many oxygen atoms are shown by <b>2 ' + fm('Mg(NO3)2') + '</b>?', choices: ['6', '12', '4', '8'], answer: 1, why: '1 Mg(NO₃)₂ has 3 × 2 = 6 O. Two of them have 12 O. The coefficient multiplies the whole formula.', explain: ['That is only one Mg(NO₃)₂; you forgot the coefficient 2.', '', 'That counts only the oxygen atoms inside one nitrate.', 'You did not multiply by the 2 outside the parentheses.'] },
        { t: 'check', q: 'Which observation is the <b>best</b> evidence that a chemical reaction occurred?', choices: ['Ice melts in a drink', 'Salt dissolves in water', 'Two clear solutions are mixed and a white solid settles out', 'Water boils into steam'], answer: 2, why: 'A new solid appearing from clear solutions is a precipitate: a new substance. The other three are physical changes.' },
        { t: 'check', q: 'In a sealed flask 5.6 g of iron reacts completely with 3.2 g of sulfur to make iron(II) sulfide. What mass of iron(II) sulfide forms?', choices: ['2.4 g', '8.8 g', '5.6 g', '17.9 g'], answer: 1, why: 'Mass is conserved: 5.6 g + 3.2 g = 8.8 g of product.' },
        { t: 'drill', title: 'Count the atoms', make: (R) => {
          const fs = ['Ca(OH)2', 'Al2(SO4)3', 'Mg3(PO4)2', '(NH4)2SO4', 'Fe(NO3)3', 'C6H12O6', 'Al(OH)3', 'Cu(NO3)2', '(NH4)3PO4', 'Na2CO3', 'Ba(OH)2', 'Fe2(CO3)3'];
          const fo = R.pick(fs), c = R.int(2, 6), els = Object.keys(P(fo).counts), el = R.pick(els), ans = nAtoms(c, fo, el);
          return { q: 'How many <b>' + (ELNAME[el] || el) + '</b> atoms are shown by <b>' + c + ' ' + fm(fo) + '</b>?', ans, tol: 0.0001, hint: 'Atoms of that element in one unit (subscript, times any number outside parentheses), then times the coefficient.', show: fm(fo) + ' has ' + P(fo).counts[el] + ' ' + el + ' per unit; ' + c + ' × ' + P(fo).counts[el] + ' = ' + MG.f(ans) + '.' };
        } },
        { t: 'drill', title: 'Word to formula', make: (R) => {
          const items = [['hydrogen gas', 'H2'], ['nitrogen gas', 'N2'], ['oxygen gas', 'O2'], ['fluorine gas', 'F2'], ['chlorine gas', 'Cl2'], ['liquid bromine', 'Br2'], ['solid iodine', 'I2'], ['solid magnesium', 'Mg'], ['water', 'H2O'], ['carbon dioxide', 'CO2'], ['aluminum oxide', 'Al2O3'], ['solid sodium', 'Na']];
          const it = R.pick(items); return { q: 'Write the formula for <b>' + it[0] + '</b> (type it like H2O or Al2O3).', ans: it[1], hint: 'Free diatomic element: two atoms. Compounds: crisscross the charges.', show: 'The formula is ' + MG.f(fm(it[1])) + '.' };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 2: balancing ======================= */
  const solvedFor = (re, pr) => { const co = solveCoefs(re, pr); return { co, html: S(terms(re, co.slice(0, re.length)), terms(pr, co.slice(re.length))) }; };
  const bal = (a, b) => ({ L: a, R: b });
  const eqFull = (re, pr, sts) => { const sv = solved(re, pr, sts); return E(sv.L, sv.R); };
  const t2e1 = solveCoefs(['Fe', 'O2'], ['Fe2O3']), t2e2 = solveCoefs(['C4H10', 'O2'], ['CO2', 'H2O']), t2e3 = solveCoefs(['Al2(SO4)3', 'Ca(OH)2'], ['Al(OH)3', 'CaSO4']), t2e4 = solveCoefs(['Fe2O3', 'CO'], ['Fe', 'CO2']);
  const topic2 = {
    id: 'u5-balancing', title: 'Balancing equations', summary: 'The atom-inventory method with a tally table, polyatomic ions as groups, fractions then clear, and the common mistakes.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'Atoms are conserved, so a correct equation has <b>the same number of each atom on both sides</b>. To fix an unbalanced equation you may change only the <b>coefficients</b>. Changing a subscript changes which substance you are writing (H₂O is water, H₂O₂ is hydrogen peroxide).' },
        dgm(dgBalanceSteps, 'The five steps for balancing any equation. Step 1 happens before you balance: the formulas must be right.', 'u5-balsteps'),
        { t: 'key', items: [
          '<b>Atom inventory:</b> list every element, count it on each side (multiply coefficient × subscript × any parentheses), and update the tally after every change.',
          'Balance elements that appear in <b>one</b> compound on each side first. Leave <b>O and H</b> (they are usually in many formulas) and any <b>free element</b> for last: changing a free element\'s coefficient disturbs nothing else.',
          'If a <b>polyatomic ion</b> (SO₄²⁻, NO₃⁻, OH⁻, PO₄³⁻) is unchanged across the arrow, count it as <b>one group</b> instead of counting its atoms separately.',
          'If you get stuck with a fraction (such as 7/2 O₂), <b>multiply every coefficient</b> by the denominator to clear it.',
          'Finish: recount every atom, and reduce to the <b>smallest whole numbers</b>. A coefficient of 1 is not written.'] },
        { t: 'cols', cols: [
          [{ t: 'html', html: '<p><b>Start:</b> ' + S([[1, 'Fe'], [1, 'O2']], [[1, 'Fe2O3']]) + '</p>' + tallyTable(['Fe', 'O2'], ['Fe2O3'], [1, 1, 1]) }],
          [{ t: 'html', html: '<p><b>Balanced:</b> ' + E([[4, 'Fe'], [3, 'O2']], [[2, 'Fe2O3']]) + '</p>' + tallyTable(['Fe', 'O2'], ['Fe2O3'], [4, 3, 2]) }]
        ] },
        { t: 'warn', title: 'Common mistakes', items: [
          'Changing a subscript (writing H₂O₂ to balance O). Only coefficients change.',
          'Forgetting to multiply the coefficient across the <b>whole</b> formula, including everything inside parentheses: 2 Ca(OH)₂ has 2 Ca, <b>4</b> O and <b>4</b> H.',
          'Writing a free diatomic element as one atom (O instead of O₂) or giving a compound an extra 2.',
          'Stopping when the atoms match but the coefficients share a factor (2, 2, 4 should be 1, 1, 2).',
          'Balancing H and O first in a combustion equation, which forces fractions. Do C first, then H, then O last.'] }
      ]),
      sec('Explore', [
        balanceWidget
      ]),
      sec('Worked examples', [
        { t: 'example', title: 'Atom inventory with a tally table', problem: 'Balance ' + MG.eq(S([[1, 'Fe']], [[1, 'Fe2O3']]).replace(' →', ' + O<sub>2</sub> →')),
          steps: [
            { h: 'Tally the start', html: tallyTable(['Fe', 'O2'], ['Fe2O3'], [1, 1, 1]) + 'Fe is 1 vs 2 and O is 2 vs 3: both are off.' },
            { h: 'Fix O (odd and even) with a common multiple', html: 'The O counts are 2 and 3, so aim for 6 on both sides: ' + MG.n('3 O₂') + ' on the left and ' + MG.n('2 Fe₂O₃') + ' on the right. Now O is 6 vs 6.' },
            { h: 'Fix Fe', html: 'The right side now has 4 Fe, so put ' + MG.n('4') + ' in front of Fe.' },
            { h: 'Recount', html: tallyTable(['Fe', 'O2'], ['Fe2O3'], t2e1) + 'The coefficients 4, 3, 2 share no common factor.' }
          ], answer: MG.eq(E([[4, 'Fe', 's'], [3, 'O2', 'g']], [[2, 'Fe2O3', 's']])) },
        { t: 'example', title: 'Combustion: fractions, then clear', problem: 'Balance the complete combustion of butane: ' + MG.eq(S([[1, 'C4H10'], [1, 'O2']], [[1, 'CO2'], [1, 'H2O']])),
          steps: [
            { h: 'Balance C, then H', html: 'Start with 1 C₄H₁₀: it has 4 C and 10 H. So make ' + MG.n('4 CO₂') + ' (4 C) and ' + MG.n('5 H₂O') + ' (10 H).' },
            { h: 'Balance O last', html: 'Right side O: 4 × 2 + 5 × 1 = 13. Each O₂ supplies 2, so the O₂ coefficient is ' + MG.n('13/2') + '.', why: 'A fraction is fine as a middle step.' },
            { h: 'Clear the fraction', html: 'Multiply every coefficient by 2: 2 C₄H₁₀, 13 O₂, 8 CO₂, 10 H₂O.' },
            { h: 'Recount', html: tallyTable(['C4H10', 'O2'], ['CO2', 'H2O'], t2e2) }
          ], answer: MG.eq(E([[2, 'C4H10', 'g'], [13, 'O2', 'g']], [[8, 'CO2', 'g'], [10, 'H2O', 'g']])) },
        { t: 'example', title: 'Polyatomic ions as groups', problem: 'Balance ' + MG.eq(S([[1, 'Al2(SO4)3'], [1, 'Ca(OH)2']], [[1, 'Al(OH)3'], [1, 'CaSO4']])),
          steps: [
            { h: 'Notice the groups', html: 'SO₄ and OH appear as intact groups on both sides, so count Al, Ca, SO₄ and OH instead of S, O and H.' },
            { h: 'Balance Al and SO₄', html: 'Al₂(SO₄)₃ has 2 Al and 3 SO₄. Use ' + MG.n('2 Al(OH)₃') + ' (2 Al) and ' + MG.n('3 CaSO₄') + ' (3 SO₄).' },
            { h: 'Balance Ca and OH', html: '3 CaSO₄ needs ' + MG.n('3 Ca(OH)₂') + ' (3 Ca). Check OH: left 3 × 2 = 6, right 2 × 3 = 6.' },
            { h: 'Recount', html: tallyTable(['Al2(SO4)3', 'Ca(OH)2'], ['Al(OH)3', 'CaSO4'], t2e3) }
          ], answer: MG.eq(E([[1, 'Al2(SO4)3', 'aq'], [3, 'Ca(OH)2', 'aq']], [[2, 'Al(OH)3', 's'], [3, 'CaSO4', 's']])) },
        { t: 'example', title: 'Stretch: two oxygen sources', problem: 'Balance the reaction used in a blast furnace: ' + MG.eq(S([[1, 'Fe2O3'], [1, 'CO']], [[1, 'Fe'], [1, 'CO2']])),
          steps: [
            { h: 'Tally', html: 'Left: Fe 2, C 1, O 3 + 1 = 4. Right: Fe 1, C 1, O 2.' },
            { h: 'Balance Fe, then C', html: 'Put ' + MG.n('2 Fe') + ' on the right. Carbon is 1 on the left; try CO₂ as the carbon carrier, but the O count decides.' },
            { h: 'Balance O last', html: 'The 3 O from Fe₂O₃ must all end up in CO₂, so we need 3 CO to pick them up: ' + MG.n('3 CO') + ' on the left gives C = 3, so ' + MG.n('3 CO₂') + ' on the right.' },
            { h: 'Recount', html: tallyTable(['Fe2O3', 'CO'], ['Fe', 'CO2'], t2e4) }
          ], answer: MG.eq(E([[1, 'Fe2O3', 's'], [3, 'CO', 'g']], [[2, 'Fe', 's'], [3, 'CO2', 'g']])) }
      ]),
      sec('Practice', [
        { t: 'check', q: 'A student balances H₂ + O₂ → H₂O by rewriting the product as H₂O₂. What is wrong?', choices: ['Nothing, H₂O₂ balances the oxygen.', 'She changed a subscript, which changes the substance (H₂O₂ is hydrogen peroxide, not water).', 'Oxygen should be written O, not O₂.', 'Hydrogen is not diatomic.'], answer: 1, why: 'Only coefficients may be changed. The correct fix is ' + E([[2, 'H2'], [1, 'O2']], [[2, 'H2O']]) + '.' },
        { t: 'check', q: 'What is the <b>sum of all coefficients</b> when ' + fm('Al + O2 → Al2O3') + ' is balanced with the smallest whole numbers?', choices: ['5', '7', '9', '12'], answer: 2, why: '4 + 3 + 2 = 9 (' + E([[4, 'Al'], [3, 'O2']], [[2, 'Al2O3']]) + ').' },
        (() => { const good = [3, 2, 1, 6], opts = [good, [1, 1, 1, 1], [3, 2, 1, 3], [3, 2, 1, 5]]; opts.forEach((o, i) => { const ok = isBalanced([[o[0], 'Ca(OH)2'], [o[1], 'H3PO4']], [[o[2], 'Ca3(PO4)2'], [o[3], 'H2O']]); if (ok !== (i === 0)) throw new Error('t2 check balance'); });
          return { t: 'check', q: 'Which coefficients (in order) balance ' + fm('Ca(OH)2 + H3PO4 → Ca3(PO4)2 + H2O') + '?', choices: opts.map((o) => o.join(', ')), answer: 0, why: 'Treat PO₄ and OH as groups. 3 Ca needs 3 Ca(OH)₂ (6 OH), 2 PO₄ needs 2 H₃PO₄ (6 H), and 6 OH + 6 H make 6 H₂O. ' + E([[3, 'Ca(OH)2'], [2, 'H3PO4']], [[1, 'Ca3(PO4)2'], [6, 'H2O']]) }; })(),
        { t: 'check', q: 'You are balancing a combustion of a hydrocarbon and need ' + MG.n('5/2') + ' O₂. What do you do?', choices: ['Write O₂.₅', 'Change the product subscripts', 'Multiply every coefficient by 2 so no fraction remains', 'Leave the fraction in the final answer'], answer: 2, why: 'Coefficients must be whole numbers in the final equation, so multiply them all by the denominator.' },
        { t: 'drill', title: 'One coefficient', make: (R) => {
          const p = R.pick(POOL), all = p.re.concat(p.pr), i = R.int(0, all.length - 1), co = p.co;
          return { q: 'Balance with the smallest whole numbers: ' + MG.eq(skeleton(p.re, p.pr)) + 'What is the coefficient of <b>' + fm(all[i]) + '</b>?', ans: co[i], tol: 0.0001, hint: 'Tally each element; leave O and H until last.', show: MG.eq(E(p.L, p.R)) + 'The coefficient of ' + fm(all[i]) + ' is ' + MG.f(co[i]) + '.' };
        } },
        { t: 'drill', title: 'Sum of the coefficients', make: (R) => {
          const p = R.pick(POOL), sum = p.co.reduce((a, b) => a + b, 0);
          return { q: 'Balance with the smallest whole numbers: ' + MG.eq(skeleton(p.re, p.pr)) + 'What is the <b>sum of all the coefficients</b>? (Count a missing coefficient as 1.)', ans: sum, tol: 0.0001, hint: 'Balance first, then add every coefficient, including the 1s.', show: MG.eq(E(p.L, p.R)) + 'Sum = ' + p.co.join(' + ') + ' = ' + MG.f(sum) + '.' };
        } },
        { t: 'drill', title: 'Combustion of an alkane', make: (R) => {
          const nC = R.int(3, 9), fo = 'C' + nC + 'H' + (2 * nC + 2), co = solveCoefs([fo, 'O2'], ['CO2', 'H2O']);
          return { q: 'Balance the complete combustion of ' + fm(fo) + ' with the smallest whole numbers: ' + MG.eq(skeleton([fo, 'O2'], ['CO2', 'H2O'])) + 'What is the coefficient of <b>' + fm('O2') + '</b>?', ans: co[1], tol: 0.0001, hint: 'C first (CO₂ = ' + nC + ' per ' + fo + '), then H (H₂O = ' + (nC + 1) + '), then O. If you get a fraction, double everything.', show: MG.eq(E(terms([fo, 'O2'], co.slice(0, 2)), terms(['CO2', 'H2O'], co.slice(2)))) + 'The O₂ coefficient is ' + MG.f(co[1]) + '.' };
        } },
        { t: 'drill', title: 'All the coefficients', make: (R) => {
          const p = R.pick(POOL.filter((x) => x.re.length + x.pr.length <= 4));
          return { q: 'Balance with the smallest whole numbers and type the coefficients in order, separated by commas (use 1 where there is none): ' + MG.eq(skeleton(p.re, p.pr)), ans: [p.co.join(','), p.co.join(' ')], hint: 'Example format: 2,1,2', show: MG.eq(E(p.L, p.R)) + 'Coefficients: ' + MG.f(p.co.join(', ')) };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 3: types of reactions ======================= */
  const tc1 = solved(['Ca', 'N2'], ['Ca3N2'], ['s', 'g', 's']), tc2 = solved(['MgCO3'], ['MgO', 'CO2'], ['s', 's', 'g']), tc3 = solved(['C3H6', 'O2'], ['CO2', 'H2O'], ['g', 'g', 'g', 'g']), tc4 = solved(['HNO3', 'KOH'], ['KNO3', 'H2O'], ['aq', 'aq', 'aq', 'l']);
  const topic3 = {
    id: 'u5-types', title: 'Types of reactions', summary: 'Synthesis, decomposition, single and double replacement, combustion and neutralization: how to recognize each and predict simple products.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'Almost every equation on the test is one of five types. You can name the type just by looking at the <b>reactants</b>: how many are there, and are they elements or compounds?' },
        dgm(dgTypes, 'The five patterns. Same color = same piece moving. In replacement reactions a piece moves to a new partner.', 'u5-types'),
        { t: 'key', items: [
          '<b>Synthesis (combination):</b> A + B → AB. Two or more reactants, <b>one</b> product.',
          '<b>Decomposition:</b> AB → A + B. <b>One</b> reactant, two or more products.',
          '<b>Single replacement:</b> A + BC → AC + B. A free <b>element</b> + a compound; the element takes the place of one in the compound.',
          '<b>Double replacement:</b> AB + CD → AD + CB. <b>Two compounds</b> swap partners (cations and anions trade).',
          '<b>Combustion:</b> a fuel (usually a hydrocarbon, C<sub>x</sub>H<sub>y</sub>) + O₂ → CO₂ + H₂O (complete combustion, with plenty of oxygen).',
          '<b>Acid-base neutralization</b> is a double replacement: acid + base → salt + water.'] },
        { t: 'table', caption: 'Recognize the type from the reactants', head: ['Look at the reactants', 'Type', 'Example'],
          rows: [['one reactant', 'decomposition', fm('2H2O → 2H2 + O2')], ['two elements, or element + compound that gives <b>one</b> product', 'synthesis', fm('2Na + Cl2 → 2NaCl')], ['hydrocarbon (C, H) + O₂, products CO₂ and H₂O', 'combustion', fm('CH4 + 2O2 → CO2 + 2H2O')],
            ['free element + compound', 'single replacement', fm('Zn + 2HCl → ZnCl2 + H2')], ['two compounds (ions swap)', 'double replacement', fm('AgNO3 + NaCl → AgCl + NaNO3')], ['acid + base (H⁺ and OH⁻)', 'double replacement (neutralization)', fm('HCl + NaOH → NaCl + H2O')]] },
        { t: 'warn', items: ['A hydrocarbon + O₂ is <b>combustion</b>, not synthesis, even though O₂ is an element.', 'A metal burning in O₂ (such as Mg + O₂ → MgO) has one product, so it is a synthesis reaction (it is also a kind of "burning"). On a multiple-choice test, one product means synthesis.', 'Do not call it double replacement just because there are four species: an element on the left means single replacement.'] }
      ]),
      sec('Predicting products', [
        { t: 'p', html: 'For synthesis, decomposition and combustion you can write the products without a table of data, using patterns. In every case, write correct formulas first (crisscross the charges), then balance.' },
        { t: 'table', caption: 'Synthesis: what forms?', head: ['Reactants', 'Product', 'Example'],
          rows: [['metal + nonmetal', 'ionic binary compound (crisscross)', fm('3Ca + N2 → Ca3N2') + ' (Ca²⁺ and N³⁻)'], ['nonmetal + O₂', 'oxide of the nonmetal', fm('2SO2 + O2 → 2SO3')], ['metal oxide + water', 'metal hydroxide', fm('CaO + H2O → Ca(OH)2')], ['nonmetal oxide + water', 'acid', fm('CO2 + H2O → H2CO3')]] },
        { t: 'table', caption: 'Decomposition: what comes apart?', head: ['Reactant', 'Products', 'Example'],
          rows: [['binary compound', 'its elements', fm('2H2O → 2H2 + O2') + ' (electricity)'], ['metal carbonate', 'metal oxide + CO₂', fm('MgCO3 → MgO + CO2')], ['metal chlorate', 'metal chloride + O₂', fm('2KClO3 → 2KCl + 3O2')], ['metal hydroxide', 'metal oxide + H₂O', fm('Mg(OH)2 → MgO + H2O')], ['H₂CO₃ (carbonic acid)', 'H₂O + CO₂', fm('H2CO3 → H2O + CO2')], ['hydrogen peroxide', 'water + O₂', fm('2H2O2 → 2H2O + O2')]] },
        { t: 'table', caption: 'Combustion', head: ['Fuel + O₂', 'Complete combustion', 'Not enough O₂'], rows: [['hydrocarbon C<sub>x</sub>H<sub>y</sub>', 'CO₂ + H₂O', 'CO or soot (C) + H₂O (incomplete)'], ['alcohol C<sub>x</sub>H<sub>y</sub>OH', 'CO₂ + H₂O', 'same idea']], note: 'This guide, like most tests, means <b>complete</b> combustion unless the problem says otherwise.' },
        { t: 'tip', items: ['Write the formulas with charges: Mg²⁺ and N³⁻ crisscross to Mg₃N₂.', 'The product of a synthesis between two elements is always <b>one binary compound</b>.', 'Check that the right side obeys the pattern before balancing.'] }
      ]),
      sec('Worked examples', [
        { t: 'example', title: 'Name the type', problem: 'Classify each equation: (a) ' + fm('Zn + Cu(NO3)2 → Zn(NO3)2 + Cu') + '; (b) ' + fm('2NH3 → N2 + 3H2') + '; (c) ' + fm('Na2SO4 + BaCl2 → BaSO4 + 2NaCl') + '; (d) ' + fm('2C2H6 + 7O2 → 4CO2 + 6H2O') + '.',
          steps: [
            { h: 'Look at the reactants only', html: '(a) element + compound. (b) one reactant. (c) two compounds. (d) hydrocarbon + O₂.' },
            { h: 'Name each type', html: '(a) <b>single replacement</b> (Zn replaces Cu). (b) <b>decomposition</b> (one reactant makes two elements). (c) <b>double replacement</b> (Na⁺ and Ba²⁺ swap anions). (d) <b>combustion</b> (CO₂ and H₂O).' },
            { h: 'Double-check with the products', html: '(a) one element is produced (Cu). (b) two products from one reactant. (c) two compounds on each side. (d) just CO₂ and H₂O.' }
          ], answer: '(a) single replacement, (b) decomposition, (c) double replacement, (d) combustion' },
        { t: 'example', title: 'Predict a synthesis product', problem: 'Calcium metal is heated in nitrogen gas. Write the balanced equation.',
          steps: [
            { h: 'Type', html: 'Two elements, so <b>synthesis</b>: one ionic compound forms.' },
            { h: 'Formula by crisscross', html: 'Ca is in group 2: ' + fm('Ca^2+') + '. Nitrogen forms ' + fm('N^3-') + '. Crisscross: Ca₃N₂.', why: 'Charges 2 and 3 become subscripts 3 and 2 (2 × 3 = 6 = 3 × 2).' },
            { h: 'Balance', html: 'Nitrogen gas is ' + fm('N2') + '. Skeleton: ' + S([[1, 'Ca'], [1, 'N2']], [[1, 'Ca3N2']]) + '. Use 3 Ca and 1 N₂ to get 3 Ca and 2 N.' }
          ], answer: MG.eq(E(tc1.L, tc1.R)) },
        { t: 'example', title: 'Predict a decomposition', problem: 'Solid magnesium carbonate is heated strongly. Write the balanced equation.',
          steps: [
            { h: 'Type and pattern', html: 'One reactant: <b>decomposition</b>. A metal carbonate gives the <b>metal oxide + CO₂</b>.' },
            { h: 'Formulas', html: 'MgCO₃ → MgO (Mg²⁺ with O²⁻) + CO₂.' },
            { h: 'Balance', html: 'Mg 1/1, C 1/1, O 3 = 1 + 2. Already balanced.' }
          ], answer: MG.eq(E(tc2.L, tc2.R)) },
        { t: 'example', title: 'Predict a combustion', problem: 'Propene, C₃H₆, burns completely in oxygen. Write the balanced equation.',
          steps: [
            { h: 'Products', html: 'Hydrocarbon + O₂, complete combustion: <b>CO₂ and H₂O</b>.' },
            { h: 'Balance C, H, then O', html: 'C₃H₆ gives 3 CO₂ and 3 H₂O: O on the right is 6 + 3 = 9, so O₂ = ' + MG.n('9/2') + '.' },
            { h: 'Clear the fraction', html: 'Double everything: 2 C₃H₆ + 9 O₂ → 6 CO₂ + 6 H₂O.' }
          ], answer: MG.eq(E(tc3.L, tc3.R)) },
        { t: 'example', title: 'Neutralization is double replacement', problem: 'Nitric acid reacts with potassium hydroxide. Write the equation and classify it.',
          steps: [
            { h: 'Swap partners', html: 'HNO₃ is H⁺ + NO₃⁻ and KOH is K⁺ + OH⁻. Swap: H⁺ with OH⁻ gives HOH (= ' + MG.n('H₂O') + '); K⁺ with NO₃⁻ gives ' + MG.n('KNO₃') + '.' },
            { h: 'Balance and classify', html: 'Everything is 1:1:1:1. Two compounds in, two compounds out: double replacement; acid + base → salt + water makes it a <b>neutralization</b>.' }
          ], answer: MG.eq(E(tc4.L, tc4.R)) }
      ]),
      sec('Practice', [
        classifyWidget,
        { t: 'check', q: 'Which equation is a <b>decomposition</b> reaction?', choices: [fm('2Mg + O2 → 2MgO'), fm('2NaHCO3 → Na2CO3 + H2O + CO2'), fm('Zn + 2HCl → ZnCl2 + H2'), fm('NaOH + HCl → NaCl + H2O')], answer: 1, why: 'One reactant (sodium hydrogen carbonate) breaks into three products. The others have two reactants.' },
        { t: 'check', q: 'Ethanol, ' + fm('C2H5OH') + ', burns in oxygen. The <b>products</b> of complete combustion are:', choices: ['CO and H₂', 'C and H₂O', 'CO₂ and H₂O', 'C₂H₄ and O₂'], answer: 2, why: 'Anything made of C, H (and O) that burns completely gives CO₂ and H₂O.' },
        { t: 'check', q: fm('Fe + Cl2 → FeCl3') + ' (unbalanced) is best classified as:', choices: ['single replacement, because Fe is a free element', 'synthesis, because two elements make one compound', 'decomposition', 'combustion, because Cl₂ is an oxidizer'], answer: 1, why: 'Two reactants, one product: synthesis. A single replacement needs a compound on the left.' },
        { t: 'check', q: 'Which statement about acid-base neutralization is correct?', choices: ['It is a single replacement.', 'It is a decomposition that releases hydrogen.', 'It is a double replacement that makes a salt and water.', 'It is a synthesis that makes an acid.'], answer: 2, why: 'HX + MOH → MX + HOH. Partners swap, so it is double replacement.' },
        { t: 'drill', title: 'Classify it', make: (R) => {
          const p = R.pick(POOL), keys = ['syn', 'dec', 'single', 'double', 'comb'], names = keys.map((x) => TYPES[x]);
          return { q: 'Classify: ' + MG.eq(E(p.L, p.R)), choices: names, ans: keys.indexOf(p.type), hint: 'Count the reactants and ask whether each is an element or a compound.', show: 'This is <b>' + TYPES[p.type].toLowerCase() + '</b>: ' + CLUE[p.type] };
        } },
        { t: 'drill', title: 'Predict the products', make: (R) => {
          const items = [['Mg', 'Cl2', 'MgCl2'], ['Li', 'Br2', 'LiBr'], ['Ca', 'O2', 'CaO'], ['K', 'I2', 'KI'], ['Al', 'N2', 'AlN'], ['Ba', 'Cl2', 'BaCl2'], ['Na', 'S', 'Na2S'], ['Zn', 'O2', 'ZnO']];
          const it = R.pick(items), co = solveCoefs([it[0], it[1]], [it[2]]);
          return { q: 'A synthesis: ' + fm(it[0]) + ' + ' + fm(it[1]) + ' → ?  Type the <b>formula of the one product</b>.', ans: it[2], hint: 'Find the two ion charges and crisscross them.', show: MG.eq(E(terms([it[0], it[1]], co.slice(0, 2)), terms([it[2]], co.slice(2)))) + 'Product: ' + MG.f(fm(it[2])) + '.' };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 4: single replacement and the activity series ======================= */
  const sm = (sym, fo) => singleMetal(sym, byMetalComp(fo));
  function byMetalComp(fo) { return METAL_COMPOUNDS.find((c) => c.f === fo); }
  const eqOf = (r) => E(r.eq.L, r.eq.R);
  const topic4 = {
    id: 'u5-single', title: 'Single replacement and the activity series', summary: 'A more active element replaces a less active one. Use the series to predict reaction or NR, then write the balanced equation.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'In <b>single replacement</b> a free element kicks out an element of the same kind (metal for metal, halogen for halogen) from a compound. Whether it can is decided by the <b>activity series</b>: a list of elements ranked by how easily they react (lose electrons, for metals).' },
        dgm(dgSeries, 'The activity series. A free element can replace any element BELOW it in the list from a compound. Metals above hydrogen replace H from acids. Your test provides the series, but you must know how to use it.', 'u5-series'),
        { t: 'key', items: [
          'A <b>more active metal replaces a less active metal</b> in a compound (aqueous): Zn + CuSO₄ → ZnSO₄ + Cu, because Zn is above Cu.',
          'A <b>more active halogen replaces a less active halogen</b>: F₂ > Cl₂ > Br₂ > I₂. Cl₂ + 2 NaBr → 2 NaCl + Br₂.',
          '<b>Metals above hydrogen</b> react with acids and release H₂ gas: Mg + 2 HCl → MgCl₂ + H₂. Metals below H (Cu, Ag, Au) do not.',
          'If the free element is <b>lower</b> (less active) than the one in the compound, there is <b>no reaction (NR)</b>.',
          'Metals form <b>cations</b>, so the replacing metal ends up as an ion in the new compound; the replaced element ends up as a free element (H goes to H₂).'] },
        { t: 'tip', items: ['Find both elements in the series. "Free element above compound element" means reaction; otherwise write NR.', 'The free element is only the one written alone on the left. Do not compare the anions of metal reactions.'] }
      ]),
      sec('Writing the equation', [
        { t: 'p', html: 'When the series says "reaction", write the new compound with the <b>correct charges</b>, then balance.' },
        { t: 'table', caption: 'Charges you need for single replacement', head: ['Ion', 'Charge', 'Ion', 'Charge'], rows: [['Li, Na, K, Ag', '1+', 'Zn, Mg, Ca, Ba', '2+'], ['Al', '3+', 'Cu, Pb, Ni, Sn', '2+ (here)'], ['Fe', '2+ (here, iron(II))', 'H in an acid', '1+']], note: 'Where a metal can have two charges, the name or the problem tells you (iron(III), copper(I)). If it does not, use the charge shown.' },
        { t: 'rule', title: 'Four steps', html: '1. Compare the two metals in the series. 2. If it reacts, give the new metal its ion charge and crisscross it with the anion that was in the compound (the anion stays the same). 3. The displaced element is written free (H becomes H₂, halogens become X₂). 4. Balance.' },
        { t: 'cols', cols: [
          [{ t: 'html', html: '<p><b>Al + CuCl₂</b>: Al (3+) with Cl⁻ crisscrosses to <b>AlCl₃</b>. Cu is released as free <b>Cu</b>.</p><p>' + eqOf(sm('Al', 'CuCl2')) + '</p>' }],
          [{ t: 'html', html: '<p><b>Mg + HCl</b>: Mg (2+) with Cl⁻ gives <b>MgCl₂</b>. The H⁺ is released as <b>H₂</b> (diatomic).</p><p>' + eqOf(sm('Mg', 'HCl')) + '</p>' }]
        ] }
      ]),
      sec('Worked examples', [
        { t: 'example', title: 'Metal replaces metal', problem: 'Predict and balance: magnesium metal is placed in aqueous silver nitrate.',
          steps: [
            { h: 'Use the series', html: 'Mg is near the top; Ag is near the bottom. Mg is <b>more active</b>, so ' + MG.n('a reaction occurs') + '.' },
            { h: 'New compound', html: 'Mg forms Mg²⁺; nitrate is NO₃⁻. Crisscross: ' + MG.n('Mg(NO₃)₂') + '. Silver is released as Ag.' },
            { h: 'Balance', html: 'The nitrate groups: 2 on the right, so ' + MG.n('2 AgNO₃') + ' and then ' + MG.n('2 Ag') + '.' }
          ], answer: MG.eq(eqOf(sm('Mg', 'AgNO3'))) },
        { t: 'example', title: 'Metal and an acid', problem: 'Predict and balance: iron filings in hydrochloric acid.',
          steps: [
            { h: 'Use the series', html: 'Fe is above H, so it replaces hydrogen: ' + MG.n('reaction') + '. (Hydrogen is the "metal" in the acid.)' },
            { h: 'Formula', html: 'Fe²⁺ with Cl⁻ gives FeCl₂; hydrogen leaves as H₂ gas.' },
            { h: 'Balance', html: '2 HCl supply the 2 Cl.' }
          ], answer: MG.eq(eqOf(sm('Fe', 'HCl'))) },
        { t: 'example', title: 'No reaction', problem: 'Predict: copper metal in aqueous zinc chloride.',
          steps: [
            { h: 'Compare', html: 'Cu is <b>below</b> Zn in the series. A less active metal can not replace a more active one.' },
            { h: 'Answer', html: 'Write ' + MG.n('NR') + '.' }
          ], answer: fm('Cu + ZnCl2') + ' → NR' },
        { t: 'example', title: 'Halogen replacement', problem: 'Predict and balance: bromine liquid is added to aqueous sodium iodide.',
          steps: [
            { h: 'Compare', html: 'F₂ > Cl₂ > Br₂ > I₂. Br₂ is more active than I₂, so it replaces iodide: ' + MG.n('reaction') + '.' },
            { h: 'Products', html: 'Br⁻ pairs with Na⁺ to make NaBr; I⁻ becomes free diatomic ' + MG.n('I₂') + '.' },
            { h: 'Balance', html: 'Two I⁻ are needed to make I₂, so 2 NaI.' }
          ], answer: MG.eq(E(singleHalogen('Br2', HALIDES.find((c) => c.f === 'NaI')).eq.L, singleHalogen('Br2', HALIDES.find((c) => c.f === 'NaI')).eq.R)) },
        { t: 'example', title: 'Stretch: a 3+ metal and a 2+ acid', problem: 'Aluminum reacts with sulfuric acid. Write the balanced equation.',
          steps: [
            { h: 'Reaction?', html: 'Al is above H: reaction.' },
            { h: 'Formula', html: 'Al³⁺ with SO₄²⁻ gives Al₂(SO₄)₃ (crisscross); H₂SO₄ releases H₂.' },
            { h: 'Balance with groups', html: 'Al₂(SO₄)₃ has 3 SO₄, so 3 H₂SO₄; that gives 6 H = 3 H₂; and 2 Al.' }
          ], answer: MG.eq(eqOf(sm('Al', 'H2SO4'))) }
      ]),
      sec('Explore', [singleWidget]),
      sec('Practice', [
        { t: 'check', q: 'Using the series, which reaction will occur?', choices: [fm('Ag + Mg(NO3)2'), fm('Cu + HCl'), fm('Zn + CuSO4'), fm('Au + FeCl2')], answer: 2, why: 'Zn is above Cu, so Zn replaces Cu. In the others, the free element is below the one in the compound (or below H).' },
        { t: 'check', q: 'Which statement explains why Cu does not react with HCl?', choices: ['Copper is a nonmetal.', 'Copper is below hydrogen in the activity series.', 'HCl is a weak acid.', 'Chlorides are insoluble.'], answer: 1, why: 'Only metals above H can replace H from an acid.' },
        { t: 'check', q: 'In ' + fm('Cl2 + 2KBr → 2KCl + Br2') + ' the free halogen is more active than the halide ion it replaces. Which will <b>not</b> react?', choices: [fm('Cl2 + NaI'), fm('Br2 + KCl'), fm('F2 + NaBr'), fm('Br2 + KI')], answer: 1, why: 'Br₂ is less active than Cl₂ (order F₂ > Cl₂ > Br₂ > I₂) so it can not take the place of Cl⁻.' },
        { t: 'check', q: 'What is the formula of the compound formed when Al replaces Zn in ' + fm('ZnSO4') + '?', choices: ['AlSO₄', 'Al₂(SO₄)₃', 'Al₃(SO₄)₂', 'Al(SO₄)₃'], answer: 1, why: 'Al³⁺ and SO₄²⁻ crisscross to Al₂(SO₄)₃.' },
        { t: 'drill', title: 'Does it react?', make: (R) => {
          const met = R.pick(['Li', 'Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'Cu', 'Ag']), comp = R.pick(METAL_COMPOUNDS.filter((c) => c.cat.sym !== met)), r = singleMetal(met, comp);
          return { q: 'Will <b>' + fm(met) + '</b> react with aqueous <b>' + fm(comp.f) + '</b>?', choices: ['Yes, a reaction occurs', 'No reaction (NR)'], ans: r.reacts ? 0 : 1, hint: 'Is the free metal above the metal (or H) in the compound?', show: r.reacts ? 'Yes: ' + MG.eq(eqOf(r)) : 'No: ' + fm(met) + ' is below ' + fm(comp.cat.sym) + ' in the series. NR.' };
        } },
        { t: 'drill', title: 'The new compound', make: (R) => {
          const comps = METAL_COMPOUNDS.filter((c) => c.cat.key !== 'H'), met = R.pick(['Li', 'Ca', 'Mg', 'Al', 'Zn', 'Na']);
          const comp = R.pick(comps.filter((c) => singleMetal(met, c).reacts)), r = singleMetal(met, comp);
          return { q: fm(met) + ' + ' + fm(comp.f) + ' → ?  Type the <b>formula of the new compound</b> that forms.', ans: r.newF, hint: 'Metal ion charge and anion charge, crisscross.', show: MG.eq(eqOf(r)) };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 5: double replacement and solubility ======================= */
  /* generated worked example from the analysis engine, so every formula and rule is computed */
  function dblEx(fA, fB, title, extraWhy) {
    const A = byF(fA), B = byF(fB), a = analyze(A, B);
    if (a.err) throw new Error(a.err);
    const ionH = (c) => fm(ionStr(c, '+')), anH = (c) => fm(ionStr(c, '-'));
    const steps = [
      { h: 'Ions present', html: fm(A.f) + ' (' + A.name + ') → ' + a.left[0].ions.map((io) => (io.n > 1 ? io.n + ' ' : '') + fm(io.f)).join(' + ') + '.<br>' + fm(B.f) + ' (' + B.name + ') → ' + a.left[1].ions.map((io) => (io.n > 1 ? io.n + ' ' : '') + fm(io.f)).join(' + ') + '.' },
      { h: 'Swap partners', html: ionH(A.cat) + ' with ' + anH(B.an) + ' → ' + MG.n(fm(a.X.cat.key === 'H' && a.X.an.key === 'OH' ? 'H2O' : compoundF(a.X.cat, a.X.an))) + ';   ' + ionH(B.cat) + ' with ' + anH(A.an) + ' → ' + MG.n(fm(compoundF(a.Y.cat, a.Y.an))) + '.', why: 'Crisscross the charges for each new formula.' },
      { h: 'Look up solubility', html: [a.X, a.Y].map((p) => { const s0 = speciesOf(p.cat, p.an)[0]; return s0.info ? fm(s0.f) + ': ' + s0.info.rule + ' So it is <b>' + (s0.st === 's' ? 'insoluble (s)' : 'soluble (aq)') + '</b>.' : fm(compoundF(p.cat, p.an)) + ' is not stable as a dissolved compound: ' + (p.cat.key === 'H' && p.an.key === 'OH' ? 'it is water.' : 'it breaks into ' + a.right.filter((x) => x.st !== 'aq' || x.weak).map((x) => fm(x.f)).join(' + ') + '.'); }).join('<br>') + (extraWhy || '') },
      { h: 'Decide and balance', html: a.net.L.length ? 'Driving force: <b>' + a.driving.join(' and ') + '</b>, so a reaction occurs.' + MG.eq(E(a.molecular.L, a.molecular.R)) : 'Both products are soluble, so nothing leaves the solution: <b>no reaction</b>.' + MG.eq(S(a.molecular.L, a.molecular.R).replace('→', '→ (all ions stay dissolved)')) }
    ];
    return { t: 'example', title, problem: 'Predict what happens when aqueous <b>' + A.name + '</b> is mixed with aqueous <b>' + B.name + '</b>. Write the balanced equation with states, or NR.', steps, answer: a.net.L.length ? MG.eq(E(a.molecular.L, a.molecular.R)) : 'No reaction (NR)' };
  }
  const topic5 = {
    id: 'u5-double', title: 'Double replacement and solubility', summary: 'Swap partners, look up the solubility rules, and decide whether a precipitate, a gas or water drives the reaction.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'In a <b>double replacement</b> two dissolved ionic compounds trade partners. But swapping is only a thought experiment: unless something <b>leaves the solution</b>, the ions just stay mixed and nothing has happened.' },
        dgm(dgSwap, 'Pb(NO₃)₂ + KI: the ions swap, the charges are balanced, and the solubility rules decide whether anything new forms.', 'u5-swap'),
        { t: 'key', items: [
          'Double replacement: <b>AB + CD → AD + CB</b> (cations and anions swap partners).',
          'Write each new formula by <b>crisscrossing the charges</b> (a polyatomic ion keeps its parentheses).',
          'A reaction occurs only if there is a <b>driving force</b>: a <b>precipitate</b> (insoluble solid), a <b>gas</b>, or <b>water</b> (a molecular, non-ionizing product).',
          'If both new compounds are soluble, write <b>NR</b>: the ions are all spectators.',
          'A <b>precipitate</b> is an insoluble solid that forms when two solutions are mixed.'] }
      ]),
      sec('Solubility rules', [
        { t: 'table', caption: 'Solubility rules used in this guide', head: ['Ion in the compound', 'Rule', 'Exceptions (these are insoluble)'],
          rows: [['NO₃⁻, CH₃COO⁻', 'always soluble', 'none'], ['Li⁺, Na⁺, K⁺, NH₄⁺ (group 1 and ammonium)', 'always soluble', 'none'], ['Cl⁻, Br⁻, I⁻', 'soluble', 'Ag⁺, Pb²⁺, Hg₂²⁺'], ['SO₄²⁻', 'soluble', 'Ba²⁺, Sr²⁺, Pb²⁺, Ca²⁺, Ag⁺'],
            ['OH⁻, S²⁻', '<b>insoluble</b>', 'soluble with group 1, NH₄⁺, Ba²⁺, Sr²⁺ (Ca²⁺ only slightly)'], ['CO₃²⁻, PO₄³⁻, CrO₄²⁻', '<b>insoluble</b>', 'soluble with group 1 and NH₄⁺']] },
        { t: 'warn', title: 'Convention used here', items: ['Ca(OH)₂ and the sulfides of Ca²⁺, Mg²⁺ are "slightly soluble" on many charts. We treat the slightly soluble Ca(OH)₂ as soluble; always follow the chart your teacher gives you, and the practice problems here avoid these borderline cases.', 'Ag₂SO₄ and CaSO₄ are treated as insoluble.'] },
        { t: 'tip', items: ['Look at the <b>anion</b> first, then check the cation for an exception.', 'Memorize "nitrates, group 1 and ammonium are always soluble": it settles about half of all questions.'] },
        { t: 'check', q: 'Which compound is <b>insoluble</b> in water?', choices: [fm('Na3PO4'), fm('Ca(NO3)2'), fm('Ca3(PO4)2'), fm('(NH4)2CO3')], answer: 2, why: 'Phosphates are insoluble unless the cation is group 1 or NH₄⁺. Ca²⁺ is neither.' },
        { t: 'check', q: 'Which compound is <b>soluble</b>?', choices: [fm('PbCl2'), fm('BaSO4'), fm('Fe(OH)3'), fm('K2CO3')], answer: 3, why: 'K⁺ compounds are always soluble. The others are exceptions or hydroxides.' }
      ]),
      sec('Driving forces', [
        { t: 'table', caption: 'Why a double replacement happens', head: ['Driving force', 'What you see', 'Example'],
          rows: [['precipitate', 'a solid forms and settles', fm('Ag^+ + Cl^- → AgCl(s)')], ['gas', 'bubbles', fm('H2CO3 → H2O + CO2(g)') + '; ' + fm('NH4OH → NH3(g) + H2O') + '; ' + fm('H2S(g)')], ['water (neutralization)', 'heat, no visible change', fm('H^+ + OH^- → H2O(l)')]] },
        { t: 'rule', title: 'Special products to recognize', html: 'If the swap gives <b>H₂CO₃</b>, write <b>H₂O + CO₂(g)</b>. If it gives <b>NH₄OH</b>, write <b>NH₃(g) + H₂O</b>. <b>H⁺ + OH⁻</b> gives <b>H₂O(l)</b>. These products leave the ions, so a reaction occurs.' },
        { t: 'p', html: 'Particle view: in a precipitation, two kinds of ions stick together in a solid and fall out of the picture. The other ions (spectators) keep floating, unchanged.' }
      ]),
      sec('Worked examples', [
        dblEx('Ca(NO3)2', 'Na3PO4', 'A precipitate of a phosphate'),
        dblEx('BaCl2', '(NH4)2SO4', 'A sulfate precipitate'),
        dblEx('NaNO3', 'MgCl2', 'Nothing leaves: NR'),
        dblEx('Na2CO3', 'HNO3', 'A gas forms'),
        dblEx('Fe(NO3)3', 'KOH', 'A hydroxide precipitate (stretch: 1:3)')
      ]),
      sec('Explore', [mixWidget]),
      sec('Practice', [
        { t: 'check', q: 'What is the <b>precipitate</b> when aqueous ' + fm('K2CrO4') + ' and ' + fm('Pb(NO3)2') + ' are mixed?', choices: [fm('KNO3'), fm('PbCrO4'), fm('K2Pb'), 'no precipitate'], answer: 1, why: 'Swapping gives PbCrO₄ (chromate, insoluble) and KNO₃ (soluble).' },
        { t: 'check', q: 'Aqueous ' + fm('NaCl') + ' is mixed with aqueous ' + fm('KNO3') + '. What happens?', choices: ['AgCl precipitates', 'NaNO₃ and KCl precipitate', 'A gas forms', 'No reaction; both possible products are soluble'], answer: 3, why: 'NaNO₃ and KCl are both soluble, so all ions stay dissolved.' },
        { t: 'check', q: 'Which pair gives a <b>gas</b>?', choices: [fm('KCl + AgNO3'), fm('Na2CO3 + HCl'), fm('NaOH + KNO3'), fm('BaCl2 + Na2SO4')], answer: 1, why: 'Carbonate + acid → H₂CO₃ → H₂O + CO₂(g).' },
        { t: 'drill', title: 'Soluble or insoluble?', make: (R) => {
          let c, a; do { c = CAT[R.pick(['Na', 'K', 'NH4', 'Ag', 'Mg', 'Zn', 'Cu', 'Fe3', 'Al', 'Pb', 'Ba'])]; a = AN[R.pick(['Cl', 'Br', 'I', 'NO3', 'SO4', 'CO3', 'PO4', 'OH', 'S', 'CrO4', 'CH3COO'])]; } while (ambiguous(c, a));
          const s = solInfo(c, a);
          return { q: 'Is <b>' + fm(compoundF(c, a)) + '</b> soluble or insoluble in water?', choices: ['Soluble', 'Insoluble'], ans: s.sol ? 0 : 1, hint: 'Anion first, then exceptions.', show: fm(compoundF(c, a)) + ' (' + compName(c, a) + '): ' + s.rule };
        } },
        { t: 'drill', title: 'What happens when you mix?', make: (R) => {
          let A, B, a;
          do { A = R.pick(SALTS); B = R.pick(SALTS); a = analyze(A, B); } while (a.err || a.same || a.right.some((x) => x.st !== 'aq' && x.st !== 's'));
          const sx = a.right[0].st === 's', sy = a.right[1].st === 's';
          const ch = ['No reaction (everything stays dissolved)', 'Only ' + a.right[0].f + ' precipitates', 'Only ' + a.right[1].f + ' precipitates', 'Both ' + a.right[0].f + ' and ' + a.right[1].f + ' precipitate'];
          return { q: 'Aqueous <b>' + fm(A.f) + '</b> is mixed with aqueous <b>' + fm(B.f) + '</b>. Which statement is correct?', choices: ch.map((x) => x.replace(/([A-Za-z)])(\d+)/g, (m, p, d) => p + CH.toSub(d))), ans: sx && sy ? 3 : sx ? 1 : sy ? 2 : 0, hint: 'Swap partners, then check each product.', show: MG.eq(S(a.molecular.L, a.molecular.R)) };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 6: net ionic equations ======================= */
  function netEx(fA, fB, title) {
    const A = byF(fA), B = byF(fB), a = analyze(A, B);
    if (a.err) throw new Error(a.err);
    const ci = a.complete;
    return { t: 'example', title, problem: 'Write the molecular, complete ionic and net ionic equations for aqueous <b>' + A.name + '</b> + aqueous <b>' + B.name + '</b>.',
      steps: [
        { h: 'Molecular equation', html: MG.eq(S(a.molecular.L, a.molecular.R)), why: 'Swap partners, balance, and mark states with the solubility rules.' },
        { h: 'Complete ionic equation', html: MG.eq(S(ci.L, ci.R)), why: 'Split only the (aq) ionic compounds. Solids, liquids and gases stay together.' },
        { h: 'Cancel the spectators', html: a.spectators.length ? 'Ions on both sides unchanged: ' + a.spectators.map((s) => fm(s.f)).join(', ') + '.' : 'No ions are on both sides.' },
        { h: 'Net ionic equation and charge check', html: a.net.L.length ? MG.eq(S(a.net.L, a.net.R)) + 'Charge: ' + chargeOf(a.net.L) + ' on the left, ' + chargeOf(a.net.R) + ' on the right ' + okMark(chargeOf(a.net.L) === chargeOf(a.net.R)) + '. Atoms balance too.' : 'Every ion is a spectator: <b>no net reaction</b>.' }
      ], answer: a.net.L.length ? MG.eq(S(a.net.L, a.net.R)) : 'No net reaction' };
  }
  const mgHCl = [[1, 'Mg', 's'], [2, 'H^+', 'aq'], [2, 'Cl^-', 'aq']], mgHClR = [[1, 'Mg^2+', 'aq'], [2, 'Cl^-', 'aq'], [1, 'H2', 'g']];
  const topic6 = {
    id: 'u5-net', title: 'Net ionic equations', summary: 'Molecular, complete ionic, then cancel the spectator ions. Do not split solids, liquids, gases or weak electrolytes.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'A molecular equation hides what really changes. The <b>net ionic equation</b> shows only the particles that actually react. Dissolved ionic compounds exist as separate ions, and ions that are the same on both sides are <b>spectator ions</b>: they watch the reaction but do not take part.' },
        dgm(dgSplit, 'Which species are written as ions in the complete ionic equation.', 'u5-split'),
        { t: 'key', items: [
          '<b>Step 1:</b> balanced molecular equation with states. <b>Step 2:</b> complete ionic equation: split (aq) ionic compounds, strong acids and strong bases into ions (keep the coefficients). <b>Step 3:</b> cancel spectators. <b>Step 4:</b> net ionic equation, reduced to the smallest whole numbers.',
          '<b>Do not split:</b> solids (s), liquids (l) including H₂O, gases (g), weak acids and bases (CH₃COOH, NH₃), and polyatomic ions are split only from their cation, never into atoms.',
          'Strong acids: HCl, HBr, HI, HNO₃, H₂SO₄, HClO₄. Strong bases: group 1 hydroxides, Ba(OH)₂.',
          'A net ionic equation must balance in <b>atoms and in charge</b> (total charge left = total charge right).',
          'If every ion cancels, write <b>no net reaction</b>.'] },
        { t: 'warn', items: ['Splitting the precipitate. AgCl(s) stays as AgCl.', 'Forgetting to multiply the charge by the coefficient: 2 Cl⁻ is 2 ions, each −1.', 'Splitting polyatomic ions into atoms. SO₄²⁻ stays together.', 'Canceling an ion that is not on both sides.'] }
      ]),
      sec('Worked examples', [
        netEx('BaCl2', 'Na2SO4', 'A precipitate'),
        netEx('Na2CO3', 'HNO3', 'A gas and water'),
        netEx('NaCl', 'KNO3', 'No net reaction'),
        netEx('HNO3', 'Ba(OH)2', 'Neutralization (stretch: reduce to lowest terms)'),
        { t: 'example', title: 'Single replacement in ionic form', problem: 'Write the net ionic equation for magnesium metal in hydrochloric acid.',
          steps: [{ h: 'Molecular', html: MG.eq(E([[1, 'Mg', 's'], [2, 'HCl', 'aq']], [[1, 'MgCl2', 'aq'], [1, 'H2', 'g']])) },
            { h: 'Complete ionic', html: MG.eq(E(mgHCl, mgHClR)), why: 'Mg is a solid and H₂ a gas, so they stay together.' },
            { h: 'Cancel and check', html: 'Cl⁻ is the spectator. Net: ' + MG.eq(E([[1, 'Mg', 's'], [2, 'H^+', 'aq']], [[1, 'Mg^2+', 'aq'], [1, 'H2', 'g']])) + 'Charge: +2 on each side.' }],
          answer: MG.eq(E([[1, 'Mg', 's'], [2, 'H^+', 'aq']], [[1, 'Mg^2+', 'aq'], [1, 'H2', 'g']])) }
      ]),
      sec('Explore', [netWidget]),
      sec('Practice', [
        { t: 'check', q: 'In the complete ionic equation, which species is written <b>unsplit</b>?', choices: [fm('NaNO3(aq)'), fm('AgCl(s)'), fm('HCl(aq)'), fm('BaCl2(aq)')], answer: 1, why: 'Solids are not split. The others are dissolved strong electrolytes.' },
        { t: 'check', q: 'What are the spectator ions when aqueous ' + fm('AgNO3') + ' and ' + fm('NaCl') + ' react?', choices: ['Ag⁺ and Cl⁻', 'Na⁺ and NO₃⁻', 'Ag⁺ and NO₃⁻', 'Na⁺ and Cl⁻'], answer: 1, why: 'Ag⁺ and Cl⁻ form AgCl(s); Na⁺ and NO₃⁻ stay dissolved unchanged.' },
        { t: 'check', q: 'Which net ionic equation is <b>not</b> acceptable?', choices: [fm('Ag^+(aq) + Cl^-(aq) → AgCl(s)'), fm('Ba^2+(aq) + SO4^2-(aq) → BaSO4(s)'), fm('H^+(aq) + OH^-(aq) → H2O(l)'), fm('Ag^+ + Cl^- → AgCl')], answer: 3, why: 'It balances in atoms and charge, but it has no states, so the solid is not marked. Use (aq) and (s).' },
        { t: 'drill', title: 'Sum of the net ionic coefficients', make: (R) => {
          let A, B, a;
          do { A = R.pick(SALTS); B = R.pick(SALTS); a = analyze(A, B); } while (a.err || a.same || !a.net.L.length || a.right.some((x) => x.st === 'g' || x.from));
          const sum = a.net.L.concat(a.net.R).reduce((s, t) => s + t[0], 0);
          return { q: 'Aqueous <b>' + fm(A.f) + '</b> + aqueous <b>' + fm(B.f) + '</b>. What is the <b>sum of the coefficients</b> in the balanced net ionic equation?', ans: sum, tol: 0.0001, hint: 'Do all three equations. Count 1 for any missing coefficient.', show: MG.eq(S(a.net.L, a.net.R)) + 'Sum = ' + MG.f(sum) };
        } },
        { t: 'drill', title: 'Spectator ion', make: (R) => {
          let A, B, a;
          do { A = R.pick(SALTS); B = R.pick(SALTS); a = analyze(A, B); } while (a.err || a.same || !a.net.L.length || a.spectators.length !== 2);
          const sp = a.spectators.map((s) => s.f), cands = R.shuffle(a.net.L.concat(a.net.R).filter((t) => t[1].indexOf('^') > 0).map((t) => t[1]).concat([sp[1]]));
          const right = sp[0], pool = [right].concat(R.shuffle(a.net.L.concat(a.net.R).filter((t) => t[1].indexOf('^') > 0).map((t) => t[1]))).slice(0, 4);
          const m = mix(R, pool.map((x) => fm(x)), 0);
          return { q: 'Aqueous <b>' + fm(A.f) + '</b> is mixed with aqueous <b>' + fm(B.f) + '</b>. Which one of these is a <b>spectator ion</b>?', choices: m.choices, ans: m.ans, show: 'Spectators: ' + sp.map((x) => fm(x)).join(' and ') + '.' };
        } }
      ])
    ]
  };

  /* ======================= TOPIC 7: putting it all together ======================= */
  const zncu = sm('Zn', 'Cu(NO3)2'), pbs = analyze(byF('Pb(NO3)2'), mk('K', 'S')), ex7c3 = solved(['C3H8', 'O2'], ['CO2', 'H2O'], ['g', 'g', 'g', 'g']);
  const topic7 = {
    id: 'u5-predict', title: 'Putting it all together', summary: 'Use the decision chart: identify the type from the reactants, write the products, check the series or the solubility rules, balance.',
    sections: [
      sec('Learn it', [
        { t: 'p', html: 'Test questions rarely say the type. You decide it from the reactants, write the products, then check whether the reaction will really happen (activity series for single replacement, solubility and driving forces for double replacement).' },
        dgm(dgFlow, 'Start at the reactants and follow the column that matches. The colored box is the type; the lines under it tell you what to write and check.', 'u5-flow'),
        { t: 'key', items: [
          'One reactant → decomposition. Two elements → synthesis. Hydrocarbon + O₂ → combustion (CO₂ + H₂O). Element + compound → single replacement (activity series). Two compounds → double replacement (solubility).',
          'Always check formulas first: diatomic elements, crisscross charges, polyatomic ions in parentheses.',
          'Single and double replacement may be <b>NR</b>. Synthesis, decomposition and combustion always go as written.',
          'Finish with balancing: every atom and, for ionic equations, every charge.'] },
        { t: 'table', caption: 'How the multiple-choice questions usually look', head: ['Question stem', 'What to do'], rows: [['"Which type of reaction is ...?"', 'count the reactants, element or compound?'], ['"Which reaction will occur?" (a list of metals + compounds)', 'activity series for each choice'], ['"What is the precipitate when X and Y are mixed?"', 'swap partners, solubility rules'], ['"What is the net ionic equation?"', 'split (aq) only, cancel spectators, check charge'], ['"What are the products of ... ?" or "sum of coefficients"', 'type, products, then balance'], ['"Which is a spectator ion?"', 'the ions that appear on both sides unchanged']] },
        { t: 'tip', items: ['If two choices look right, check the charges and subscripts: wrong choices are often an uncrisscrossed formula.', 'For "will it occur?" questions, eliminate the NR choices first.'] }
      ]),
      sec('Worked examples', [
        { t: 'example', title: 'Metal in a salt solution', problem: 'A zinc strip is placed in aqueous copper(II) nitrate. Predict the products and balance.',
          steps: [{ h: 'Type', html: 'Free element + compound: single replacement.' }, { h: 'Series', html: 'Zn is above Cu, so it reacts: Zn²⁺ with NO₃⁻ gives Zn(NO₃)₂; Cu is released.' }, { h: 'Balance', html: 'Already 1:1:1:1.' }], answer: MG.eq(eqOf(zncu)) },
        { t: 'example', title: 'Heating a solid', problem: 'Solid calcium carbonate is heated. Write the reaction.',
          steps: [{ h: 'Type', html: 'One reactant: decomposition. Carbonate gives oxide + CO₂.' }, { h: 'Write', html: 'CaCO₃ → CaO + CO₂, balanced as written.' }], answer: MG.eq(E([[1, 'CaCO3', 's']], [[1, 'CaO', 's'], [1, 'CO2', 'g']])) },
        { t: 'example', title: 'A fuel burns', problem: 'Propane gas burns completely. Write the balanced equation.',
          steps: [{ h: 'Type', html: 'Hydrocarbon + O₂: combustion, products CO₂ and H₂O.' }, { h: 'Balance', html: 'C = 3, H = 4 water, O = 6 + 4 = 10, so 5 O₂.' }], answer: MG.eq(E(ex7c3.L, ex7c3.R)) },
        { t: 'example', title: 'Two solutions', problem: 'Aqueous lead(II) nitrate is mixed with aqueous potassium sulfide. Predict the reaction.',
          steps: [{ h: 'Type', html: 'Two compounds: double replacement. Swap: PbS and KNO₃.' }, { h: 'Solubility', html: 'Sulfides are insoluble (K⁺ is the exception, not Pb²⁺): PbS is a precipitate. KNO₃ is soluble.' }, { h: 'Balance', html: 'Two NO₃ on the left need 2 KNO₃, so 2 K⁺ come from 1 K₂S.' }], answer: MG.eq(E(pbs.molecular.L, pbs.molecular.R)) },
        { t: 'example', title: 'No reaction', problem: 'Silver metal is placed in hydrochloric acid.',
          steps: [{ h: 'Type', html: 'Element + acid: single replacement.' }, { h: 'Series', html: 'Ag is below H, so it can not replace hydrogen.' }], answer: fm('Ag + HCl') + ' → NR' }
      ]),
      sec('Practice', [
        { t: 'check', q: 'A student mixes aqueous ' + fm('Na2S') + ' with aqueous ' + fm('CuSO4') + '. A black solid forms. Which is the best classification and explanation?', choices: ['Single replacement: Na replaces Cu.', 'Double replacement: CuS is an insoluble sulfide.', 'Synthesis: Cu and S combine.', 'Combustion: the solid is a fuel.'], answer: 1, why: 'Two compounds trade partners; sulfides of Cu²⁺ are insoluble, so CuS(s) precipitates.' },
        { t: 'check', q: 'Which of these reactions will <b>not</b> occur?', choices: [fm('Mg + FeCl2'), fm('Fe + Cu(NO3)2'), fm('Cu + ZnSO4'), fm('Zn + AgNO3')], answer: 2, why: 'Cu is below Zn, so it can not replace Zn. The others have a more active free metal.' },
        { t: 'check', q: 'Complete combustion of ' + fm('C3H8') + ' is balanced. What is the sum of the coefficients?', choices: ['10', '13', '8', '15'], answer: 1, why: ex7c3.co.join(' + ') + ' = ' + ex7c3.co.reduce((a, b) => a + b, 0) + '.' },
        { t: 'drill', title: 'Mixed practice: will a precipitate form?', make: (R) => {
          let A, B, a;
          do { A = R.pick(SALTS); B = R.pick(SALTS); a = analyze(A, B); } while (a.err || a.same || a.right.some((x) => x.st !== 'aq' && x.st !== 's'));
          const any = a.right.some((x) => x.st === 's');
          return { q: 'Aqueous <b>' + fm(A.f) + '</b> + aqueous <b>' + fm(B.f) + '</b>: does a reaction occur?', choices: ['Yes, a precipitate forms', 'No reaction'], ans: any ? 0 : 1, show: MG.eq(S(a.molecular.L, a.molecular.R)) };
        } },
        { t: 'drill', title: 'Mixed practice: name the type', make: (R) => {
          const p = R.pick(POOL), keys = ['syn', 'dec', 'single', 'double', 'comb'];
          return { q: 'Predict the type of reaction: ' + fm(p.re.join(' + ')) + ' → ?', choices: keys.map((x) => TYPES[x]), ans: keys.indexOf(p.type), show: MG.eq(E(p.L, p.R)) + CLUE[p.type] };
        } }
      ])
    ]
  };

  MG.registerUnit({
    id: 'u5', num: 5, short: 'Reactions', title: 'Chemical Reactions', color: '#c2255c',
    tagline: 'Write and balance equations, name the reaction type, and predict products using the activity series and solubility rules.',
    skills: ['Write formula equations with state symbols and the seven diatomic elements', 'Balance an equation with an atom inventory and check conservation of mass',
      'Classify reactions as synthesis, decomposition, single replacement, double replacement or combustion', 'Use the activity series to decide whether a single replacement occurs and write the equation',
      'Use the solubility rules to predict a precipitate, a gas or water in a double replacement', 'Write molecular, complete ionic and net ionic equations and identify spectator ions'],
    topics: [topic1, topic2, topic3, topic4, topic5, topic6, topic7]
  });
})();
