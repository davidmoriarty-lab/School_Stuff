/* reference.js: the Reference tab (periodic table, solubility rules, activity series, ions, naming, formula sheet, test-taking guide).
 * Registers one "unit" with id 'ref'. Everything here is plain data plus a few small widgets; see CONTENT-GUIDE.md. */
(function () {
  'use strict';
  const { h, fm, ctl } = MG;
  const C = SV.C;
  const MINUS = '−';
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const sgn = (n) => (n > 0 ? '+' : MINUS) + (Math.abs(n) === 1 ? '' : Math.abs(n));
  const ionHtml = (sym, ch) => fm(sym + '^' + (Math.abs(ch) === 1 ? '' : Math.abs(ch)) + (ch > 0 ? '+' : '-'));
  const ordinal = (n) => n;

  MG.addStyle([
    '.pt-wrap{overflow-x:auto;padding-bottom:.3rem}',
    '.pt{display:grid;grid-template-columns:1.4rem repeat(18,minmax(2.5rem,1fr));gap:3px;min-width:46rem}',
    '.pt .hd{font-size:.72rem;color:var(--muted);text-align:center;align-self:end;font-weight:700}',
    '.pt .rl{font-size:.72rem;color:var(--muted);text-align:center;align-self:center;font-weight:700}',
    '.pt-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:3.1rem;padding:.1rem;border:1.5px solid rgba(20,30,60,.35);border-radius:6px;color:#162033;cursor:pointer;line-height:1.05;font-family:inherit}',
    '.pt-tile .z{font-size:.66rem;opacity:.85}.pt-tile .s{font-size:1rem;font-weight:800}.pt-tile .v{font-size:.66rem;font-weight:700}',
    '.pt-tile:hover{outline:2px solid var(--accent)}.pt-tile.sel{outline:3px solid #162033;box-shadow:0 0 0 3px #fff inset}.pt-tile.dim{opacity:.22}',
    '.pt-gap{border:1.5px dashed var(--line);border-radius:6px;color:var(--muted);font-size:.66rem;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1}',
    '.k-alkali{background:#f7b9aa}.k-alkaline{background:#f8d89c}.k-transition{background:#bcd7f5}.k-metal{background:#d3dbe6}.k-metalloid{background:#9fdcd6}.k-nonmetal{background:#b7e6bd}.k-halogen{background:#f3ea8f}.k-noble{background:#dcbdf0}',
    '.lgd{display:flex;flex-wrap:wrap;gap:.35rem;margin:.2rem 0}',
    '.chip{border:1.5px solid rgba(20,30,60,.4);border-radius:999px;padding:.12rem .6rem;font-size:.8rem;font-weight:700;color:#162033;cursor:pointer;font-family:inherit}',
    '.chip.on{outline:3px solid var(--accent)}',
    '.grad{height:1.1rem;border-radius:6px;border:1px solid var(--line);flex:1;min-width:8rem}',
    '.gradrow{display:flex;align-items:center;gap:.5rem;font-size:.85rem;font-weight:700}',
    '.ecard{display:grid;grid-template-columns:auto 1fr;gap:.8rem;align-items:start}',
    '.ecard .big{width:5.2rem;height:5.2rem;border-radius:10px;border:2px solid rgba(20,30,60,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#162033;line-height:1.05}',
    '.ecard .big .s{font-size:2rem;font-weight:800}.ecard .big .z{font-size:.8rem}',
    '.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:.3rem .9rem;margin:0}',
    '.facts div{border-bottom:1px solid var(--line);padding:.15rem 0}.facts dt{font-size:.75rem;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em}.facts dd{margin:0;font-weight:600}',
    '.verdict{border-radius:10px;padding:.6rem .9rem;border:2px solid var(--line);background:var(--panel2)}',
    '.verdict.yes{border-color:var(--good);background:var(--good-bg)}.verdict.no{border-color:var(--bad);background:var(--bad-bg)}.verdict .big{font-size:1.15rem;font-weight:800}',
    '.card3{background:var(--panel2);border:2px solid var(--line);border-radius:14px;padding:1rem;text-align:center;min-height:6rem;display:flex;flex-direction:column;justify-content:center;gap:.2rem}',
    '.card3 .term{font-size:1.6rem;font-weight:800}.card3 .sm{color:var(--muted);font-size:.85rem}',
    '.scorebar{display:flex;gap:1rem;flex-wrap:wrap;font-weight:700;font-variant-numeric:tabular-nums}',
    '.chk{display:flex;gap:.5rem;align-items:flex-start;margin:.25rem 0}.chk input{margin-top:.3rem;width:1.1rem;height:1.1rem}',
    '.chk.done span{color:var(--muted);text-decoration:line-through}'
  ].join(''));

  const KIND_NAME = { alkali: 'Alkali metals', alkaline: 'Alkaline earth metals', transition: 'Transition metals', metal: 'Other metals', metalloid: 'Metalloids', nonmetal: 'Nonmetals', halogen: 'Halogens', noble: 'Noble gases' };
  const KIND_FILL = { alkali: '#f7b9aa', alkaline: '#f8d89c', transition: '#bcd7f5', metal: '#d3dbe6', metalloid: '#9fdcd6', nonmetal: '#b7e6bd', halogen: '#f3ea8f', noble: '#dcbdf0' };
  const KINDS = Object.keys(KIND_NAME);
  const E = MGE.list;

  /* ================= TOPIC 1: periodic table ================= */
  const PROPS = {
    kind: { label: 'Category (family)' },
    radius: { label: 'Atomic radius', unit: 'pm', fmt: (e) => String(e.radius), get: (e) => e.radius, lo: 'small', hi: 'large' },
    ie1: { label: 'First ionization energy', unit: 'kJ/mol', fmt: (e) => String(e.ie1), get: (e) => e.ie1, lo: 'low', hi: 'high' },
    en: { label: 'Electronegativity', unit: '(Pauling)', fmt: (e) => (e.en === null ? 'n/a' : e.en.toFixed(2)), get: (e) => e.en, lo: 'low', hi: 'high' }
  };
  const shade = (t) => { const L = 94 - t * 66; return { bg: 'hsl(215,68%,' + L.toFixed(1) + '%)', fg: L < 58 ? '#ffffff' : '#162033' }; };
  const commonIon = (e) => {
    if (e.kind === 'noble') return 'none (stable, does not form ions)';
    if (e.charge === null) return 'varies (usually shares electrons)';
    const c = e.charge; return ionHtml(e.sym, c) + ' (' + (c > 0 ? '+' : MINUS) + Math.abs(c) + ')';
  };
  function buildPeriodicWidget(root) {
    let mode = 'kind', sel = 11, focus = null;
    const grid = h('div', { class: 'pt', role: 'group', 'aria-label': 'Periodic table, elements 1 to 56' });
    const wrap = h('div', { class: 'pt-wrap' }, grid);
    const legend = h('div'), card = h('div', { class: 'readout', 'aria-live': 'polite' });
    const range = (p) => { const v = E.map(PROPS[p].get).filter((x) => x !== null); return [Math.min.apply(null, v), Math.max.apply(null, v)]; };
    const drawLegend = () => {
      legend.innerHTML = '';
      if (mode === 'kind') {
        const row = h('div', { class: 'lgd' });
        KINDS.forEach((k) => row.appendChild(h('button', { class: 'chip' + (focus === k ? ' on' : ''), style: 'background:' + KIND_FILL[k], text: KIND_NAME[k], 'aria-pressed': focus === k ? 'true' : 'false', onclick: () => { focus = focus === k ? null : k; draw(); } })));
        legend.appendChild(row); legend.appendChild(h('small', { text: 'Tip: click a family name to highlight it on the table.' }));
      } else {
        const p = PROPS[mode], [lo, hi] = range(mode), a = shade(0).bg, z = shade(1).bg;
        legend.appendChild(h('div', { class: 'gradrow' }, h('span', { text: p.lo + ' (' + lo + (p.unit === '(Pauling)' ? '' : ' ' + p.unit) + ')' }),
          h('div', { class: 'grad', style: 'background:linear-gradient(90deg,' + a + ',' + z + ')', role: 'img', 'aria-label': 'Light is low, dark is high' }), h('span', { text: p.hi + ' (' + hi + (p.unit === '(Pauling)' ? '' : ' ' + p.unit) + ')' })));
        legend.appendChild(h('small', { text: 'Darker blue = higher value, and the number is printed on every tile. Grey tiles (n/a): the noble gases He, Ne, Ar have no electronegativity value.' }));
      }
    };
    const drawCard = () => {
      const e = MGE.byZ[sel];
      card.innerHTML = '';
      card.appendChild(h('div', { class: 'ecard' },
        h('div', { class: 'big k-' + e.kind }, h('span', { class: 'z', text: e.z }), h('span', { class: 's', text: e.sym })),
        h('div', null, h('h4', { text: e.name + ' (' + e.sym + ')' }), h('dl', { class: 'facts', html:
          [['Atomic number Z', e.z], ['Atomic mass', e.mass.toFixed(2) + ' amu'], ['Group', e.group], ['Period', e.period], ['Family', KIND_NAME[e.kind] + (e.sym === 'H' ? ' (H is a nonmetal)' : '')],
           ['Valence electrons', MGE.valence(e.z)], ['Common ion', commonIon(e)], ['Atomic radius', e.radius + ' pm'], ['First ionization energy', e.ie1 + ' kJ/mol'],
           ['Electronegativity', e.en === null ? 'n/a (noble gas)' : e.en.toFixed(2)], ['Configuration', MGE.configStr(e.z)], ['Condensed', MGE.configStr(e.z, { condensed: true })]]
            .map((r) => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') }))));
    };
    const draw = () => {
      grid.innerHTML = '';
      grid.appendChild(h('div'));
      for (let g = 1; g <= 18; g++) grid.appendChild(h('div', { class: 'hd', text: g, style: 'grid-column:' + (g + 1) + ';grid-row:1' }));
      for (let p = 1; p <= 6; p++) grid.appendChild(h('div', { class: 'rl', text: p, style: 'grid-column:1;grid-row:' + (p + 1) }));
      const [lo, hi] = mode === 'kind' ? [0, 1] : range(mode);
      E.forEach((e) => {
        let cls = 'pt-tile', st = 'grid-column:' + (e.group + 1) + ';grid-row:' + (e.period + 1) + ';', val = '';
        if (mode === 'kind') { cls += ' k-' + e.kind; if (focus && focus !== e.kind) cls += ' dim'; }
        else {
          const v = PROPS[mode].get(e); val = PROPS[mode].fmt(e);
          if (v === null) st += 'background:#9aa3b2;color:#0b1020;'; else { const s = shade((v - lo) / (hi - lo)); st += 'background:' + s.bg + ';color:' + s.fg + ';'; }
        }
        if (e.z === sel) cls += ' sel';
        const b = h('button', { class: cls, style: st, 'aria-label': e.name + ', atomic number ' + e.z + (val ? ', ' + val : ''), 'aria-pressed': e.z === sel ? 'true' : 'false', onclick: () => { sel = e.z; draw(); drawCard(); } },
          h('span', { class: 'z', text: e.z }), h('span', { class: 's', text: e.sym }), val ? h('span', { class: 'v', text: val }) : null);
        grid.appendChild(b);
      });
      grid.appendChild(h('div', { class: 'pt-gap', style: 'grid-column:4;grid-row:7', text: '57–71' }));
      drawLegend();
    };
    root.appendChild(ctl.row(ctl.select('Color the tiles by', Object.keys(PROPS).map((k) => ({ v: k, t: PROPS[k].label })), 'kind', (v) => { mode = v; draw(); })));
    root.appendChild(legend); root.appendChild(wrap);
    root.appendChild(h('small', { text: 'Period 6 shows only Cs and Ba. The dashed box (57–71) is the f-block (lanthanides), which sits in a separate strip under the main table and is not needed for this exam. Click any tile for its card.' }));
    root.appendChild(card);
    draw(); drawCard();
    root.__set = (m, z) => { if (m) mode = m; if (z) sel = z; focus = null; draw(); drawCard(); };
  }

  /* the staircase picture: every element from H to Ba as a small tile */
  function whereDiagram() {
    const P = 37, T = 32, L0 = 30, TOP = 30, gap = 5, W = 700, H = 32 + 6 * 37 + 78;
    const b = SV.make(W, H, { title: 'Where things are on the periodic table', desc: 'Elements 1 to 56 colored by family with the metal and nonmetal staircase line' });
    const X = (c) => L0 + (c - 1) * P, Y = (r) => TOP + (r - 1) * T;
    for (let g = 1; g <= 18; g++) b.text(X(g) + P / 2, TOP - 10, String(g), { size: 12, fill: C.muted });
    for (let p = 1; p <= 6; p++) b.text(L0 - 8, Y(p) + T / 2 + 4, String(p), { size: 12, fill: C.muted, anchor: 'end' });
    E.forEach((e) => {
      b.rect(X(e.group) + gap / 2, Y(e.period) + gap / 2, P - gap, T - gap, { fill: KIND_FILL[e.kind], stroke: '#3b4660', sw: 1, rx: 3 });
      b.text(X(e.group) + P / 2, Y(e.period) + T / 2 + 4, e.sym, { size: 12, fill: '#162033', weight: 700 });
    });
    b.poly([[X(13), Y(2)], [X(13), Y(3)], [X(14), Y(3)], [X(14), Y(5)], [X(15), Y(5)], [X(15), Y(6)], [X(17), Y(6)]], { stroke: '#c2255c', sw: 3 });
    b.text(X(3) + 4, Y(1) + 14, 'Metals: left of the staircase', { size: 13, anchor: 'start', weight: 700 });
    b.text(X(3) + 4, Y(1) + 34, '(about 75% of all elements)', { size: 12, anchor: 'start', fill: C.muted });
    b.text(X(6) + 4, Y(3) + 14, 'Staircase line', { size: 13, anchor: 'start', fill: '#c2255c', weight: 700 });
    b.text(X(6) + 4, Y(3) + 33, 'Metalloids touch it (B, Si, Ge, As, Sb, Te)', { size: 12, anchor: 'start', fill: C.muted });
    b.text(X(6) + 4, Y(2) + 14, 'Nonmetals: right of it, plus H', { size: 13, anchor: 'start', weight: 700 });
    const ly = TOP + 6 * T + 24; let x = L0, y = ly;
    KINDS.forEach((k) => {
      const w = SV.tw(KIND_NAME[k], 12) + 30;
      if (x + w > W - 10) { x = L0; y += 24; }
      b.rect(x, y - 11, 14, 14, { fill: KIND_FILL[k], stroke: '#3b4660', sw: 1, rx: 3 });
      b.text(x + 20, y + 1, KIND_NAME[k], { size: 12, anchor: 'start' });
      x += w + 12;
    });
    return b.html();
  }
  function trendDiagram() {
    const b = SV.make(640, 300, { title: 'Periodic trends', desc: 'Directions in which radius, ionization energy and electronegativity increase' });
    b.rect(170, 50, 330, 190, { fill: C.panel2, stroke: C.line, sw: 1.5, rx: 8 });
    b.text(335, 140, 'Periodic table', { size: 16, weight: 700, fill: C.muted });
    b.line(170, 34, 500, 34, { arrow: 'end', stroke: C.g, sw: 2.5 });
    b.text(335, 22, 'IE and electronegativity increase', { size: 13, fill: C.g, weight: 700 });
    b.line(154, 50, 154, 240, { arrow: 'end', stroke: C.f, sw: 2.5 });
    b.text(144, 108, 'Radius and', { size: 13, anchor: 'end', fill: C.f, weight: 700 });
    b.text(144, 126, 'metallic character', { size: 13, anchor: 'end', fill: C.f, weight: 700 });
    b.text(144, 144, 'increase', { size: 13, anchor: 'end', fill: C.f, weight: 700 });
    b.line(500, 258, 170, 258, { arrow: 'end', stroke: C.n, sw: 2.5 });
    b.text(335, 282, 'Atomic radius increases (toward the left)', { size: 13, fill: C.n, weight: 700 });
    b.text(515, 108, 'Right and up:', { size: 13, anchor: 'start', weight: 700 });
    b.text(515, 126, 'small atoms that', { size: 12, anchor: 'start', fill: C.muted });
    b.text(515, 142, 'hold electrons', { size: 12, anchor: 'start', fill: C.muted });
    b.text(515, 158, 'tightly (F is the', { size: 12, anchor: 'start', fill: C.muted });
    b.text(515, 174, 'extreme)', { size: 12, anchor: 'start', fill: C.muted });
    return b.html();
  }
  const pdrill = (R) => {
    const e = R.pick(E.filter((x) => x.z <= 56 && x.kind !== 'transition' && x.sym !== 'He'));
    const what = R.pick(['v', 'g', 'p']);
    const text = { v: ['How many <b>valence electrons</b> does ' + e.name + ' (' + e.sym + ') have?', MGE.valence(e.z), 'Main-group valence electrons = last digit of the group number (group 13 to 18: group minus 10).'],
      g: ['In which <b>group</b> (1 to 18) is ' + e.name + ' (' + e.sym + ')?', e.group, 'Look up the column number above ' + e.sym + '.'],
      p: ['In which <b>period</b> (row) is ' + e.name + ' (' + e.sym + ')?', e.period, 'The period equals the number of the outermost electron shell.'] }[what];
    return { q: text[0], ans: text[1], tol: 0.001, hint: text[2], show: e.name + ': group ' + e.group + ', period ' + e.period + ', ' + MGE.valence(e.z) + ' valence electrons; configuration ' + MGE.configStr(e.z, { condensed: true }) + '.' };
  };
  const topic1 = {
    id: 'ref-ptable', title: 'Periodic table', summary: 'Interactive table: families, trends, and a card for every element.',
    sections: [
      { title: 'Explore the table', blocks: [
        { t: 'widget', title: 'Interactive periodic table (H to Ba)', desc: 'Switch the coloring to see a trend. Click an element for its card.',
          build: buildPeriodicWidget,
          states: [{ name: 'radius, Cs', set(root) { root.parentNode.querySelector('select').value = 'radius'; root.parentNode.querySelector('select').dispatchEvent(new Event('change')); } },
            { name: 'ionization, F', set(root) { const s = root.parentNode.querySelector('select'); s.value = 'ie1'; s.dispatchEvent(new Event('change')); root.querySelector('.pt-tile').click(); } },
            { name: 'electronegativity', set(root) { const s = root.parentNode.querySelector('select'); s.value = 'en'; s.dispatchEvent(new Event('change')); } },
            { name: 'families', set(root) { const s = root.parentNode.querySelector('select'); s.value = 'kind'; s.dispatchEvent(new Event('change')); root.querySelector('.chip').click(); } }] },
        { t: 'tip', items: ['The exam gives you a periodic table, so you do not memorize masses. You <b>do</b> need to read it fast: group, period, and where the metals, nonmetals and metalloids are.', 'Group number tells you valence electrons and (for groups 1, 2, 13 to 18) the ion charge. Period tells you the outer shell.'] }
      ] },
      { title: 'Where things are', blocks: [
        { t: 'diagram', id: 'ref-where', caption: 'Every element from hydrogen to barium, colored by family. The pink staircase separates metals from nonmetals; the metalloids sit on it.', svg: whereDiagram },
        { t: 'key', items: [
          '<b>Groups</b> are the 18 columns. Elements in a group have the same number of valence electrons, so they behave alike. <b>Periods</b> are the 7 rows; the period number is the outer shell.',
          '<b>Alkali metals</b> (group 1: Li, Na, K, Rb, Cs): soft, very reactive, form +1 ions. Hydrogen is in group 1 but is a <b>nonmetal</b>.',
          '<b>Alkaline earth metals</b> (group 2: Be, Mg, Ca, Sr, Ba): form +2 ions.',
          '<b>Halogens</b> (group 17: F, Cl, Br, I): the most reactive nonmetals, form 1− ions, exist as diatomic molecules (F<sub>2</sub>, Cl<sub>2</sub>, Br<sub>2</sub>, I<sub>2</sub>).',
          '<b>Noble gases</b> (group 18: He, Ne, Ar, Kr, Xe): full outer shell, essentially unreactive.',
          '<b>Transition metals</b> (groups 3 to 12): can form more than one ion (Fe<sup>2+</sup> and Fe<sup>3+</sup>).',
          '<b>Metalloids</b> (B, Si, Ge, As, Sb, Te) lie along the staircase and have properties between metals and nonmetals (semiconductors).',
          'Metals: shiny, conduct, lose electrons. Nonmetals: dull, poor conductors, gain electrons. The 7 diatomic elements: H, N, O, F, Cl, Br, I.'] },
        { t: 'warn', items: ['Hydrogen is <b>not</b> an alkali metal even though it is at the top of group 1.', 'Aluminum is a <b>metal</b> (it touches the staircase but is not a metalloid). Group 13 is B (metalloid) then Al, Ga, In (metals).', 'He is in group 18 but has 2 valence electrons, not 8.'] }
      ] },
      { title: 'Trends', blocks: [
        { t: 'diagram', id: 'ref-trends', caption: 'Three arrows cover most trend questions. Fluorine is the most electronegative element; cesium has the lowest ionization energy and one of the largest radii (in this table).', svg: trendDiagram },
        { t: 'key', items: ['<b>Across a period</b> (left to right): more protons pull the same shell harder, so radius <b>decreases</b>, ionization energy and electronegativity <b>increase</b>.',
          '<b>Down a group</b>: more shells and more shielding, so radius <b>increases</b>, ionization energy and electronegativity <b>decrease</b>.',
          '<b>Ionization energy</b> = energy to remove one electron from a gaseous atom. <b>Electronegativity</b> = how strongly an atom pulls shared electrons in a bond.',
          'Why: Coulomb’s law. The force on an outer electron is the effective nuclear charge acting across the distance to the nucleus, F ∝ q<sub>1</sub>q<sub>2</sub>/r<sup>2</sup>.'] },
        { t: 'example', title: 'Rank by trend using the table', problem: 'Rank Na, Mg, K and Cl from <b>smallest to largest atomic radius</b>, and name the one with the highest first ionization energy.',
          steps: [{ h: 'Place them', html: 'Na and Mg are in period 3 (groups 1 and 2), Cl is in period 3 (group 17), K is in period 4 (group 1).', why: 'Same period: compare by group. Same group: compare by period.' },
            { h: 'Across period 3', html: 'Radius decreases left to right: ' + MG.n('Na > Mg > Cl') + '.' },
            { h: 'Add K', html: 'K is directly below Na, so K has one more shell: it is the largest of all.' },
            { h: 'Ionization energy', html: 'IE increases to the right and up. Cl is far right in period 3, so Cl has the highest IE.' }],
          answer: 'Radius, smallest to largest: ' + MG.f('Cl < Mg < Na < K') + '; highest ionization energy: ' + MG.f('Cl') + '.' },
        { t: 'example', title: 'Read an element\u2019s card', problem: 'Use the periodic table to give the group, period, valence electrons, condensed configuration and common ion of selenium (Se).',
          steps: [{ h: 'Locate it', html: 'Se is Z = ' + MG.g('34') + ', in group ' + MG.g('16') + ' and period ' + MG.g('4') + ' (chalcogens, below O and S).' },
            { h: 'Valence electrons', html: 'Group 16 means ' + MG.n('6') + ' valence electrons (group number minus 10).' },
            { h: 'Configuration', html: MG.f(MGE.configStr(34, { condensed: true })) + ' (the 3d is full and 4s 4p hold the 6 valence electrons).' },
            { h: 'Common ion', html: 'It needs 2 more electrons to reach an octet, so it forms ' + MG.f('Se<sup>2\u2212</sup>') + '.' }],
          answer: 'Group 16, period 4, 6 valence electrons, ' + MG.f(MGE.configStr(34, { condensed: true })) + ', ion Se<sup>2\u2212</sup>.' },
        { t: 'check', q: 'Which element has the <b>lowest</b> electronegativity?', choices: ['F', 'Cl', 'Cs', 'Li'], answer: 2, why: 'Electronegativity falls down a group and from right to left, so the element at the lower left (Cs among these) is lowest.',
          explain: ['F is the most electronegative element.', 'Cl is a halogen, high EN.', '', 'Li is higher on the table than Cs, so it holds electrons more tightly than Cs.'] },
        { t: 'check', q: 'Atoms of which element are <b>larger</b> than Ca atoms?', choices: ['Mg', 'K', 'Br', 'Ga'], answer: 1, why: 'K is left of Ca in the same period (radius shrinks left to right so K is larger). Mg is above Ca. Br and Ga are to the right.',
          explain: ['Mg is above Ca: fewer shells, smaller.', '', 'Br is farther right in the same period: smaller.', 'Ga is farther right in the same period: smaller.'] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'drill', title: 'Read the table: valence electrons, group or period', make: pdrill },
        { t: 'check', q: 'An atom has 7 valence electrons and 4 occupied shells. Which element is it?', choices: ['Cl', 'Br', 'I', 'Kr'], answer: 1, why: '7 valence electrons means group 17 (halogen). Four shells means period 4: bromine.',
          explain: ['Cl has only 3 shells.', '', 'I has 5 shells.', 'Kr has 8 valence electrons.'] }
      ] }
    ]
  };

  /* ================= TOPIC 2: solubility rules ================= */
  // cations: sym, charge, name, class (g1 = group 1, nh4, g2 = group 2, '' other), poly (needs parentheses)
  const CATS = [
    { id: 'Li', sym: 'Li', ch: 1, name: 'lithium', cls: 'g1' }, { id: 'Na', sym: 'Na', ch: 1, name: 'sodium', cls: 'g1' }, { id: 'K', sym: 'K', ch: 1, name: 'potassium', cls: 'g1' },
    { id: 'NH4', sym: 'NH4', ch: 1, name: 'ammonium', cls: 'nh4', poly: true }, { id: 'Ag', sym: 'Ag', ch: 1, name: 'silver', cls: '' },
    { id: 'Mg', sym: 'Mg', ch: 2, name: 'magnesium', cls: 'g2' }, { id: 'Ca', sym: 'Ca', ch: 2, name: 'calcium', cls: 'g2' }, { id: 'Sr', sym: 'Sr', ch: 2, name: 'strontium', cls: 'g2' }, { id: 'Ba', sym: 'Ba', ch: 2, name: 'barium', cls: 'g2' },
    { id: 'Pb', sym: 'Pb', ch: 2, name: 'lead(II)', cls: '' }, { id: 'Hg2', sym: 'Hg2', ch: 2, name: 'mercury(I)', cls: '', poly: true },
    { id: 'Zn', sym: 'Zn', ch: 2, name: 'zinc', cls: '' }, { id: 'Fe2', sym: 'Fe', ch: 2, name: 'iron(II)', cls: '' }, { id: 'Cu2', sym: 'Cu', ch: 2, name: 'copper(II)', cls: '' }, { id: 'Ni', sym: 'Ni', ch: 2, name: 'nickel(II)', cls: '' },
    { id: 'Al', sym: 'Al', ch: 3, name: 'aluminum', cls: '' }, { id: 'Fe3', sym: 'Fe', ch: 3, name: 'iron(III)', cls: '' }, { id: 'Cr', sym: 'Cr', ch: 3, name: 'chromium(III)', cls: '' }
  ];
  const ANS = [
    { id: 'Cl', sym: 'Cl', ch: -1, name: 'chloride' }, { id: 'Br', sym: 'Br', ch: -1, name: 'bromide' }, { id: 'I', sym: 'I', ch: -1, name: 'iodide' },
    { id: 'NO3', sym: 'NO3', ch: -1, name: 'nitrate', poly: true }, { id: 'CH3COO', sym: 'CH3COO', ch: -1, name: 'acetate', poly: true },
    { id: 'ClO3', sym: 'ClO3', ch: -1, name: 'chlorate', poly: true }, { id: 'ClO4', sym: 'ClO4', ch: -1, name: 'perchlorate', poly: true },
    { id: 'SO4', sym: 'SO4', ch: -2, name: 'sulfate', poly: true }, { id: 'OH', sym: 'OH', ch: -1, name: 'hydroxide', poly: true },
    { id: 'S', sym: 'S', ch: -2, name: 'sulfide' }, { id: 'CO3', sym: 'CO3', ch: -2, name: 'carbonate', poly: true }, { id: 'SO3', sym: 'SO3', ch: -2, name: 'sulfite', poly: true },
    { id: 'PO4', sym: 'PO4', ch: -3, name: 'phosphate', poly: true }
  ];
  const catBy = (id) => CATS.find((c) => c.id === id), anBy = (id) => ANS.find((a) => a.id === id);
  const catHtml = (c) => ionHtml(c.sym, c.ch);
  const anHtml = (a) => ionHtml(a.sym, a.ch);
  function formulaOf(c, a) {
    const g = gcd(c.ch, -a.ch), nc = -a.ch / g, na = c.ch / g;
    const part = (x, n) => (n > 1 ? (x.poly ? '(' + x.sym + ')' + n : x.sym + n) : x.sym);
    return part(c, nc) + part(a, na);
  }
  const nameOf = (c, a) => c.name + ' ' + a.name;
  /* returns {s: 'sol' | 'insol' | 'slight', rule: n, why: html} */
  function solubility(c, a) {
    const cx = (t) => catHtml(c) + ' ' + t;
    if (c.cls === 'g1' || c.cls === 'nh4') return { s: 'sol', rule: 1, why: 'Rule 1: every compound of a Group 1 ion or ammonium (' + catHtml(c) + ') is soluble. No exceptions.' };
    if (['NO3', 'CH3COO', 'ClO3', 'ClO4'].includes(a.id)) return { s: 'sol', rule: 2, why: 'Rule 2: all nitrates, acetates, chlorates and perchlorates are soluble (' + anHtml(a) + '). No exceptions.' };
    if (['Cl', 'Br', 'I'].includes(a.id)) {
      if (['Ag', 'Pb', 'Hg2'].includes(c.id)) return { s: 'insol', rule: 3, why: 'Rule 3 has an exception: halides (Cl<sup>−</sup>, Br<sup>−</sup>, I<sup>−</sup>) are soluble <b>except</b> with Ag<sup>+</sup>, Pb<sup>2+</sup> and Hg<sub>2</sub><sup>2+</sup>. ' + catHtml(c) + ' is one of them.' };
      return { s: 'sol', rule: 3, why: 'Rule 3: halides are soluble, and ' + catHtml(c) + ' is not one of the exceptions (Ag<sup>+</sup>, Pb<sup>2+</sup>, Hg<sub>2</sub><sup>2+</sup>).' };
    }
    if (a.id === 'SO4') {
      if (['Ba', 'Sr', 'Pb', 'Ca', 'Ag', 'Hg2'].includes(c.id)) return { s: 'insol', rule: 4, why: 'Rule 4 has an exception: sulfates are soluble <b>except</b> with Ba<sup>2+</sup>, Sr<sup>2+</sup>, Pb<sup>2+</sup>, Ca<sup>2+</sup>, Ag<sup>+</sup>, Hg<sub>2</sub><sup>2+</sup>. ' + catHtml(c) + ' is on that list.' };
      return { s: 'sol', rule: 4, why: 'Rule 4: sulfates are soluble, and ' + catHtml(c) + ' is not on the exception list.' };
    }
    if (a.id === 'OH') {
      if (['Ba', 'Sr'].includes(c.id)) return { s: 'sol', rule: 5, why: 'Rule 5 has an exception: hydroxides are insoluble <b>except</b> with Group 1, NH<sub>4</sub><sup>+</sup>, Ba<sup>2+</sup> and Sr<sup>2+</sup>. ' + catHtml(c) + ' is one, so it is soluble.' };
      if (c.id === 'Ca') return { s: 'slight', rule: 5, why: 'Ca(OH)<sub>2</sub> is only <b>slightly soluble</b>. Many sheets list it as soluble, some as insoluble: follow the sheet you are given.' };
      return { s: 'insol', rule: 5, why: 'Rule 5: hydroxides are insoluble unless the cation is Group 1, NH<sub>4</sub><sup>+</sup>, Ba<sup>2+</sup> or Sr<sup>2+</sup>. ' + catHtml(c) + ' is not, so it is insoluble.' };
    }
    if (a.id === 'S' && c.cls === 'g2') return { s: 'sol', rule: 6, why: 'Rule 6 exception: sulfides are insoluble except with Group 1, Group 2 and NH<sub>4</sub><sup>+</sup>. ' + catHtml(c) + ' is Group 2.' };
    return { s: 'insol', rule: 6, why: 'Rule 6: carbonates, phosphates, sulfites and sulfides (' + anHtml(a) + ') are insoluble unless the cation is Group 1 or NH<sub>4</sub><sup>+</sup> (sulfides also dissolve with Group 2). ' + catHtml(c) + ' is not an exception.' };
  }
  const verdictHtml = (c, a) => {
    const r = solubility(c, a);
    const head = r.s === 'sol' ? 'Soluble' : r.s === 'slight' ? 'Slightly soluble' : 'Insoluble (a precipitate forms)';
    return { cls: r.s === 'sol' ? 'yes' : r.s === 'insol' ? 'no' : '', html: '<div class="big">' + fm(formulaOf(c, a)) + ' (' + nameOf(c, a) + '): ' + head + '</div><div>' + r.why + '</div>' };
  };
  function buildSolLookup(root) {
    const out = h('div', { class: 'verdict' });
    let cid = 'Pb', aid = 'Cl';
    const draw = () => { const v = verdictHtml(catBy(cid), anBy(aid)); out.className = 'verdict ' + v.cls; out.innerHTML = v.html; };
    const sc = ctl.select('Cation (positive ion)', CATS.map((c) => ({ v: c.id, t: c.name + '  ' + c.sym.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]) + (c.ch === 1 ? '⁺' : (c.ch === 2 ? '²⁺' : '³⁺')) })), cid, (v) => { cid = v; draw(); });
    const sa = ctl.select('Anion (negative ion)', ANS.map((a) => ({ v: a.id, t: a.name })), aid, (v) => { aid = v; draw(); });
    root.appendChild(ctl.row(sc, sa)); root.appendChild(out); draw();
  }
  function buildSolQuiz(root) {
    let score = 0, tries = 0, cur = null, answered = false;
    const stat = h('div', { class: 'scorebar' }), q = h('div', { class: 'card3' }), fb = h('div', { class: 'verdict', hidden: true });
    const pair = () => { let c, a; do { c = MG.rand.pick(CATS); a = MG.rand.pick(ANS); } while (c.id === 'Ca' && a.id === 'OH'); return { c, a }; };
    const next = () => { cur = pair(); answered = false; q.innerHTML = '<span class="sm">Is this compound soluble in water?</span><span class="term">' + fm(formulaOf(cur.c, cur.a)) + '</span><span class="sm">' + nameOf(cur.c, cur.a) + '</span>'; fb.hidden = true; };
    const upd = () => { stat.textContent = 'Score: ' + score + ' / ' + tries; };
    const answer = (guessSol) => {
      if (answered) return; answered = true; tries++;
      const r = solubility(cur.c, cur.a), ok = (r.s === 'sol') === guessSol; if (ok) score++;
      fb.hidden = false; fb.className = 'verdict ' + (ok ? 'yes' : 'no');
      fb.innerHTML = '<div class="big">' + (ok ? 'Correct.' : 'Not quite.') + ' It is ' + (r.s === 'sol' ? 'soluble' : 'insoluble') + '.</div><div>' + r.why + '</div>'; upd();
    };
    root.appendChild(stat); root.appendChild(q);
    root.appendChild(h('div', { class: 'btns' }, ctl.button('Soluble', () => answer(true), 'primary'), ctl.button('Insoluble (precipitate)', () => answer(false), 'primary'), ctl.button('Next compound', next), ctl.button('Reset score', () => { score = 0; tries = 0; upd(); next(); }, 'ghost')));
    root.appendChild(fb); next(); upd();
  }
  const solRows = [
    ['1', 'Group 1 ions (Li<sup>+</sup>, Na<sup>+</sup>, K<sup>+</sup> ...) and ammonium NH<sub>4</sub><sup>+</sup>', MG.f('Soluble'), 'None'],
    ['2', 'Nitrate NO<sub>3</sub><sup>−</sup>, acetate CH<sub>3</sub>COO<sup>−</sup>, chlorate ClO<sub>3</sub><sup>−</sup>, perchlorate ClO<sub>4</sub><sup>−</sup>', MG.f('Soluble'), 'None'],
    ['3', 'Chloride, bromide, iodide (Cl<sup>−</sup>, Br<sup>−</sup>, I<sup>−</sup>)', MG.f('Soluble'), 'Insoluble with Ag<sup>+</sup>, Pb<sup>2+</sup>, Hg<sub>2</sub><sup>2+</sup>'],
    ['4', 'Sulfate SO<sub>4</sub><sup>2−</sup>', MG.f('Soluble'), 'Insoluble with Ba<sup>2+</sup>, Sr<sup>2+</sup>, Pb<sup>2+</sup>, Ca<sup>2+</sup>, Ag<sup>+</sup>, Hg<sub>2</sub><sup>2+</sup>'],
    ['5', 'Hydroxide OH<sup>−</sup>', MG.n('Insoluble'), 'Soluble with Group 1, NH<sub>4</sub><sup>+</sup>, Ba<sup>2+</sup>, Sr<sup>2+</sup> (Ca(OH)<sub>2</sub> slightly)'],
    ['6', 'Carbonate CO<sub>3</sub><sup>2−</sup>, phosphate PO<sub>4</sub><sup>3−</sup>, sulfite SO<sub>3</sub><sup>2−</sup>, sulfide S<sup>2−</sup>', MG.n('Insoluble'), 'Soluble with Group 1 and NH<sub>4</sub><sup>+</sup> (sulfides also with Group 2)']
  ];
  const topic2 = {
    id: 'ref-solubility', title: 'Solubility rules', summary: 'Which ionic compounds dissolve; lookup and quiz tools.',
    sections: [
      { title: 'The rules', blocks: [
        { t: 'table', caption: 'Standard solubility rules (a version of this sheet is provided on the exam)', head: ['#', 'Anion or cation', 'Usually', 'Exceptions'], rows: solRows, note: 'Apply the rules in order: rule 1 and 2 beat everything else. An ionic compound is <b>soluble</b> if it dissolves to give separate aq ions, <b>insoluble</b> if it stays together as a solid (precipitate).' },
        { t: 'key', items: ['<b>Always soluble</b> (memory aid <b>NAG CAP</b>): <b>N</b>itrate, <b>A</b>cetate, <b>G</b>roup 1, <b>C</b>hlorate, <b>A</b>mmonium, <b>P</b>erchlorate.',
          'Halides (Cl, Br, I) are soluble except <b>Ag, Pb, Hg₂</b> (“HAP”: Hg, Ag, Pb). Sulfates are soluble except <b>Ba, Sr, Pb, Ca, Ag, Hg₂</b> (“Ba Sr Pb Ca Ag Hg”).',
          'Mostly insoluble anions (“CHPS”): <b>C</b>arbonate (and sulfite), <b>H</b>ydroxide, <b>P</b>hosphate, <b>S</b>ulfide. They dissolve only with Group 1 and ammonium.',
          'A <b>precipitate</b> forms when the cation of one solution can pair with the anion of the other to make an <b>insoluble</b> compound.'] },
        { t: 'warn', items: ['Soluble does not mean “dissolves a lot”: it is a yes/no label on your sheet. Always check the exception list for halides and sulfates.', 'Write the formula with the charges balanced <b>before</b> deciding: the compound must have a total charge of zero (Mg<sup>2+</sup> with OH<sup>−</sup> is Mg(OH)<sub>2</sub>).'] }
      ] },
      { title: 'Lookup tool', blocks: [
        { t: 'widget', title: 'Solubility lookup', desc: 'Pick a cation and an anion. You get the formula, the verdict and the exact rule used.', build: buildSolLookup,
          states: [{ name: 'PbI2 type', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Pb'; s[0].dispatchEvent(new Event('change')); s[1].value = 'I'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'Ca(OH)2', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Ca'; s[0].dispatchEvent(new Event('change')); s[1].value = 'OH'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'sodium phosphate', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Na'; s[0].dispatchEvent(new Event('change')); s[1].value = 'PO4'; s[1].dispatchEvent(new Event('change')); } }] }
      ] },
      { title: 'Precipitation examples', blocks: [
        { t: 'example', title: 'Does a precipitate form? (lead nitrate + potassium iodide)', problem: 'Aqueous Pb(NO<sub>3</sub>)<sub>2</sub> is mixed with aqueous KI. Predict the precipitate and write the net ionic equation.',
          steps: [{ h: 'Swap partners', html: 'The ions are Pb<sup>2+</sup>, NO<sub>3</sub><sup>−</sup>, K<sup>+</sup>, I<sup>−</sup>. New pairs: ' + MG.n(fm('PbI2')) + ' and ' + MG.n(fm('KNO3')) + '.', why: 'Balance the charges to get the formulas: Pb<sup>2+</sup> needs two I<sup>−</sup>.' },
            { h: 'Check each with the rules', html: 'KNO<sub>3</sub>: Group 1 and nitrate, soluble (rules 1 and 2). PbI<sub>2</sub>: iodide is soluble <b>except</b> with Pb<sup>2+</sup>, so ' + MG.f('insoluble') + '.' },
            { h: 'Write the full equation', html: MG.eq(fm('Pb(NO3)2(aq) + 2 KI(aq) → PbI2(s) + 2 KNO3(aq)')) },
            { h: 'Net ionic: delete spectators', html: 'K<sup>+</sup> and NO<sub>3</sub><sup>−</sup> appear unchanged on both sides, so they are spectator ions.' }],
          answer: MG.f(fm('Pb^2+(aq) + 2 I^-(aq) → PbI2(s)')) + ' (yellow solid).' },
        { t: 'example', title: 'Which of these is insoluble?', problem: 'Which one of these compounds is <b>insoluble</b> in water? (NH<sub>4</sub>)<sub>2</sub>CO<sub>3</sub>, BaCl<sub>2</sub>, Mg(OH)<sub>2</sub>, Cu(NO<sub>3</sub>)<sub>2</sub>.',
          steps: [{ h: 'Test one at a time', html: '(NH<sub>4</sub>)<sub>2</sub>CO<sub>3</sub> contains NH<sub>4</sub><sup>+</sup>: rule 1, soluble. Cu(NO<sub>3</sub>)<sub>2</sub> is a nitrate: rule 2, soluble.' },
            { h: 'Halide check', html: 'BaCl<sub>2</sub>: chloride is soluble and Ba<sup>2+</sup> is not an exception (the exceptions are Ag, Pb, Hg₂). Soluble.' },
            { h: 'Hydroxide', html: 'Mg(OH)<sub>2</sub>: hydroxides are insoluble unless Group 1, NH<sub>4</sub><sup>+</sup>, Ba<sup>2+</sup>, Sr<sup>2+</sup>. Mg is none of these.' }],
          answer: MG.f(fm('Mg(OH)2')) + ' is insoluble.' },
        { t: 'check', q: 'Aqueous Na<sub>2</sub>SO<sub>4</sub> is mixed with aqueous BaCl<sub>2</sub>. What precipitates?', choices: ['NaCl', 'BaSO<sub>4</sub>', 'Na<sub>2</sub>Ba', 'No precipitate forms'], answer: 1, why: 'Swap partners: NaCl (soluble, Group 1) and BaSO<sub>4</sub> (sulfates are insoluble with Ba<sup>2+</sup>).',
          explain: ['NaCl is soluble: Group 1 salt.', '', 'Two positive ions never pair up.', 'A precipitate does form: BaSO₄.'] },
        { t: 'check', q: 'Which pair of solutions gives <b>no</b> precipitate?', choices: ['AgNO<sub>3</sub> + NaCl', 'K<sub>2</sub>S + Zn(NO<sub>3</sub>)<sub>2</sub>', 'Na<sub>3</sub>PO<sub>4</sub> + KNO<sub>3</sub>', 'MgCl<sub>2</sub> + Na<sub>2</sub>CO<sub>3</sub>'], answer: 2, why: 'Na<sub>3</sub>PO<sub>4</sub> + KNO<sub>3</sub> would only swap to Na<sup>+</sup> and K<sup>+</sup> compounds, and Group 1 and nitrate are always soluble.',
          explain: ['AgCl is insoluble.', 'ZnS is insoluble (sulfide, Zn is not Group 1 or 2).', '', 'MgCO<sub>3</sub> is insoluble.'] }
      ] },
      { title: 'Quiz yourself', blocks: [
        { t: 'widget', title: 'Soluble or insoluble?', desc: 'A random compound appears. Decide, then read the rule that applied. Aim for 10 in a row.', build: buildSolQuiz,
          states: [{ name: 'answer soluble', set(root) { root.querySelectorAll('.btn')[0].click(); } }, { name: 'answer insoluble', set(root) { root.querySelectorAll('.btn')[2].click(); root.querySelectorAll('.btn')[1].click(); } }] },
        { t: 'drill', title: 'Soluble or insoluble?', make: (R) => {
          let c, a; do { c = R.pick(CATS); a = R.pick(ANS); } while (c.id === 'Ca' && a.id === 'OH');
          const r = solubility(c, a); return { q: 'Is <b>' + fm(formulaOf(c, a)) + '</b> (' + nameOf(c, a) + ') soluble in water?', choices: ['Soluble', 'Insoluble'], ans: r.s === 'sol' ? 0 : 1, show: r.why }; } }
      ] }
    ]
  };

  /* ================= TOPIC 3: activity series ================= */
  const METALS = [['Li', 'Lithium', 1], ['K', 'Potassium', 1], ['Ba', 'Barium', 2], ['Sr', 'Strontium', 2], ['Ca', 'Calcium', 2], ['Na', 'Sodium', 1], ['Mg', 'Magnesium', 2], ['Al', 'Aluminum', 3],
    ['Mn', 'Manganese', 2], ['Zn', 'Zinc', 2], ['Cr', 'Chromium', 3], ['Fe', 'Iron', 2], ['Co', 'Cobalt', 2], ['Ni', 'Nickel', 2], ['Sn', 'Tin', 2], ['Pb', 'Lead', 2],
    ['H', 'Hydrogen (reference)', 1], ['Cu', 'Copper', 2], ['Ag', 'Silver', 1], ['Hg', 'Mercury', 2], ['Au', 'Gold', 3]];
  const ACT = METALS.map((m) => m[0]);
  const actIdx = (s) => ACT.indexOf(s);
  const WATER_METALS = ['Li', 'K', 'Ba', 'Sr', 'Ca', 'Na'];
  // solutions: label, metal symbol in it, its charge, anion, anion charge, #cations per formula unit; polyatomic anion?
  const SOLNS = [
    { id: 'FeCl2', cat: 'Fe', x: 2, an: 'Cl', q: -1, nc: 1, name: 'FeCl2' }, { id: 'AgNO3', cat: 'Ag', x: 1, an: 'NO3', q: -1, poly: true, nc: 1, name: 'AgNO3' }, { id: 'CuSO4', cat: 'Cu', x: 2, an: 'SO4', q: -2, poly: true, nc: 1, name: 'CuSO4' },
    { id: 'ZnCl2', cat: 'Zn', x: 2, an: 'Cl', q: -1, nc: 1, name: 'ZnCl2' }, { id: 'Mg(NO3)2', cat: 'Mg', x: 2, an: 'NO3', q: -1, poly: true, nc: 1, name: 'Mg(NO3)2' }, { id: 'Pb(NO3)2', cat: 'Pb', x: 2, an: 'NO3', q: -1, poly: true, nc: 1, name: 'Pb(NO3)2' },
    { id: 'AlCl3', cat: 'Al', x: 3, an: 'Cl', q: -1, nc: 1, name: 'AlCl3' }, { id: 'NaCl', cat: 'Na', x: 1, an: 'Cl', q: -1, nc: 1, name: 'NaCl' }, { id: 'HCl', cat: 'H', x: 1, an: 'Cl', q: -1, nc: 1, name: 'HCl', acid: true },
    { id: 'H2SO4', cat: 'H', x: 1, an: 'SO4', q: -2, poly: true, nc: 2, name: 'H2SO4', acid: true }, { id: 'H2O', cat: 'H', x: 1, an: 'OH', q: -1, poly: true, nc: 1, name: 'H2O', water: true }
  ];
  const sBy = (id) => SOLNS.find((s) => s.id === id);
  const metalCharge = (s) => METALS.find((m) => m[0] === s)[2];
  const saltFormula = (cat, x, an, q, poly) => { const g = gcd(x, -q), nc = -q / g, na = x / g; return cat + (nc > 1 ? nc : '') + (na > 1 ? (poly ? '(' + an + ')' + na : an + na) : an); };
  /* balanced single-replacement equation: metal M + solution -> new salt + displaced metal (or H2) */
  function replacementEq(M, s) {
    const m = metalCharge(M), x = s.x;
    for (let e = 1; e <= 60; e++) {
      if (e % m || e % x) continue;
      const a = e / m, d = e / x; if (d % s.nc) continue; const b = d / s.nc;
      const newSaltN = saltFormula(M, m, s.an, s.q, s.poly); const mc = -s.q / gcd(m, -s.q); const cc = a / mc; if (cc % 1) continue;
      let dispensed = s.cat === 'H' ? d / 2 : d; if (dispensed % 1) continue;
      const co = (n) => (n === 1 ? '' : n + ' ');
      const react = s.acid ? (s.id === 'HCl' ? 'HCl' : 'H2SO4') : s.id;
      const dispFormula = s.cat === 'H' ? 'H2(g)' : s.cat + '(s)';
      return co(a) + M + '(s) + ' + co(b) + react + '(aq) → ' + co(cc) + newSaltN + '(aq) + ' + co(dispensed) + dispFormula;
    }
    return null;
  }
  function activityResult(M, s) {
    const mi = actIdx(M);
    if (s.water) {
      if (WATER_METALS.includes(M)) { const m = metalCharge(M); const eq = m === 1 ? '2 ' + M + '(s) + 2 H2O(l) → 2 ' + M + 'OH(aq) + H2(g)' : M + '(s) + 2 H2O(l) → ' + M + '(OH)2 + H2(g)'; return { rx: true, html: '<b>Reaction.</b> ' + M + ' is one of the six metals (Li, K, Ba, Sr, Ca, Na) that react with <b>cold water</b>, giving the metal hydroxide and hydrogen gas.<br>' + fm(eq) }; }
      if (['Mg', 'Al', 'Zn', 'Fe', 'Mn', 'Cr'].includes(M)) return { rx: false, html: '<b>No reaction</b> with liquid water at room temperature. ' + M + ' is active enough to react with hot <b>steam</b> or with acids, but not with liquid water.' };
      if (M === 'H') return { rx: false, html: 'Hydrogen is only the reference point on the series.' };
      return { rx: false, html: '<b>No reaction.</b> ' + M + ' does not react with water, steam or ordinary acids.' };
    }
    if (M === 'H') return { rx: false, html: 'Hydrogen is only the reference point; pick a metal.' };
    const si = actIdx(s.cat);
    if (s.cat === M) return { rx: false, html: '<b>No reaction.</b> Same metal on both sides: nothing to replace.' };
    if (mi < si) {
      const eq = replacementEq(M, s);
      const why = s.acid ? M + ' is above hydrogen, so it can replace H<sup>+</sup> from the acid and release H<sub>2</sub> gas.' : M + ' is above ' + s.cat + ' in the series, so ' + M + ' atoms give up electrons more easily and replace ' + s.cat + '<sup>' + (s.x > 1 ? s.x : '') + '+</sup> in the solution.';
      return { rx: true, html: '<b>Reaction occurs.</b> ' + why + (eq ? '<br>' + fm(eq) : '') + (WATER_METALS.includes(M) && !s.acid ? '<br><small>Note: a metal this active would attack the water itself first; on the exam, follow the series.</small>' : '') };
    }
    const why = s.acid ? M + ' is below hydrogen, so it cannot replace H<sup>+</sup>: no gas bubbles form.' : M + ' is below ' + s.cat + ' in the series, so ' + M + ' is less active and cannot replace ' + s.cat + '<sup>' + (s.x > 1 ? s.x : '') + '+</sup>.';
    return { rx: false, html: '<b>No reaction.</b> ' + why };
  }
  function buildActWidget(root) {
    let M = 'Zn', S = 'CuSO4';
    const out = h('div', { class: 'verdict' }), pic = h('div', { class: 'dg' });
    const draw = () => { const r = activityResult(M, sBy(S)); out.className = 'verdict ' + (r.rx ? 'yes' : 'no'); out.innerHTML = '<div class="big">' + fm(M + ' + ' + S) + ': ' + (r.rx ? 'reaction' : 'no reaction') + '</div><div>' + r.html + '</div>'; };
    root.appendChild(ctl.row(ctl.select('Metal', ACT.filter((s) => s !== 'H').map((s) => ({ v: s, t: s + ' (' + METALS[actIdx(s)][1] + ')' })), M, (v) => { M = v; draw(); }),
      ctl.select('Aqueous solution (or water)', SOLNS.map((s) => ({ v: s.id, t: s.id === 'H2O' ? 'H2O (water)' : s.id + (s.acid ? ' (acid)' : '') })), S, (v) => { S = v; draw(); })));
    root.appendChild(out); draw();
  }
  function actDiagram() {
    const RH = 25, TOP = 56, W = 700, H = TOP + 21 * RH + 36;
    const b = SV.make(W, H, { title: 'Activity series of metals', desc: 'Metals ordered from most active at the top to least active at the bottom, with hydrogen as a reference' });
    const bx = 100, bw = 64;
    b.line(44, TOP - 4, 44, H - 30, { arrow: 'end', stroke: C.ink, sw: 2.5 });
    b.text(44, TOP - 16, 'Most active', { size: 13, weight: 700, anchor: 'start' });
    b.text(44, H - 12, 'Least active', { size: 13, weight: 700, anchor: 'start' });
    METALS.forEach((m, i) => {
      const y = TOP + i * RH, hyd = m[0] === 'H', fill = hyd ? 'rgba(194,37,92,.22)' : i < 6 ? 'rgba(10,154,138,.22)' : i < 16 ? 'rgba(9,105,201,.18)' : 'rgba(184,116,0,.2)';
      b.box(bx, y + 2, bw, RH - 5, hyd ? '[H]' : m[0], { size: 14, fill, weight: 700 });
      b.text(bx + bw + 12, y + RH / 2 + 4, m[1], { size: 13, anchor: 'start', fill: hyd ? C.n : C.ink, weight: hyd ? 700 : 400 });
    });
    const brk = (r0, r1, x, txt) => {
      const y0 = TOP + r0 * RH + 3, y1 = TOP + (r1 + 1) * RH - 3;
      b.poly([[x - 8, y0], [x, y0], [x, y1], [x - 8, y1]], { stroke: C.muted, sw: 1.5 });
      txt.forEach((t, k) => b.text(x + 12, (y0 + y1) / 2 - (txt.length - 1) * 9 + k * 18 + 4, t, { size: 13, anchor: 'start', weight: k === 0 ? 700 : 400 }));
    };
    brk(0, 5, 330, ['React with cold water', 'giving M(OH) + H₂ gas', '(and with acids)']);
    brk(6, 15, 330, ['Do not react with cold water;', 'react with acids to make H₂', '(Mg, Al, Zn, Fe also with steam)']);
    brk(17, 20, 330, ['No reaction with water,', 'steam or non-oxidizing', 'acids (HCl, H₂SO₄)']);
    return b.html();
  }
  function halogenDiagram() {
    const b = SV.make(640, 150, { title: 'Halogen activity', desc: 'Fluorine most active, then chlorine, bromine, iodine' });
    const L = ['F₂', 'Cl₂', 'Br₂', 'I₂'];
    L.forEach((t, i) => b.box(40 + i * 150, 50, 90, 44, t, { size: 18, fill: 'rgba(243,234,143,.6)', weight: 800 }));
    for (let i = 0; i < 3; i++) b.line(134 + i * 150, 72, 186 + i * 150, 72, { arrow: 'end', stroke: C.muted, sw: 2 });
    b.text(85, 38, 'most active', { size: 13, weight: 700 });
    b.text(535, 38, 'least active', { size: 13, weight: 700 });
    b.text(320, 128, 'A halogen replaces any halide ion BELOW it: Cl₂ + 2 Br⁻ → 2 Cl⁻ + Br₂', { size: 13, fill: C.ink });
    return b.html();
  }
  function buildHalogen(root) {
    const HAL = ['F', 'Cl', 'Br', 'I']; let X = 'Cl', Y = 'Br';
    const out = h('div', { class: 'verdict' });
    const draw = () => {
      const xi = HAL.indexOf(X), yi = HAL.indexOf(Y), ok = xi < yi;
      out.className = 'verdict ' + (ok ? 'yes' : 'no');
      out.innerHTML = X === Y ? '<div class="big">Same halogen: no reaction</div>' : ok ? '<div class="big">Reaction occurs</div><div>' + X + '<sub>2</sub> is above ' + Y + '<sub>2</sub> (more active), so it takes electrons from ' + Y + '<sup>−</sup>.<br>' + fm(X + '2(g or aq) + 2 Na' + Y + '(aq) → 2 Na' + X + '(aq) + ' + Y + '2') + '</div>'
        : '<div class="big">No reaction</div><div>' + X + '<sub>2</sub> is below ' + Y + '<sub>2</sub> (less active), so it cannot oxidize ' + Y + '<sup>−</sup>.</div>';
    };
    root.appendChild(ctl.row(ctl.select('Halogen added', HAL.map((x) => ({ v: x, t: x + '2' })), X, (v) => { X = v; draw(); }), ctl.select('Halide salt in solution (sodium ...)', HAL.map((x) => ({ v: x, t: 'Na' + x })), Y, (v) => { Y = v; draw(); })));
    root.appendChild(out); draw();
  }
  const topic3 = {
    id: 'ref-activity', title: 'Activity series', summary: 'Which metal (or halogen) replaces which: the single-replacement rule.',
    sections: [
      { title: 'The series', blocks: [
        { t: 'diagram', id: 'ref-activity-metals', caption: 'The activity series of metals. Hydrogen [H] is included as a marker: metals above it react with acids.', svg: actDiagram },
        { t: 'rule', title: 'The one rule', html: 'A free element replaces another element <b>below it</b> in the series. Never the other way.' },
        { t: 'key', items: ['<b>Single replacement:</b> A + BC → AC + B. For metals A must be higher in the activity series than B.',
          'Metals above [H] react with <b>acids</b> (HCl, H<sub>2</sub>SO<sub>4</sub>) to give a salt and <b>H<sub>2</sub> gas</b>. Metals below H (Cu, Ag, Hg, Au) do not.',
          'Only the six most active metals (Li, K, Ba, Sr, Ca, Na) react with <b>cold liquid water</b>: 2 Na + 2 H<sub>2</sub>O → 2 NaOH + H<sub>2</sub>.',
          'A more active metal gives up electrons more easily: it is easier to oxidize. The ion of a very active metal (Na<sup>+</sup>, Ca<sup>2+</sup>) is hard to reduce.'] }
      ] },
      { title: 'Halogens', blocks: [
        { t: 'diagram', id: 'ref-activity-halogens', caption: 'Halogens: F is the strongest oxidizer and I is the weakest, so activity decreases down group 17.', svg: halogenDiagram },
        { t: 'widget', title: 'Halogen replacement', desc: 'Add a halogen to a sodium halide solution.', build: buildHalogen,
          states: [{ name: 'Cl2 + NaI', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Cl'; s[0].dispatchEvent(new Event('change')); s[1].value = 'I'; s[1].dispatchEvent(new Event('change')); } }, { name: 'I2 + NaF', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'I'; s[0].dispatchEvent(new Event('change')); s[1].value = 'F'; s[1].dispatchEvent(new Event('change')); } }] }
      ] },
      { title: 'Predict a reaction', blocks: [
        { t: 'widget', title: 'Will it react?', desc: 'Choose a metal and a solution. You get the verdict, the reason and a balanced equation.', build: buildActWidget,
          states: [{ name: 'Al + AgNO3', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Al'; s[0].dispatchEvent(new Event('change')); s[1].value = 'AgNO3'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'Cu + HCl', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Cu'; s[0].dispatchEvent(new Event('change')); s[1].value = 'HCl'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'Ca + water', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Ca'; s[0].dispatchEvent(new Event('change')); s[1].value = 'H2O'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'Mg + AlCl3', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Mg'; s[0].dispatchEvent(new Event('change')); s[1].value = 'AlCl3'; s[1].dispatchEvent(new Event('change')); } },
            { name: 'Fe + H2SO4', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'Fe'; s[0].dispatchEvent(new Event('change')); s[1].value = 'H2SO4'; s[1].dispatchEvent(new Event('change')); } }] },
        { t: 'example', title: 'Aluminum in silver nitrate', problem: 'Will Al react with aqueous AgNO<sub>3</sub>? If so, write the balanced equation.',
          steps: [{ h: 'Compare positions', html: 'Al is near the top of the series; Ag is near the bottom. Al is above Ag, so Al can replace Ag<sup>+</sup>.' },
            { h: 'Write the products', html: 'Al becomes Al<sup>3+</sup>, so the new salt is Al(NO<sub>3</sub>)<sub>3</sub>; Ag<sup>+</sup> becomes solid Ag.' },
            { h: 'Balance the charge swap', html: 'Each Al gives 3 electrons, each Ag<sup>+</sup> takes 1, so 1 Al replaces 3 Ag.' }],
          answer: MG.f(fm('Al(s) + 3 AgNO3(aq) → Al(NO3)3(aq) + 3 Ag(s)')) },
        { t: 'example', title: 'Copper in acid', problem: 'A student drops a copper strip into 1 M HCl. What is observed?',
          steps: [{ h: 'Compare with hydrogen', html: 'Cu is <b>below</b> [H] in the series.' }, { h: 'Decide', html: 'Only metals above H can replace H<sup>+</sup>. So no H<sub>2</sub> gas forms.' }],
          answer: MG.f('No reaction') + ': no bubbles; the copper strip is unchanged.' },
        { t: 'check', q: 'Which of these will <b>not</b> react?', choices: ['Zn + CuSO<sub>4</sub>', 'Mg + HCl', 'Ag + Zn(NO<sub>3</sub>)<sub>2</sub>', 'Na + H<sub>2</sub>O'], answer: 2, why: 'Ag is below Zn, so Ag cannot replace Zn<sup>2+</sup>.',
          explain: ['Zn is above Cu: reaction.', 'Mg is above H: reaction.', '', 'Na is a cold-water metal: reaction.'] },
        { t: 'check', q: 'Pieces of Fe, Mg, Cu and Au are each placed in dilute HCl. How many produce bubbles of H<sub>2</sub>?', choices: ['1', '2', '3', '4'], answer: 1, why: 'Only the metals above hydrogen react: Mg and Fe. Cu and Au are below H.',
          explain: ['Both Fe and Mg are above H.', '', 'Cu and Au are below H.', 'Cu and Au are below H.'] },
        { t: 'drill', title: 'Reaction or no reaction?', make: (R) => {
          const M = R.pick(ACT.filter((s) => s !== 'H')), s = R.pick(SOLNS.filter((x) => x.cat !== M && !x.water));
          const r = activityResult(M, s); return { q: 'Will <b>' + M + '</b> react with aqueous <b>' + fm(s.id) + '</b>? (Use the activity series.)', choices: ['Reaction', 'No reaction'], ans: r.rx ? 0 : 1, show: r.html }; } }
      ] }
    ]
  };

  /* ================= TOPIC 4: polyatomic ions and charges ================= */
  const POLY = [
    // [name, formula (fm text), charge]
    ['hydroxide', 'OH^-', -1], ['nitrate', 'NO3^-', -1], ['nitrite', 'NO2^-', -1], ['acetate', 'CH3COO^-', -1], ['cyanide', 'CN^-', -1], ['permanganate', 'MnO4^-', -1],
    ['hydrogen carbonate (bicarbonate)', 'HCO3^-', -1], ['hydrogen sulfate (bisulfate)', 'HSO4^-', -1], ['chlorate', 'ClO3^-', -1], ['perchlorate', 'ClO4^-', -1], ['chlorite', 'ClO2^-', -1], ['hypochlorite', 'ClO^-', -1],
    ['sulfate', 'SO4^2-', -2], ['sulfite', 'SO3^2-', -2], ['carbonate', 'CO3^2-', -2], ['chromate', 'CrO4^2-', -2], ['dichromate', 'Cr2O7^2-', -2], ['oxalate', 'C2O4^2-', -2], ['peroxide', 'O2^2-', -2], ['hydrogen phosphate', 'HPO4^2-', -2],
    ['phosphate', 'PO4^3-', -3], ['phosphite', 'PO3^3-', -3], ['ammonium', 'NH4^+', 1], ['hydronium', 'H3O^+', 1], ['mercury(I)', 'Hg2^2+', 2]
  ];
  const METALION = [['iron(II)', 'Fe^2+', 2], ['iron(III)', 'Fe^3+', 3], ['copper(I)', 'Cu^+', 1], ['copper(II)', 'Cu^2+', 2], ['zinc', 'Zn^2+', 2], ['silver', 'Ag^+', 1], ['lead(II)', 'Pb^2+', 2], ['lead(IV)', 'Pb^4+', 4],
    ['tin(II)', 'Sn^2+', 2], ['tin(IV)', 'Sn^4+', 4], ['mercury(I)', 'Hg2^2+', 2], ['mercury(II)', 'Hg^2+', 2], ['chromium(III)', 'Cr^3+', 3], ['manganese(II)', 'Mn^2+', 2], ['nickel(II)', 'Ni^2+', 2], ['cobalt(II)', 'Co^2+', 2], ['aluminum', 'Al^3+', 3], ['cadmium', 'Cd^2+', 2]];
  const MAINION = [['lithium', 'Li^+', 1], ['sodium', 'Na^+', 1], ['potassium', 'K^+', 1], ['magnesium', 'Mg^2+', 2], ['calcium', 'Ca^2+', 2], ['barium', 'Ba^2+', 2], ['aluminum', 'Al^3+', 3],
    ['nitride', 'N^3-', -3], ['phosphide', 'P^3-', -3], ['oxide', 'O^2-', -2], ['sulfide', 'S^2-', -2], ['fluoride', 'F^-', -1], ['chloride', 'Cl^-', -1], ['bromide', 'Br^-', -1], ['iodide', 'I^-', -1], ['hydride', 'H^-', -1]];
  const DECKS = { poly: ['Polyatomic ions', POLY], metal: ['Metal ions with more than one charge', METALION], main: ['Main-group ions', MAINION] };
  function buildFlash(root) {
    let deck = 'poly', dir = 'nf', cur = null, score = 0, tries = 0, streak = 0, done = false;
    const stat = h('div', { class: 'scorebar' }), card = h('div', { class: 'card3' }), opts = h('div', { class: 'choices' }), fb = h('div', { class: 'fb', 'aria-live': 'polite' });
    const upd = () => { stat.textContent = 'Score: ' + score + ' / ' + tries + '   Streak: ' + streak; };
    const next = () => {
      const cards = DECKS[deck][1]; cur = MG.rand.pick(cards); done = false; fb.className = 'fb'; fb.innerHTML = '';
      const others = MG.rand.shuffle(cards.filter((c) => c !== cur && c[1] !== cur[1] && (dir === 'nf' ? true : c[0] !== cur[0]))).slice(0, 3);
      const choices = MG.rand.shuffle([cur].concat(others));
      card.innerHTML = dir === 'nf' ? '<span class="sm">Give the formula and charge of the</span><span class="term">' + cur[0] + ' ion</span>' : '<span class="sm">Give the name of</span><span class="term">' + fm(cur[1]) + '</span>';
      opts.innerHTML = '';
      choices.forEach((c, i) => opts.appendChild(h('button', { class: 'choice', onclick: () => pick(c, i) }, h('span', { class: 'letter', text: 'ABCD'[i] }), h('span', { html: dir === 'nf' ? fm(c[1]) : c[0] }))));
    };
    const pick = (c, i) => {
      if (done) return; done = true; tries++;
      const ok = c === cur; if (ok) { score++; streak++; } else streak = 0;
      Array.from(opts.children).forEach((b, j) => { b.disabled = true; if (j === i) b.classList.add(ok ? 'right' : 'wrong'); });
      Array.from(opts.children).forEach((b) => { if (b.textContent.slice(1) === (dir === 'nf' ? fm(cur[1]).replace(/<[^>]*>/g, '') : cur[0])) b.classList.add('right'); });
      fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.innerHTML = '<b>' + (ok ? 'Correct.' : 'Not quite.') + '</b> ' + cur[0] + ' = ' + fm(cur[1]) + '.';
      upd();
    };
    root.appendChild(ctl.row(ctl.select('Deck', Object.keys(DECKS).map((k) => ({ v: k, t: DECKS[k][0] })), deck, (v) => { deck = v; score = 0; tries = 0; streak = 0; upd(); next(); }),
      ctl.select('Direction', [{ v: 'nf', t: 'Name → formula' }, { v: 'fn', t: 'Formula → name' }], dir, (v) => { dir = v; next(); })));
    root.appendChild(stat); root.appendChild(card); root.appendChild(opts); root.appendChild(fb);
    root.appendChild(h('div', { class: 'btns' }, ctl.button('Next card', next, 'primary'), ctl.button('Reset score', () => { score = 0; tries = 0; streak = 0; upd(); next(); }, 'ghost')));
    next(); upd();
  }
  function chargeDiagram() {
    const b = SV.make(680, 230, { title: 'Main-group ion charges by group', desc: 'Groups 1, 2, 13 to 18 and the charge their atoms usually form' });
    const G = [['1', '+1', 'Na', 'Na⁺'], ['2', '+2', 'Mg', 'Mg²⁺'], ['13', '+3', 'Al', 'Al³⁺'], ['14', 'rarely', 'C, Si', 'shares'], ['15', '−3', 'N, P', 'N³⁻'], ['16', '−2', 'O, S', 'O²⁻'], ['17', '−1', 'F, Cl', 'Cl⁻'], ['18', '0', 'Ne, Ar', 'none']];
    const fills = ['rgba(194,37,92,.18)', 'rgba(194,37,92,.18)', 'rgba(194,37,92,.12)', 'rgba(140,150,170,.2)', 'rgba(9,105,201,.14)', 'rgba(9,105,201,.14)', 'rgba(9,105,201,.14)', 'rgba(140,150,170,.2)'];
    G.forEach((g, i) => {
      const x = 12 + i * 83;
      b.text(x + 38, 24, 'Group ' + g[0], { size: 13, weight: 700 });
      b.box(x, 36, 76, 54, g[1], { size: 22, fill: fills[i], weight: 800 });
      b.text(x + 38, 114, g[2], { size: 14, fill: C.muted });
      b.text(x + 38, 138, g[3], { size: 15, weight: 600 });
    });
    b.line(12, 160, 12 + 3 * 83 - 7, 160, { stroke: C.n, sw: 2.5 });
    b.text(12 + 1.5 * 83 - 3, 180, 'Metals lose electrons: positive', { size: 13, fill: C.n, weight: 700 });
    b.line(12 + 4 * 83, 160, 12 + 7 * 83 - 7, 160, { stroke: C.g, sw: 2.5 });
    b.text(12 + 5.5 * 83 - 3, 180, 'Nonmetals gain electrons: negative', { size: 13, fill: C.g, weight: 700 });
    b.text(340, 214, 'Rule: groups 1, 2, 13 charge = group number (13 → +3). Groups 15, 16, 17 charge = group number − 18.', { size: 12, fill: C.muted });
    return b.html();
  }
  const polyTable = (ch) => POLY.filter((p) => p[2] === ch);
  const polyRows = (list) => list.map((p) => [p[0], fm(p[1])]);
  const topic4 = {
    id: 'ref-ions', title: 'Ions and charges', summary: 'Polyatomic ions, main-group and transition-metal charges, with flash cards.',
    sections: [
      { title: 'Polyatomic ions', blocks: [
        { t: 'cols', cols: [
          [{ t: 'table', caption: '1− ions', head: ['Name', 'Ion'], rows: polyRows(polyTable(-1)) }],
          [{ t: 'table', caption: '2− ions', head: ['Name', 'Ion'], rows: polyRows(polyTable(-2)) }, { t: 'table', caption: '3− ions', head: ['Name', 'Ion'], rows: polyRows(polyTable(-3)) }, { t: 'table', caption: 'Positive ions', head: ['Name', 'Ion'], rows: polyRows(POLY.filter((p) => p[2] > 0)) }]
        ] },
        { t: 'key', items: ['<b>The -ate ion is the reference.</b> Chlorate is ClO<sub>3</sub><sup>−</sup>; one more O is <b>per</b>chlorate (ClO<sub>4</sub><sup>−</sup>), one less O is chlor<b>ite</b> (ClO<sub>2</sub><sup>−</sup>), two less is <b>hypo</b>chlorite (ClO<sup>−</sup>). The charge never changes.',
          'Sulfate SO<sub>4</sub><sup>2−</sup> and sulfite SO<sub>3</sub><sup>2−</sup>; nitrate NO<sub>3</sub><sup>−</sup> and nitrite NO<sub>2</sub><sup>−</sup>; phosphate PO<sub>4</sub><sup>3−</sup>; carbonate CO<sub>3</sub><sup>2−</sup>.',
          'Adding H<sup>+</sup> reduces the charge by one: CO<sub>3</sub><sup>2−</sup> → HCO<sub>3</sub><sup>−</sup>; PO<sub>4</sub><sup>3−</sup> → HPO<sub>4</sub><sup>2−</sup> → H<sub>2</sub>PO<sub>4</sub><sup>−</sup>.',
          'A polyatomic ion stays together as a unit. Use <b>parentheses</b> when you need more than one: Ca(NO<sub>3</sub>)<sub>2</sub>, (NH<sub>4</sub>)<sub>2</sub>SO<sub>4</sub>.'] },
        { t: 'warn', items: ['Ammonium NH<sub>4</sub><sup>+</sup> and hydronium H<sub>3</sub>O<sup>+</sup> are the common <b>positive</b> polyatomic ions; nearly all others are negative.', 'Never change a subscript inside a polyatomic ion to balance charge: change how many ions you use.'] }
      ] },
      { title: 'Charges by position', blocks: [
        { t: 'diagram', id: 'ref-charges', caption: 'Main-group atoms form the ion with a noble-gas electron count (the octet).', svg: chargeDiagram },
        { t: 'table', caption: 'Transition and other metals with more than one common charge', head: ['Ion', 'Name', 'Ion', 'Name'], rows: [
          [fm('Fe^2+'), 'iron(II)', fm('Fe^3+'), 'iron(III)'], [fm('Cu^+'), 'copper(I)', fm('Cu^2+'), 'copper(II)'], [fm('Sn^2+'), 'tin(II)', fm('Sn^4+'), 'tin(IV)'], [fm('Pb^2+'), 'lead(II)', fm('Pb^4+'), 'lead(IV)'],
          [fm('Hg2^2+'), 'mercury(I) (two Hg joined)', fm('Hg^2+'), 'mercury(II)'], [fm('Cr^3+'), 'chromium(III)', fm('Mn^2+'), 'manganese(II)'], [fm('Ni^2+'), 'nickel(II)', fm('Co^2+'), 'cobalt(II)'], [fm('Zn^2+'), 'zinc (only 2+)', fm('Ag^+'), 'silver (only 1+)']
        ], note: 'Zn<sup>2+</sup> and Ag<sup>+</sup> have only one charge, so no Roman numeral is used: zinc chloride, silver nitrate. Roman numeral = the charge of the metal.' },
        { t: 'key', items: ['Group 1 → +1; group 2 → +2; Al (group 13) → +3. Group 15 → −3; group 16 → −2; group 17 → −1; group 18 → no ion.', 'Transition metals lose their outer s electrons first, so many can have several charges. The Roman numeral names the charge: Fe<sup>3+</sup> is iron(III).', 'Nonmetal ions get the ending <b>-ide</b>: chloride, oxide, sulfide, nitride.'] },
        { t: 'tip', html: 'Work backward from the formula: in Fe<sub>2</sub>O<sub>3</sub>, 3 O<sup>2−</sup> = 6−, so the 2 Fe must total 6+, which is 3+ each: iron(III) oxide.' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Write the formula (crisscross)', problem: 'Write the formula for aluminum sulfate.',
          steps: [{ h: 'Write the ions with charges', html: 'Aluminum: ' + MG.g(fm('Al^3+')) + '. Sulfate: ' + MG.g(fm('SO4^2-')) + '.' },
            { h: 'Find the lowest ratio that gives zero total charge', html: '2 × (3+) = 6+ and 3 × (2−) = 6−. So 2 Al and 3 SO<sub>4</sub>.', why: 'The criss-cross shortcut moves each charge number to the other ion as a subscript, then you reduce.' },
            { h: 'Parentheses around the polyatomic ion', html: 'Write 3 sulfates as ' + MG.n('(SO4)3') + '.' }],
          answer: MG.f(fm('Al2(SO4)3')) },
        { t: 'example', title: 'Name from the formula (find the metal charge)', problem: 'Name Fe<sub>2</sub>(SO<sub>4</sub>)<sub>3</sub> and CuNO<sub>3</sub>.',
          steps: [{ h: 'Fe₂(SO₄)₃', html: '3 sulfate ions = 3 × (2−) = ' + MG.g('6−') + '. Two Fe must balance it: 6+ ÷ 2 = ' + MG.f('3+') + ' each.' },
            { h: 'CuNO₃', html: 'One nitrate is 1−, so the single Cu is ' + MG.f('1+') + '.' },
            { h: 'Name with Roman numerals', html: 'The Roman numeral is the metal’s charge, not the subscript.' }],
          answer: MG.f('iron(III) sulfate') + ' and ' + MG.f('copper(I) nitrate') + '.' },
        { t: 'check', q: 'What is the formula for ammonium phosphate?', choices: ['NH<sub>4</sub>PO<sub>4</sub>', '(NH<sub>4</sub>)<sub>3</sub>PO<sub>4</sub>', 'NH<sub>3</sub>(PO<sub>4</sub>)<sub>4</sub>', '(NH<sub>4</sub>)<sub>2</sub>(PO<sub>4</sub>)<sub>3</sub>'], answer: 1, why: 'Ammonium is 1+ and phosphate is 3−, so you need three ammoniums: (NH<sub>4</sub>)<sub>3</sub>PO<sub>4</sub>.',
          explain: ['This totals 2−, not zero.', '', 'The ammonium ion is NH<sub>4</sub><sup>+</sup>, and the subscripts are swapped.', 'Charges would be 2+ and 9−.'] },
        { t: 'check', q: 'In iron(II) chloride, what is the formula?', choices: ['FeCl', 'FeCl<sub>2</sub>', 'Fe<sub>2</sub>Cl', 'FeCl<sub>3</sub>'], answer: 1, why: 'Iron(II) is Fe<sup>2+</sup>, so it needs 2 Cl<sup>−</sup>.',
          explain: ['That is Fe⁺.', '', 'Subscripts reversed.', 'That is iron(III) chloride.'] }
      ] },
      { title: 'Flash cards', blocks: [
        { t: 'widget', title: 'Ion flash cards', desc: 'Choose a deck and a direction. Each card has four choices and your score is kept.', build: buildFlash,
          states: [{ name: 'pick answer', set(root) { root.querySelector('.choice').click(); } }, { name: 'metal deck', set(root) { const s = root.querySelectorAll('select'); s[0].value = 'metal'; s[0].dispatchEvent(new Event('change')); s[1].value = 'fn'; s[1].dispatchEvent(new Event('change')); root.querySelector('.choice').click(); } }] },
        { t: 'drill', title: 'Charge of the ion', make: (R) => { const p = R.pick(POLY.concat(MAINION.map((m) => m))); return { q: 'What is the charge on the <b>' + p[0] + '</b> ion? (Type a number such as −2 or 1.)', ans: p[2], tol: 0.001, show: p[0] + ' = ' + fm(p[1]) + ', charge ' + (p[2] > 0 ? '+' : MINUS) + Math.abs(p[2]) + '.' }; } },
        { t: 'drill', title: 'Write the formula', make: (R) => {
          const c = R.pick(CATS), a = R.pick(ANS), g = gcd(c.ch, -a.ch), nc = -a.ch / g, na = c.ch / g, part = (x, n) => (n > 1 ? (x.poly ? '(' + x.sym + ')' + n : x.sym + n) : x.sym);
          const right = part(c, nc) + part(a, na), set = new Set([right]); [part(c, na) + part(a, nc), c.sym + a.sym, part(c, nc) + (a.poly ? a.sym + na : a.sym + na)].forEach((x) => set.add(x));
          let k = 0; while (set.size < 4 && k < 30) { set.add(part(c, R.int(1, 3)) + part(a, R.int(1, 3))); k++; }
          const ch = R.shuffle(Array.from(set)).slice(0, 4); if (!ch.includes(right)) ch[0] = right;
          return { q: 'Which is the correct formula for <b>' + nameOf(c, a) + '</b>?', choices: ch.map(fm), ans: ch.indexOf(right), show: catHtml(c) + ' and ' + anHtml(a) + ' combine in a ' + nc + ':' + na + ' ratio: ' + fm(right) + '.' }; } }
      ] }
    ]
  };

  /* ================= TOPIC 5: acids, prefixes, naming ================= */
  const ACIDS = [
    // anion name, anion formula (fm), charge, acid formula, acid name, strong?
    ['chloride', 'Cl', -1, 'HCl', 'hydrochloric acid', true], ['bromide', 'Br', -1, 'HBr', 'hydrobromic acid', true], ['iodide', 'I', -1, 'HI', 'hydroiodic acid', true], ['fluoride', 'F', -1, 'HF', 'hydrofluoric acid', false],
    ['sulfide', 'S', -2, 'H2S', 'hydrosulfuric acid', false], ['cyanide', 'CN', -1, 'HCN', 'hydrocyanic acid', false],
    ['nitrate', 'NO3', -1, 'HNO3', 'nitric acid', true], ['nitrite', 'NO2', -1, 'HNO2', 'nitrous acid', false], ['sulfate', 'SO4', -2, 'H2SO4', 'sulfuric acid', true], ['sulfite', 'SO3', -2, 'H2SO3', 'sulfurous acid', false],
    ['perchlorate', 'ClO4', -1, 'HClO4', 'perchloric acid', true], ['chlorate', 'ClO3', -1, 'HClO3', 'chloric acid', false], ['chlorite', 'ClO2', -1, 'HClO2', 'chlorous acid', false], ['hypochlorite', 'ClO', -1, 'HClO', 'hypochlorous acid', false],
    ['phosphate', 'PO4', -3, 'H3PO4', 'phosphoric acid', false], ['carbonate', 'CO3', -2, 'H2CO3', 'carbonic acid', false], ['acetate', 'CH3COO', -1, 'CH3COOH', 'acetic acid', false]
  ];
  function buildAcidNamer(root) {
    let i = 0; const out = h('div', { class: 'verdict' });
    const draw = () => {
      const a = ACIDS[i], end = a[0].slice(-3), stem = a[0];
      const rule = end === 'ide' ? 'Anion ends in <b>-ide</b> → acid is <b>hydro-</b> ... <b>-ic acid</b>.' : end === 'ate' ? 'Anion ends in <b>-ate</b> → acid ends in <b>-ic acid</b> (no hydro-).' : 'Anion ends in <b>-ite</b> → acid ends in <b>-ous acid</b> (no hydro-).';
      out.className = 'verdict ' + (a[5] ? 'yes' : '');
      out.innerHTML = '<div class="big">' + fm(a[3]) + ' = ' + a[4] + '</div><div>From the ion ' + stem + ' (' + fm(a[1] + '^' + (a[2] === -1 ? '' : Math.abs(a[2])) + '-') + '): add ' + Math.abs(a[2]) + ' H<sup>+</sup>.</div><div>' + rule + '</div><div><b>' + (a[5] ? 'Strong acid: memorize it.' : 'Weak acid (partly ionized).') + '</b></div>';
    };
    root.appendChild(ctl.row(ctl.select('Start from the anion', ACIDS.map((a, k) => ({ v: k, t: a[0] + ' (' + a[1] + ')' })), 0, (v) => { i = +v; draw(); }))); root.appendChild(out); draw();
  }
  const PREFIX = [['mono', 1], ['di', 2], ['tri', 3], ['tetra', 4], ['penta', 5], ['hexa', 6], ['hepta', 7], ['octa', 8], ['nona', 9], ['deca', 10]];
  const topic5 = {
    id: 'ref-naming', title: 'Acids and naming', summary: 'Strong acids and bases, Greek prefixes, acid-name patterns, common names.',
    sections: [
      { title: 'Strong vs weak', blocks: [
        { t: 'cols', cols: [
          [{ t: 'key', title: 'Strong acids (memorize all six)', items: ['HCl hydrochloric', 'HBr hydrobromic', 'HI hydroiodic', 'HNO<sub>3</sub> nitric', 'H<sub>2</sub>SO<sub>4</sub> sulfuric', 'HClO<sub>4</sub> perchloric'] }],
          [{ t: 'key', title: 'Strong bases', items: ['Group 1 hydroxides: LiOH, NaOH, KOH, RbOH, CsOH', 'Ba(OH)<sub>2</sub> (also Sr(OH)<sub>2</sub>, and Ca(OH)<sub>2</sub> to a smaller extent)', 'Weak base: NH<sub>3</sub> (ammonia)'] }]
        ] },
        { t: 'table', caption: 'Common weak acids', head: ['Formula', 'Name', 'Note'], rows: [['HF', 'hydrofluoric acid', 'a weak acid, even though HCl, HBr, HI are strong'], ['CH<sub>3</sub>COOH', 'acetic acid', 'vinegar; also written HC<sub>2</sub>H<sub>3</sub>O<sub>2</sub>'], ['H<sub>2</sub>CO<sub>3</sub>', 'carbonic acid', 'soda water; CO<sub>2</sub> in H<sub>2</sub>O'], ['H<sub>3</sub>PO<sub>4</sub>', 'phosphoric acid', 'weak (partly ionized)'], ['HNO<sub>2</sub>, H<sub>2</sub>SO<sub>3</sub>', 'nitrous, sulfurous', 'one fewer O than the strong acids'], ['HCN, H<sub>2</sub>S', 'hydrocyanic, hydrosulfuric', 'weak']], rowHead: true },
        { t: 'key', items: ['<b>Strong</b> acids and bases ionize (or dissociate) almost completely; <b>weak</b> ones only slightly. Strength is not concentration.', 'Acids give H<sup>+</sup> (H<sub>3</sub>O<sup>+</sup>) in water, bases give OH<sup>−</sup>. Acid + base → salt + water (neutralization).', 'Quick memory: for the oxyacids, strong ones have two or more extra O than H (H<sub>2</sub>SO<sub>4</sub>, HNO<sub>3</sub>, HClO<sub>4</sub>).'] },
        { t: 'check', q: 'Which of these is a <b>strong</b> acid?', choices: ['HF', 'CH<sub>3</sub>COOH', 'H<sub>3</sub>PO<sub>4</sub>', 'HBr'], answer: 3, why: 'HCl, HBr and HI are the strong hydrogen halides; HF is weak.', explain: ['HF is weak.', 'Acetic acid is weak.', 'Phosphoric acid is weak.', ''] },
        { t: 'check', q: 'Which is a strong base?', choices: ['NH<sub>3</sub>', 'Al(OH)<sub>3</sub>', 'KOH', 'Cu(OH)<sub>2</sub>'], answer: 2, why: 'Group 1 hydroxides are strong bases. Al(OH)₃ and Cu(OH)₂ are insoluble, and NH₃ is a weak base.', explain: ['Ammonia is a weak base.', 'Insoluble.', '', 'Insoluble.'] }
      ] },
      { title: 'Prefixes and naming', blocks: [
        { t: 'table', caption: 'Greek prefixes (covalent compounds)', head: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], rows: [PREFIX.map((p) => '<b>' + p[0] + '</b>')], note: 'Mono- is dropped on the first element (CO<sub>2</sub> is carbon dioxide, not monocarbon dioxide). The final “a” or “o” of a prefix is dropped before oxide: mon<b>oxide</b>, pent<b>oxide</b>.' },
        { t: 'key', items: ['<b>Covalent (two nonmetals)</b>: prefix + first element, prefix + second element + <b>-ide</b>. N<sub>2</sub>O<sub>4</sub> = dinitrogen tetroxide; CCl<sub>4</sub> = carbon tetrachloride; P<sub>2</sub>O<sub>5</sub> = diphosphorus pentoxide.',
          '<b>Ionic (metal + nonmetal)</b>: no prefixes. Cation name (with Roman numeral if needed), then anion name: CaCl<sub>2</sub> calcium chloride; FeCl<sub>3</sub> iron(III) chloride.',
          '<b>Acids</b>: binary acid → <b>hydro-</b> root <b>-ic acid</b> (HCl hydrochloric). Oxyacid from an <b>-ate</b> ion → <b>-ic acid</b> (HNO<sub>3</sub> nitric). Oxyacid from an <b>-ite</b> ion → <b>-ous acid</b> (HNO<sub>2</sub> nitrous).',
          'Memory: <b>ate → ic</b> (“I ate something icky”) and <b>ite → ous</b>.'] },
        { t: 'widget', title: 'Acid namer', desc: 'Pick an anion; see the acid, its name, the rule that applies, and whether it is a strong acid.', build: buildAcidNamer,
          states: [{ name: 'chloride', set(root) { root.querySelector('select').value = '0'; root.querySelector('select').dispatchEvent(new Event('change')); } }, { name: 'nitrite', set(root) { root.querySelector('select').value = '7'; root.querySelector('select').dispatchEvent(new Event('change')); } }, { name: 'phosphate', set(root) { root.querySelector('select').value = '14'; root.querySelector('select').dispatchEvent(new Event('change')); } }] },
        { t: 'example', title: 'Name a covalent compound and an acid', problem: 'Name (a) P<sub>2</sub>O<sub>5</sub> and (b) HClO<sub>2</sub>.',
          steps: [{ h: '(a) two nonmetals: use prefixes', html: '2 P = di– (first element: diphosphorus). 5 O = penta–; the “a” drops before oxide: ' + MG.f('pentoxide') + '.', why: 'Penta + oxide → pentoxide.' },
            { h: '(b) starts with H: an acid', html: 'The anion is ClO<sub>2</sub><sup>−</sup>, chlorite (<b>-ite</b>), so the acid ends in <b>-ous</b>.' }],
          answer: '(a) ' + MG.f('diphosphorus pentoxide') + '; (b) ' + MG.f('chlorous acid') + '.' },
        { t: 'example', title: 'Write a formula from the name', problem: 'Write formulas for (a) dinitrogen trioxide and (b) hydrobromic acid.',
          steps: [{ h: '(a) prefixes are the subscripts', html: 'di = 2 N, tri = 3 O: ' + MG.f(fm('N2O3')) + '.' }, { h: '(b) hydro- means a binary acid (no oxygen)', html: 'H<sup>+</sup> with Br<sup>−</sup>: ' + MG.f('HBr') + '.' }],
          answer: MG.f(fm('N2O3')) + ' and ' + MG.f('HBr') + '.' },
        { t: 'drill', title: 'Prefix to number', make: (R) => { const p = R.pick(PREFIX); return { q: 'What number does the prefix <b>' + p[0] + '-</b> mean? (as in the name of a covalent compound)', ans: p[1], tol: 0.001, show: PREFIX.map((x) => x[0] + '-' + x[1]).join(', ') }; } },
        { t: 'drill', title: 'Acid name to formula', make: (R) => { const a = R.pick(ACIDS); const w = R.shuffle(ACIDS.filter((x) => x !== a && x[3] !== a[3])).slice(0, 3); const ch = R.shuffle([a].concat(w)); return { q: 'Which formula is <b>' + a[4] + '</b>?', choices: ch.map((c) => fm(c[3])), ans: ch.indexOf(a), show: a[4] + ' = ' + fm(a[3]) + '.' }; } }
      ] },
      { title: 'Common names', blocks: [
        { t: 'table', caption: 'Common names you should recognize on sight', head: ['Name', 'Formula', 'Notes'], rowHead: true, rows: [
          ['water', fm('H2O'), 'molecular, polar'], ['ammonia', fm('NH3'), 'weak base'], ['hydrogen peroxide', fm('H2O2'), ''], ['ozone', fm('O3'), 'oxygen allotrope'],
          ['methane', fm('CH4'), 'natural gas; 1 carbon'], ['ethane', fm('C2H6'), '2 carbons'], ['propane', fm('C3H8'), '3 carbons'], ['butane', fm('C4H10'), '4 carbons'], ['pentane', fm('C5H12'), '5 carbons'],
          ['ethanol', fm('C2H5OH'), 'alcohol'], ['glucose', fm('C6H12O6'), 'a sugar'], ['sucrose', fm('C12H22O11'), 'table sugar'], ['table salt', 'NaCl', 'sodium chloride'], ['baking soda', fm('NaHCO3'), 'sodium hydrogen carbonate'], ['limestone', fm('CaCO3'), 'calcium carbonate'], ['quicklime', 'CaO', 'calcium oxide']
        ], note: 'Alkane pattern: C<sub>n</sub>H<sub>2n+2</sub> (meth-1, eth-2, prop-3, but-4, pent-5, hex-6). Their names do NOT use mono-/di- prefixes.' },
        { t: 'check', q: 'What is the correct name of CO?', choices: ['carbon oxide', 'carbon monoxide', 'monocarbon monoxide', 'carbonic oxide'], answer: 1, why: 'Mono- is used on the second element (monoxide) but dropped on the first.', explain: ['Missing prefix for oxygen.', '', 'Mono- is not used on the first element.', 'Not a name used in this system.'] },
        { t: 'check', q: 'What is the formula of propane?', choices: ['C<sub>3</sub>H<sub>6</sub>', 'C<sub>3</sub>H<sub>8</sub>', 'C<sub>3</sub>H<sub>10</sub>', 'CH<sub>3</sub>'], answer: 1, why: 'Alkanes are C<sub>n</sub>H<sub>2n+2</sub>: with n = 3, that is C<sub>3</sub>H<sub>8</sub>.', explain: ['That is propene (an alkene).', '', 'Too many hydrogens: 2n+2 = 8.', 'That would be a methyl group.'] }
      ] }
    ]
  };

  /* ================= TOPIC 6: equations, constants, conversions ================= */
  function prefixDiagram() {
    const b = SV.make(700, 150, { title: 'Metric prefixes', desc: 'Tera to pico with their symbols and powers of ten' });
    const P = [['tera', 'T', '10^{12}'], ['giga', 'G', '10^{9}'], ['mega', 'M', '10^{6}'], ['kilo', 'k', '10^{3}'], ['(base)', 'm, g, L', '10^{0}'], ['deci', 'd', '10^{-1}'], ['centi', 'c', '10^{-2}'], ['milli', 'm', '10^{-3}'], ['micro', 'µ', '10^{-6}'], ['nano', 'n', '10^{-9}'], ['pico', 'p', '10^{-12}']];
    P.forEach((p, i) => {
      const x = 12 + i * 62, base = i === 4;
      b.box(x, 34, 58, 62, p[0] + '\n' + p[1] + '\n' + p[2], { size: 12, fill: base ? 'rgba(184,116,0,.22)' : i < 4 ? 'rgba(9,105,201,.14)' : 'rgba(10,154,138,.16)', weight: 600 });
    });
    b.text(12 + 1.5 * 62 + 29, 24, 'bigger than the base unit', { size: 13, fill: C.g, weight: 700 });
    b.text(12 + 7 * 62 + 29, 24, 'smaller than the base unit', { size: 13, fill: C.f, weight: 700 });
    b.text(350, 128, 'Moving one box to the right makes the number bigger: 1 m = 100 cm = 1000 mm', { size: 13 });
    return b.html();
  }
  function moleMapDiagram() {
    const b = SV.make(680, 300, { title: 'Mole map', desc: 'Conversions between grams, moles, particles and liters of gas at STP' });
    b.box(20, 100, 140, 62, 'Grams', { size: 17, fill: 'rgba(9,105,201,.15)' });
    b.box(270, 100, 140, 62, 'MOLES', { size: 18, fill: 'rgba(184,116,0,.25)', weight: 800 });
    b.box(520, 100, 140, 62, 'Particles', { size: 17, fill: 'rgba(194,37,92,.15)' });
    b.box(270, 232, 140, 50, 'Liters (gas, STP)', { size: 15, fill: 'rgba(10,154,138,.18)' });
    b.line(162, 118, 268, 118, { arrow: 'end', stroke: C.g, sw: 2 }); b.text(215, 108, '÷ molar mass', { size: 13, fill: C.g });
    b.line(268, 146, 162, 146, { arrow: 'end', stroke: C.g, sw: 2 }); b.text(215, 168, '× molar mass', { size: 13, fill: C.g });
    b.line(412, 118, 518, 118, { arrow: 'end', stroke: C.n, sw: 2 }); b.text(465, 108, '× 6.022×10^{23}', { size: 13, fill: C.n });
    b.line(518, 146, 412, 146, { arrow: 'end', stroke: C.n, sw: 2 }); b.text(465, 168, '÷ 6.022×10^{23}', { size: 13, fill: C.n });
    b.line(310, 164, 310, 230, { arrow: 'end', stroke: C.f, sw: 2 }); b.text(298, 204, '× 22.4 L/mol', { size: 13, fill: C.f, anchor: 'end' });
    b.line(370, 230, 370, 164, { arrow: 'end', stroke: C.f, sw: 2 }); b.text(382, 204, '÷ 22.4 L/mol', { size: 13, fill: C.f, anchor: 'start' });
    b.text(340, 40, 'Every path goes through moles', { size: 16, weight: 700 });
    return b.html();
  }
  const topic6 = {
    id: 'ref-equations', title: 'Equations and conversions', summary: 'The formula sheet, constants, metric prefixes and a which-formula decision table.',
    sections: [
      { title: 'Formula sheet', blocks: [
        { t: 'table', caption: 'Equations to know (the exam equation sheet gives most of these, but you must know when to use them)', head: ['Quantity', 'Equation', 'Units / notes'], rowHead: true, rows: [
          ['Density', 'd = m / V', 'g/mL or g/cm³ (1 mL = 1 cm³)'],
          ['Percent error', '|measured − accepted| / accepted × 100', 'Absolute value: no negative error'],
          ['Percent yield', 'actual / theoretical × 100', 'Same units; usually ≤ 100%'],
          ['Percent composition', '(mass of element in 1 mol / molar mass) × 100', 'Parts add up to 100%'],
          ['Average atomic mass', 'Σ (isotope mass × fraction)', 'Fraction = percent ÷ 100'],
          ['Moles from mass', 'n = m / M', 'M = molar mass (g/mol)'],
          ['Particles', 'N = n × 6.022×10<sup>23</sup>', 'Avogadro’s number'],
          ['Gas volume at STP', 'V = n × 22.4 L/mol', 'Only for gases at STP'],
          ['Coulomb’s law', 'F = k q<sub>1</sub> q<sub>2</sub> / r<sup>2</sup>', 'k = 8.99×10<sup>9</sup> N·m<sup>2</sup>/C<sup>2</sup>'],
          ['Temperature', 'K = °C + 273.15; °F = 1.8 °C + 32', '']] },
        { t: 'rule', title: 'Coulomb’s law in words', html: 'Force ∝ (charge<sub>1</sub> × charge<sub>2</sub>) ÷ (distance)<sup>2</sup>. Double a charge → force ×2. Double the distance → force ÷4. Opposite charges attract, like charges repel. This explains radius, ionization energy, bond strength, lattice energy.' },
        { t: 'key', items: ['<b>Avogadro’s number</b> = 6.022 × 10<sup>23</sup> particles per mole. <b>Molar volume</b> of any gas at STP = 22.4 L/mol.', '<b>STP</b> = standard temperature and pressure = 0 °C (273.15 K) and 1 atm (101.3 kPa).', 'Molar mass in g/mol = the atomic mass number on the table (add them for a compound).', 'Sig figs: multiply/divide → fewest sig figs; add/subtract → fewest decimal places. Exact counts (1 mol, 100 cm/m) never limit.'] },
        { t: 'check', q: 'A force acts between two charges. If one charge is tripled and the distance is doubled, the force becomes:', choices: ['6 times larger', '3/4 as large', '3/2 as large', '12 times larger'], answer: 1, why: 'F ∝ q/r<sup>2</sup>: tripling the charge gives ×3, doubling the distance gives ÷4, so ×3/4.',
          explain: ['Distance enters squared in the denominator.', '', 'That uses r in the denominator unsquared.', 'Distance is not multiplied.'] }
      ] },
      { title: 'Constants and conversions', blocks: [
        { t: 'diagram', id: 'ref-prefix', caption: 'Metric prefixes from tera to pico.', svg: prefixDiagram },
        { t: 'table', caption: 'Conversion factors', head: ['Length', 'Mass and volume', 'Other'], rows: [
          ['1 in = 2.54 cm (exact)', '1 kg = 1000 g', '1 h = 60 min = 3600 s'], ['1 ft = 12 in', '1 lb = 453.6 g', 'K = °C + 273.15'], ['1 mi = 5280 ft', '1 kg = 2.205 lb', '1 mL = 1 cm<sup>3</sup>'], ['1 m = 100 cm = 1000 mm', '1 L = 1000 mL = 1000 cm<sup>3</sup>', 'density of water ≈ 1.00 g/mL'], ['1 km = 1000 m', '1 g = 1000 mg', '1 amu ≈ 1.66×10<sup>−24</sup> g']] },
        { t: 'tip', items: ['Cubic units: convert the length first, then cube the factor. 1 in<sup>3</sup> = (2.54 cm)<sup>3</sup> = 16.4 cm<sup>3</sup>.', 'Write the unit with every number and make the unwanted units cancel diagonally.'] },
        { t: 'example', title: 'Gas to grams at STP', problem: 'What is the mass of 5.60 L of CO<sub>2</sub> gas at STP?',
          steps: [{ h: 'Plan', html: 'L → mol (22.4 L/mol), then mol → g (molar mass of CO<sub>2</sub>).' },
            { h: 'Moles', html: MG.g('5.60 L') + ' × ' + MG.frac('1 mol', MG.k('22.4 L')) + ' = ' + MG.n('0.250 mol') },
            { h: 'Grams', html: '0.250 mol × ' + MG.frac(MG.k('44.01 g'), '1 mol') + ' = ' + MG.f('11.0 g') }],
          answer: MG.f('11.0 g CO<sub>2</sub>') },
        { t: 'example', title: 'Grams to particles', problem: 'How many molecules are in 18.0 g of water?',
          steps: [{ h: 'Molar mass', html: 'H<sub>2</sub>O = 2(1.008) + 16.00 = ' + MG.k('18.02 g/mol') }, { h: 'Moles', html: MG.g('18.0 g') + ' ÷ 18.02 g/mol = ' + MG.n('0.9989 mol') },
            { h: 'Molecules', html: '0.9989 mol × ' + MG.k(MG.sci(6.022, 23)) + ' molecules/mol = ' + MG.f(MG.sci(6.02, 23))}],
          answer: MG.f(MG.sci(6.02, 23) + ' molecules') + ' (about one mole).' },
        { t: 'check', q: 'How many liters of H<sub>2</sub> gas at STP are in 0.50 mol?', choices: ['5.6 L', '11 L', '22 L', '44.8 L'], answer: 1, why: '0.50 mol × 22.4 L/mol = 11.2 L ≈ 11 L (2 sig figs).', explain: ['That is 0.25 mol.', '', 'That is 1 mol.', 'That is 2 mol.'] }
      ] },
      { title: 'Which formula?', blocks: [
        { t: 'diagram', id: 'ref-molemap', caption: 'The mole map: grams, particles and gas volume all connect through moles.', svg: moleMapDiagram },
        { t: 'table', caption: 'Question wording → tool', head: ['If the question asks for ...', 'Use ...'], rows: [
          ['mass ↔ volume of a substance, identify a metal', 'density d = m/V'], ['how far off a measurement is', 'percent error'], ['how much product you actually got compared with the maximum', 'percent yield = actual / theoretical × 100'],
          ['“what percent of the compound is X?”', 'percent composition'], ['atomic mass of an element with isotopes', 'weighted average (mass × fraction)'], ['grams ↔ moles', 'molar mass'],
          ['molecules, atoms, formula units', 'Avogadro’s number'], ['liters of gas at STP', '22.4 L/mol'], ['which of two attractions is stronger / why a radius is smaller', 'Coulomb’s law'], ['K or °C', 'K = °C + 273.15'], ['unit changes (mm, kg ...)', 'prefix table and dimensional analysis']], rowHead: true },
        { t: 'example', title: 'Percent composition', problem: 'Find the mass percent of each element in Ca(NO<sub>3</sub>)<sub>2</sub>.',
          steps: [{ h: 'Molar mass', html: 'Ca 40.08 + 2(14.01 N) + 6(16.00 O) = ' + MG.k('164.1 g/mol') }, { h: 'Divide each part by the whole', html: 'Ca: 40.08 ÷ 164.1 = ' + MG.f('24.42%') + '; N: 28.02 ÷ 164.1 = ' + MG.f('17.07%') + '; O: 96.00 ÷ 164.1 = ' + MG.f('58.50%') },
            { h: 'Check', html: 'The three add to 99.99%, which is 100% within rounding.' }], answer: 'Ca 24.42%, N 17.07%, O 58.50%.' },
        { t: 'example', title: 'Average atomic mass and Coulomb’s law', problem: '(a) Boron is 19.9% B-10 (10.013 amu) and 80.1% B-11 (11.009 amu). Find its average atomic mass. (b) How does the force between Mg<sup>2+</sup> and O<sup>2−</sup> compare with Na<sup>+</sup> and Cl<sup>−</sup> at the same distance?',
          steps: [{ h: '(a) Weighted average', html: '(10.013)(' + MG.g('0.199') + ') + (11.009)(' + MG.g('0.801') + ') = ' + MG.f('10.81 amu') + '.' }, { h: '(b) Coulomb', html: 'Charges: (2)(2) = 4 versus (1)(1) = 1, same r.' }],
          answer: '(a) ' + MG.f('10.81 amu') + ' (b) ' + MG.f('4 times stronger') + '.' },
        { t: 'drill', title: 'Percent error', make: (R) => { const acc = R.num(1, 20, 3), meas = MG.round(acc * (1 + R.pick([-1, 1]) * R.num(0.02, 0.12, 2)), 3), pe = Math.abs(meas - acc) / acc * 100; return { q: 'A student measures a density of ' + MG.fmt(meas, 3) + ' g/mL for a liquid whose accepted value is ' + MG.fmt(acc, 3) + ' g/mL. What is the percent error?', ans: pe, unit: '%', hint: '|measured − accepted| ÷ accepted × 100', show: '|' + meas + ' − ' + acc + '| ÷ ' + acc + ' × 100 = ' + MG.fmtText(pe, 3) + '%' }; } },
        { t: 'drill', title: 'Mass of a gas to liters at STP', make: (R) => { const g = R.pick([['CO2', 'carbon dioxide'], ['N2', 'nitrogen gas'], ['O2', 'oxygen gas'], ['CH4', 'methane'], ['NH3', 'ammonia']]), m = R.num(5, 60, 3), M = MG.molarMass(g[0]), V = m / M * 22.4; return { q: 'What volume does ' + MG.fmt(m, 3) + ' g of ' + g[1] + ', ' + fm(g[0]) + ', occupy at STP?', ans: V, unit: 'L', hint: 'g → mol → L', show: MG.fmtText(m, 3) + ' g ÷ ' + M.toFixed(2) + ' g/mol × 22.4 L/mol = ' + MG.fmtText(V, 3) + ' L' }; } },
        { t: 'drill', title: 'Percent composition', make: (R) => { const c = R.pick([['H2O', 'O', 1], ['CO2', 'O', 2], ['NaOH', 'O', 1], ['CaCO3', 'Ca', 1], ['Al2O3', 'Al', 2], ['NH4NO3', 'N', 2], ['Fe2O3', 'Fe', 2], ['MgSO4', 'S', 1]]), M = MG.molarMass(c[0]), pc = c[2] * MG.molarMass(c[1]) / M * 100; return { q: 'What is the mass percent of <b>' + c[1] + '</b> in <b>' + fm(c[0]) + '</b>?', ans: pc, unit: '%', show: c[2] + ' × ' + MG.molarMass(c[1]).toFixed(2) + ' ÷ ' + M.toFixed(2) + ' × 100 = ' + MG.fmtText(pc, 3) + '%' }; } }
      ] }
    ]
  };

  /* ================= TOPIC 7: test-taking guide ================= */
  function paceDiagram() {
    const b = SV.make(700, 170, { title: 'Pacing plan for 50 questions in 90 minutes', desc: 'Five blocks of 10 questions at 15 minutes each, then 15 minutes of review' });
    for (let i = 0; i < 6; i++) {
      const x = 14 + i * 114, rev = i === 5;
      b.box(x, 50, 106, 50, rev ? 'Review' : 'Q' + (i * 10 + 1) + '–' + (i + 1) * 10, { size: 16, fill: rev ? 'rgba(194,37,92,.2)' : 'rgba(9,105,201,.15)', weight: 700 });
      b.text(x + 53, 120, rev ? 'last 15 min' : 'done by ' + (i + 1) * 15 + ' min', { size: 13, fill: C.muted });
    }
    b.text(350, 30, 'Plan: 1.5 min per question; the bank of 15 spare minutes is for flagged questions', { size: 14, weight: 700 });
    b.text(350, 154, 'The limit is 1.8 min per question (90 ÷ 50): never fall far behind it.', { size: 13, fill: C.muted });
    return b.html();
  }
  function buildPace(root) {
    let left = 50, mins = 90;
    const out = h('div', { class: 'verdict' });
    const draw = () => {
      if (!(left > 0) || !(mins >= 0) || !isFinite(left) || !isFinite(mins)) { out.className = 'verdict'; out.textContent = 'Enter the number of questions left (more than 0) and the minutes left.'; return; }
      const per = mins / left, plan = 1.8; const diff = per - plan;
      out.className = 'verdict ' + (per >= 1.5 ? 'yes' : 'no');
      out.innerHTML = '<div class="big">' + per.toFixed(2) + ' minutes per question</div><div>' + (per >= 1.8 ? 'You are on or ahead of the 1.8 min plan: ' + (per - 1.8 < 0.05 ? 'right on it.' : 'you have ' + diff.toFixed(2) + ' min per question of slack.') : per >= 1.5 ? 'You are a bit behind the 1.8 plan but still have time: aim for about 1.5 on the easy ones.' : 'You are behind. Skip anything that needs more than a minute, flag it, and come back.') + '</div>'
        + '<div>At 1.5 min per question you would finish in ' + (left * 1.5).toFixed(0) + ' min, leaving ' + Math.max(0, mins - left * 1.5).toFixed(0) + ' min.</div>';
    };
    root.appendChild(ctl.row(ctl.number('Questions left', 50, (v) => { left = v; draw(); }, { min: 0, step: 1 }), ctl.number('Minutes left', 90, (v) => { mins = v; draw(); }, { min: 0, step: 1 })));
    root.appendChild(out); draw();
  }
  const MUST = [
    ['Unit 1: measurement', ['Sig-fig rules (zeros, add vs multiply)', 'Metric prefixes and conversion factors (2.54 cm, 453.6 g, 1000 mL)', 'Density, dimensional analysis setup', 'Scientific notation']],
    ['Unit 2: atoms', ['Proton, neutron, electron charge and mass', 'Atomic number, mass number, isotopes, ion charge', 'Average atomic mass calculation', 'Dalton, Thomson, Rutherford, Bohr: what each discovered']],
    ['Unit 3: electrons', ['Filling order and orbital capacity (2, 6, 10, 14)', 'Valence electrons by group', 'Radius, IE, EN trends and why (Coulomb)', 'Exceptions Cr and Cu']],
    ['Unit 4: bonding', ['Polyatomic ions and common charges', 'Ionic vs covalent naming (Roman numerals, prefixes)', 'Lewis structures, octet, VSEPR shapes, polarity', 'Strong acids and bases']],
    ['Unit 5: reactions', ['Five reaction types', 'Balancing equations', 'Solubility rules and net ionic equations', 'Activity series']],
    ['Unit 6 and 7: moles and stoichiometry', ['Molar mass, mole map, 22.4 L at STP, 6.022×10²³', 'Percent composition, empirical formula', 'Mole ratio from coefficients, limiting reactant', 'Percent yield']]
  ];
  function buildChecklist(root) {
    let st = {}; try { st = JSON.parse(MG.store.setting('refChecklist') || '{}') || {}; } catch (e) { st = {}; }
    const save = () => { try { MG.store.setting('refChecklist', JSON.stringify(st)); } catch (e) { /* ignore */ } };
    const count = h('div', { class: 'scorebar' }); const wrap = h('div');
    const total = MUST.reduce((t, m) => t + m[1].length, 0);
    const upd = () => { const n = Object.keys(st).filter((k) => st[k]).length; count.textContent = 'Checked: ' + n + ' of ' + total; };
    MUST.forEach((m, i) => { wrap.appendChild(h('h4', { text: m[0], style: 'margin-top:.6rem' }));
      m[1].forEach((it, j) => { const id = i + '-' + j, cb = h('input', { type: 'checkbox', id: 'refck' + id, 'aria-label': it }), lab = h('span', { text: it }), row = h('label', { class: 'chk' + (st[id] ? ' done' : '') }, cb, lab); cb.checked = !!st[id];
        cb.addEventListener('change', () => { st[id] = cb.checked; row.classList.toggle('done', cb.checked); save(); upd(); }); wrap.appendChild(row); }); });
    root.appendChild(count); root.appendChild(wrap); upd();
  }
  const topic7 = {
    id: 'ref-testing', title: 'Test-taking guide', summary: 'Mid-term format, pacing, elimination, sanity checks and a must-memorize list.',
    sections: [
      { title: 'The test', blocks: [
        { t: 'key', title: 'Format at a glance', items: ['<b>50 multiple-choice questions</b>, <b>1 hour 30 minutes</b> (90 min).', '<b>Provided:</b> periodic table, equation sheet, solubility rules and activity series.', '<b>Bring:</b> a calculator and a pencil (or pen). Test that the calculator works and has good batteries.', 'Covers all topics of the semester: units 1 to 7.'] },
        { t: 'diagram', id: 'ref-pace', caption: 'A simple pacing plan.', svg: paceDiagram },
        { t: 'widget', title: 'Pace checker', desc: 'During the test, glance at the clock: enter the questions left and minutes left.', build: buildPace,
          states: [{ name: 'on plan', set(root) { const i = root.querySelectorAll('input'); i[0].value = 30; i[0].dispatchEvent(new Event('input')); i[1].value = 60; i[1].dispatchEvent(new Event('input')); } }, { name: 'behind', set(root) { const i = root.querySelectorAll('input'); i[0].value = 30; i[0].dispatchEvent(new Event('input')); i[1].value = 36; i[1].dispatchEvent(new Event('input')); } }, { name: 'bad input', set(root) { const i = root.querySelectorAll('input'); i[0].value = ''; i[0].dispatchEvent(new Event('input')); } }] },
        { t: 'example', title: 'Is my pace fine?', problem: 'With 32 questions left, the clock shows 41 minutes remaining. Are you on pace?',
          steps: [{ h: 'Divide', html: MG.g('41 min') + ' ÷ ' + MG.g('32 questions') + ' = ' + MG.f('1.28 min/question') }, { h: 'Compare with the plan', html: 'The average allowed is 1.8, and 1.5 is the target. 1.28 is below both: you are behind.' }, { h: 'Fix', html: 'Answer the quick recall questions first, flag long calculations and return to them.' }],
          answer: 'You have ' + MG.f('1.28 min') + ' per question: speed up.' },
        { t: 'check', q: 'About how long may you average per question?', choices: ['1.0 min', '1.8 min', '2.5 min', '3.0 min'], answer: 1, why: '90 min ÷ 50 questions = 1.8 min.', explain: ['That would finish in 50 min.', '', 'That would need 125 min.', 'That would need 150 min.'] },
        { t: 'check', q: 'Which item is <b>not</b> provided with the test?', choices: ['Periodic table', 'Solubility rules', 'Activity series', 'Calculator'], answer: 3, why: 'Students bring their own calculator.', explain: ['Provided.', 'Provided.', 'Provided.', ''] }
      ] },
      { title: 'Strategies', blocks: [
        { t: 'key', title: 'Eliminating answers', items: ['Read the whole question, circle the <b>unit asked for</b>, then read the choices.', '<b>Estimate first</b>: round to one digit and decide the size of the answer. Cross out choices that are off by factors of 10 or by the mole ratio.', 'Look for the answer that has the <b>wrong units</b> or sig figs and cross it out.', 'Eliminate extremes that break a rule (an ion with the wrong charge, a formula that is not neutral).', 'Questions with “which is true”: test each statement, do not choose the first that sounds right.', 'Unsure? Guess among what remains and move on; there is no penalty for a wrong answer (check your teacher’s rule).'] },
        { t: 'warn', title: 'Sanity checks before you bubble', items: ['<b>Sig figs:</b> the answer has as many as the least precise given number.', '<b>Units:</b> did your units cancel to leave what was asked?', '<b>Size:</b> molar mass is never smaller than the heaviest atom in the formula; percent yield above 100% means an error; atoms in a gram are huge numbers (10<sup>22</sup>), not 10<sup>−3</sup>.', '<b>Charges:</b> an ionic formula must have zero total charge.', '<b>Coefficients:</b> a balanced equation has the same atoms on both sides.'] },
        { t: 'example', title: 'Estimate and eliminate', problem: 'What is the mass of 0.25 mol of CO<sub>2</sub>? (A) 0.0057 g (B) 11 g (C) 44 g (D) 176 g',
          steps: [{ h: 'Estimate', html: 'Molar mass is about 44 g/mol. A quarter of a mole is about a quarter of 44, around 11.' }, { h: 'Eliminate', html: '(C) is a whole mole. (D) is 4 mol, from multiplying by 4 instead of dividing. (A) divides 0.25 by 44, a unit error.' }],
          answer: MG.f('(B) 11 g') },
        { t: 'check', q: 'A student calculates that the percent composition of a compound is 62%, 25% and 18% for its three elements. What should they do?', choices: ['Round to 100', 'Recheck: the total is 105%', 'Report it', 'Divide by 3'], answer: 1, why: 'The percentages must add to 100% (within rounding).', explain: ['Rounding cannot fix a 5% gap.', '', 'It cannot be correct.', 'There is no reason to average.'] },
        { t: 'drill', title: 'How fast must you go?', make: (R) => { const q = R.int(8, 40), m = R.int(Math.ceil(q * 1.2), Math.floor(q * 2.2)), per = m / q; return { q: 'You have ' + q + ' questions left and ' + m + ' minutes left. How many minutes per question can you spend (on average)?', ans: per, unit: 'min', show: m + ' ÷ ' + q + ' = ' + per.toFixed(2) + ' min per question. ' + (per < 1.5 ? 'That is under the 1.5 target: speed up.' : 'That is a comfortable pace.') }; } }
      ] },
      { title: 'Must-memorize checklist', blocks: [
        { t: 'widget', title: 'My checklist', desc: 'Check things off as you learn them. This list is saved in your browser.', build: buildChecklist,
          states: [{ name: 'check one', set(root) { const c = root.querySelector('input[type=checkbox]'); c.checked = true; c.dispatchEvent(new Event('change')); } }] },
        { t: 'key', title: 'Not provided: you must know', items: ['Polyatomic ions and their charges (the Ions topic).', 'Strong acids and strong bases (the Acids topic).', 'Metric prefixes and the conversion factors above.', 'Periodic trends and the reasons (Coulomb’s law).', 'The mole map and when to use each formula.'] }
      ] }
    ]
  };

  MG.registerUnit({
    id: 'ref', num: 'R', short: 'Reference', title: 'Reference tables and tools', color: '#5b6784',
    tagline: 'The tables the exam gives you on paper, plus the facts you must know cold.',
    skills: ['Read any group, period, family and trend from the <b>periodic table</b> quickly', 'Use the <b>solubility rules</b> to predict a precipitate and the <b>activity series</b> to predict a single replacement', 'Recall common <b>polyatomic ions</b>, ion charges, strong acids and bases, and Greek prefixes', 'Choose the right <b>formula or conversion</b> for a question', 'Pace a 50-question, 90-minute multiple-choice test'],
    topics: [topic1, topic2, topic3, topic4, topic5, topic6, topic7]
  });
})();
