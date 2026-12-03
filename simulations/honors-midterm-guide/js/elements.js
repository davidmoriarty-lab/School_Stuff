/* elements.js: periodic-table data for hydrogen through barium (Z = 1 to 56) and the electron-configuration engine.
 *
 *   MGE.list            [{z, sym, name, mass, group, period, block, ie1, radius, en, charge}]  (z 1..56)
 *   MGE.bySym.Fe, MGE.byZ[26]
 *   MGE.config(z, charge)        -> [{n, l, sub:'s'|'p'|'d'|'f', e}] in the order orbitals fill (ion charge: +2 removes 2 electrons, -1 adds 1)
 *   MGE.configStr(z, {charge, condensed, shellOrder})  -> '1s² 2s² 2p⁶ ...' or '[Ar] 4s² 3d⁶' (shellOrder true writes 3d before 4s)
 *   MGE.valence(z)               -> number of valence electrons (main-group: electrons in the outer shell; transition metals: outer s electrons)
 *   MGE.shells(z, charge)        -> electrons per shell for Bohr models, e.g. [2, 8, 4]
 *   MGE.orbitals(z, charge)      -> [{label:'1s', n, l, boxes:[0|1|2 ...]}]  electrons in each box (Hund's rule applied) for orbital diagrams
 * ie1 = first ionization energy (kJ/mol); radius = atomic radius (pm, empirical); en = Pauling electronegativity (null for He, Ne, Ar).
 * Use these values to illustrate trends; build rankings from position on the table, not from tiny differences in the numbers. */
(function (root) {
  'use strict';
  const rows = [
    // sym, name, mass, ie1, radius, en
    'H,Hydrogen,1.01,1312,25,2.20', 'He,Helium,4.00,2372,31,', 'Li,Lithium,6.94,520,145,0.98', 'Be,Beryllium,9.01,900,105,1.57', 'B,Boron,10.81,801,85,2.04', 'C,Carbon,12.01,1086,70,2.55',
    'N,Nitrogen,14.01,1402,65,3.04', 'O,Oxygen,16.00,1314,60,3.44', 'F,Fluorine,19.00,1681,50,3.98', 'Ne,Neon,20.18,2081,38,', 'Na,Sodium,22.99,496,180,0.93', 'Mg,Magnesium,24.31,738,150,1.31',
    'Al,Aluminum,26.98,578,125,1.61', 'Si,Silicon,28.09,787,110,1.90', 'P,Phosphorus,30.97,1012,100,2.19', 'S,Sulfur,32.06,1000,100,2.58', 'Cl,Chlorine,35.45,1251,100,3.16', 'Ar,Argon,39.95,1521,71,',
    'K,Potassium,39.10,419,220,0.82', 'Ca,Calcium,40.08,590,180,1.00', 'Sc,Scandium,44.96,633,160,1.36', 'Ti,Titanium,47.87,659,140,1.54', 'V,Vanadium,50.94,651,135,1.63', 'Cr,Chromium,52.00,653,140,1.66',
    'Mn,Manganese,54.94,717,140,1.55', 'Fe,Iron,55.85,763,140,1.83', 'Co,Cobalt,58.93,760,135,1.88', 'Ni,Nickel,58.69,737,135,1.91', 'Cu,Copper,63.55,745,135,1.90', 'Zn,Zinc,65.38,906,135,1.65',
    'Ga,Gallium,69.72,579,130,1.81', 'Ge,Germanium,72.63,762,125,2.01', 'As,Arsenic,74.92,947,115,2.18', 'Se,Selenium,78.97,941,115,2.55', 'Br,Bromine,79.90,1140,115,2.96', 'Kr,Krypton,83.80,1351,88,3.00',
    'Rb,Rubidium,85.47,403,235,0.82', 'Sr,Strontium,87.62,549,200,0.95', 'Y,Yttrium,88.91,600,180,1.22', 'Zr,Zirconium,91.22,640,155,1.33', 'Nb,Niobium,92.91,652,145,1.60', 'Mo,Molybdenum,95.95,684,145,2.16',
    'Tc,Technetium,98.00,702,135,1.90', 'Ru,Ruthenium,101.07,710,130,2.20', 'Rh,Rhodium,102.91,720,135,2.28', 'Pd,Palladium,106.42,804,140,2.20', 'Ag,Silver,107.87,731,160,1.93', 'Cd,Cadmium,112.41,868,155,1.69',
    'In,Indium,114.82,558,155,1.78', 'Sn,Tin,118.71,709,145,1.96', 'Sb,Antimony,121.76,834,145,2.05', 'Te,Tellurium,127.60,869,140,2.10', 'I,Iodine,126.90,1008,140,2.66', 'Xe,Xenon,131.29,1170,108,2.60',
    'Cs,Cesium,132.91,376,260,0.79', 'Ba,Barium,137.33,503,215,0.89'
  ];
  const lens = [2, 8, 8, 18, 18, 2];       // elements per period (period 6 stops at Ba)
  const list = [], bySym = {}, byZ = {};
  const NONMETAL = ['H', 'C', 'N', 'O', 'P', 'S', 'Se'], HALO = ['F', 'Cl', 'Br', 'I'], NOBLE = ['He', 'Ne', 'Ar', 'Kr', 'Xe'], METALLOID = ['B', 'Si', 'Ge', 'As', 'Sb', 'Te'];
  const COMMON = { H: 1, Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Ag: 1, Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Zn: 2, Cd: 2, Al: 3, Ga: 3, N: -3, P: -3, O: -2, S: -2, Se: -2, F: -1, Cl: -1, Br: -1, I: -1, Fe: 3, Cu: 2, Ni: 2, Co: 2, Mn: 2, Cr: 3, Sc: 3, Y: 3, Ti: 4, Sn: 2, In: 3 };
  let z = 0;
  lens.forEach((len, pi) => {
    for (let i = 0; i < len && z < rows.length; i++) {
      const [sym, name, mass, ie, rad, en] = rows[z].split(','); z++;
      let group;
      if (pi === 0) group = i === 0 ? 1 : 18;
      else if (pi === 1 || pi === 2) group = i < 2 ? i + 1 : i + 11;
      else group = i + 1;
      const block = group <= 2 ? 's' : group >= 13 ? 'p' : 'd';
      const kind = NOBLE.includes(sym) ? 'noble' : HALO.includes(sym) ? 'halogen' : group === 1 && sym !== 'H' ? 'alkali' : group === 2 ? 'alkaline' : block === 'd' ? 'transition' : METALLOID.includes(sym) ? 'metalloid' : NONMETAL.includes(sym) ? 'nonmetal' : 'metal';
      const e = { z, sym, name, mass: parseFloat(mass), group, period: pi + 1, block, kind, ie1: +ie, radius: +rad, en: en === '' ? null : +en, charge: COMMON[sym] === undefined ? null : COMMON[sym] };
      list.push(e); bySym[sym] = e; byZ[z] = e;
    }
  });

  /* ---------- electron configurations ---------- */
  const ORDER = [[1, 0], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [3, 2], [4, 1], [5, 0], [4, 2], [5, 1], [6, 0]];
  const SUBL = 'spdf', CAP = (l) => 2 * (2 * l + 1);
  const EXC = { 24: { '4,0': 1, '3,2': 5 }, 29: { '4,0': 1, '3,2': 10 }, 41: { '5,0': 1, '4,2': 4 }, 42: { '5,0': 1, '4,2': 5 }, 44: { '5,0': 1, '4,2': 7 }, 45: { '5,0': 1, '4,2': 8 }, 46: { '5,0': 0, '4,2': 10 }, 47: { '5,0': 1, '4,2': 10 } };
  function neutral(zz) {
    let left = zz; const out = [];
    for (const [n, l] of ORDER) { const e = Math.min(left, CAP(l)); if (e > 0) out.push({ n, l, sub: SUBL[l], e }); left -= e; if (left <= 0) break; }
    const ex = EXC[zz];
    if (ex) out.forEach((o) => { const k = o.n + ',' + o.l; if (ex[k] !== undefined) o.e = ex[k]; });
    return out.filter((o) => o.e > 0);
  }
  function config(zz, charge) {
    charge = charge || 0;
    if (charge < 0) return neutral(zz - charge);                    // anions gain electrons: same filling as the next elements
    const c = neutral(zz).map((o) => Object.assign({}, o));
    let remove = charge;
    while (remove > 0) {                                              // cations lose from the highest n first, then the highest l
      let best = null;
      c.forEach((o) => { if (o.e > 0 && (!best || o.n > best.n || (o.n === best.n && o.l > best.l))) best = o; });
      if (!best) break; best.e--; remove--;
    }
    return c.filter((o) => o.e > 0);
  }
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (n) => String(n).replace(/\d/g, (d) => SUP[+d]);
  const NOBLEZ = [[2, 'He'], [10, 'Ne'], [18, 'Ar'], [36, 'Kr'], [54, 'Xe']];
  function configStr(zz, o) {
    o = o || {}; const charge = o.charge || 0;
    let c = config(zz, charge), prefix = '';
    const total = zz - charge;
    if (o.condensed) {
      let core = null; NOBLEZ.forEach(([cz, s]) => { if (cz < total && (o.shellOrder || true)) core = [cz, s]; });
      if (core) { const coreCfg = neutral(core[0]); let k = 0; const rest = []; const used = {}; coreCfg.forEach((x) => { used[x.n + ',' + x.l] = x.e; });
        c.forEach((x) => { const e = x.e - (used[x.n + ',' + x.l] || 0); if (e > 0) rest.push(Object.assign({}, x, { e })); });
        c = rest; prefix = '[' + core[1] + ']' + (c.length ? ' ' : ''); }
    }
    if (o.shellOrder) c = c.slice().sort((a, b) => a.n - b.n || a.l - b.l);
    return prefix + c.map((x) => x.n + x.sub + sup(x.e)).join(' ');
  }
  function valence(zz) {
    const e = byZ[zz]; if (!e) return null;
    if (e.block === 'd') return neutral(zz).filter((o) => o.l === 0 && o.n === e.period).reduce((t, o) => t + o.e, 0);
    return e.group <= 2 ? e.group : e.group === 18 && zz > 2 ? 8 : e.group === 18 ? 2 : e.group - 10;
  }
  function shells(zz, charge) {
    const out = []; config(zz, charge).forEach((o) => { out[o.n - 1] = (out[o.n - 1] || 0) + o.e; });
    return out.map((x) => x || 0);
  }
  function orbitals(zz, charge) {
    return config(zz, charge).sort((a, b) => a.n - b.n || a.l - b.l).map((o) => {
      const nb = 2 * o.l + 1, boxes = new Array(nb).fill(0); let e = o.e;
      for (let i = 0; i < nb && e > 0; i++, e--) boxes[i] = 1;      // Hund's rule: one in each box first
      for (let i = 0; i < nb && e > 0; i++, e--) boxes[i] = 2;      // then pair up
      return { label: o.n + o.sub, n: o.n, l: o.l, e: o.e, boxes };
    });
  }
  root.MGE = { list, bySym, byZ, config, configStr, valence, shells, orbitals, sup, ORDER };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MGE;
})(typeof window !== 'undefined' ? window : globalThis);
