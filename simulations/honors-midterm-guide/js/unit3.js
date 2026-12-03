/* unit3.js: Unit 3, Electrons and the Periodic Table. Bohr models, electron configurations, orbital diagrams, ions,
 * Coulomb's law, and the periodic trends (radius, ionization energy, ionic radius, electronegativity). */
(function () {
  'use strict';
  const E = MGE, C = SV.C, tw = SV.tw, sup = E.sup;
  const el = (z) => E.byZ[z];
  const chTxt = (c) => (Math.abs(c) > 1 ? Math.abs(c) : '') + (c > 0 ? '+' : '−');
  const ionSv = (s, c) => (c ? s + '^{' + chTxt(c) + '}' : s);       // markup for SV text
  const ionH = (s, c) => (c ? s + '<sup>' + chTxt(c) + '</sup>' : s); // html
  const cfg = (s) => '<span style="white-space:nowrap">' + s + '</span>';
  const nf = (x) => Math.round(x).toLocaleString('en-US');
  const setSel = (root, v, idx) => { const s = root.querySelectorAll('select')[idx || 0]; s.value = v; s.dispatchEvent(new Event('change')); };
  const NOBLE = { 2: 'He', 10: 'Ne', 18: 'Ar', 36: 'Kr', 54: 'Xe' };
  const trimShells = (z, ch) => { const s = E.shells(z, ch).slice(); while (s.length && !s[s.length - 1]) s.pop(); return s; };
  const lastShell = (z, ch) => { const s = trimShells(z, ch); return s[s.length - 1]; };
  const svg = (b) => '<div class="dg">' + b.html() + '</div>';

  /* ---------- Bohr model: nucleus, rings, electrons (dots sit on the rings, so they are grouped on purpose) ---------- */
  function bohr(b, cx, cy, z, o) {
    o = o || {}; const ch = o.charge || 0, sh = trimShells(z, ch);
    const lab = o.label !== undefined ? o.label : z + '+', fs = o.fs || 12;
    const r0 = Math.max(o.r0 || 13, tw(lab, fs, 700) / 2 + 6), r1 = o.r1 || r0 + 12, step = o.step || 18, dr = o.dr || 3.2;
    const radii = sh.map((_, i) => r1 + i * step);
    b.circle(cx, cy, r0, { fill: C.panel2, stroke: C.p, sw: 2 });
    b.text(cx, cy + fs * 0.36, lab, { size: fs, weight: 700 });
    if (o.ghost) b.circle(cx, cy, r1 + sh.length * step, { stroke: C.muted, sw: 1.2, dash: '4 3' });
    radii.forEach((r) => b.circle(cx, cy, r, { stroke: C.muted, sw: 1.3 }));
    b.group(() => {
      sh.forEach((cnt, i) => {
        for (let j = 0; j < cnt; j++) {
          const a = -Math.PI / 2 + (j + (i % 2 ? 0.5 : 0)) * 2 * Math.PI / cnt;
          b.circle(cx + radii[i] * Math.cos(a), cy + radii[i] * Math.sin(a), dr, { fill: i === sh.length - 1 && !o.plain ? C.k : C.e, stroke: 'none' });
        }
      });
    }, { ok: 'shape' });
    return { sh, rmax: (sh.length ? radii[sh.length - 1] : r0) + dr, rghost: r1 + sh.length * step };
  }

  /* ---------- orbital diagram rows: a subshell is one outlined rectangle split into boxes ---------- */
  // state: 0 empty, 1 up, 2 up+down, 'd' down only, 'uu' two up (a mistake)
  function orbRow(b, x, y, label, boxes, o) {
    o = o || {}; const bw = o.bw || 30, bh = o.bh || 30, nb = boxes.length;
    b.rect(x, y, bw * nb, bh, { stroke: C.ink, sw: 1.5 });
    for (let i = 1; i < nb; i++) b.line(x + i * bw, y, x + i * bw, y + bh, { stroke: C.ink, sw: 1.5 });
    boxes.forEach((s, i) => {
      const cx = x + i * bw + bw / 2, up = (xx) => b.line(xx, y + bh - 5, xx, y + 5, { stroke: C.g, sw: 1.7, arrow: 'end' }), dn = (xx) => b.line(xx, y + 5, xx, y + bh - 5, { stroke: C.n, sw: 1.7, arrow: 'end' });
      if (s === 1) up(cx); else if (s === 2) { up(cx - 6); dn(cx + 6); } else if (s === 'd') dn(cx); else if (s === 'uu') { up(cx - 6); up(cx + 6); }
    });
    if (label) b.text(x + bw * nb / 2, y + bh + 17, label, { size: 13, weight: 600 });
    return bw * nb;
  }
  const fillOrder = (orbs) => orbs.slice().sort((a, c) => (a.n + a.l) - (c.n + c.l) || a.n - c.n);
  function orbSvg(z, ch, o) {
    o = o || {}; const orbs = fillOrder(E.orbitals(z, ch || 0)), gap = o.gap || 12, bw = o.bw || 30;
    const total = orbs.reduce((t, ob) => t + ob.boxes.length * bw, 0) + gap * (orbs.length - 1);
    const W = o.w || Math.max(360, total + 40), b = SV.make(W, o.h || 84, { title: 'Orbital diagram of ' + el(z).name, desc: 'Boxes and arrows for each subshell, in filling order' });
    let x = (W - total) / 2;
    orbs.forEach((ob) => { x += orbRow(b, x, 16, ob.label + '^{' + ob.e + '}', ob.boxes, { bw }) + gap; });
    return b.html();
  }

  /* ---------- bar chart used by several diagrams and widgets ---------- */
  function bars(b, o) {
    const x0 = o.x0, y0 = o.y0, w = o.w, h = o.h, fs = o.fs || 12, items = o.items, pitch = w / items.length;
    b.line(x0, y0, x0, y0 + h, { sw: 1.5 }); b.line(x0, y0 + h, x0 + w, y0 + h, { sw: 1.5 });
    const yf = o.yf || ((v) => v / o.ymax);
    (o.ticks || []).forEach((t, i) => {
      const yy = y0 + h - h * yf(t); b.text(x0 - 9, yy + 4, o.tf ? o.tf(t) : String(t), { anchor: 'end', size: fs, fill: C.muted });
      if (yy < y0 + h - 1) b.line(x0 - 4, yy, x0, yy, { sw: 1 });
    });
    if (o.yTitle) b.text(o.titleX || x0 - 58, y0 + h / 2, o.yTitle, { size: 13, fill: C.muted, rot: -90 });
    b.group(() => {
      items.forEach((it, i) => { const bh = Math.max(1.5, h * yf(it.v)), bw = pitch * (o.bwf || 0.62); b.rect(x0 + pitch * (i + 0.5) - bw / 2, y0 + h - bh, bw, bh, { fill: it.color || C.g, stroke: 'none' }); });
    }, { ok: 'shape' });
    items.forEach((it, i) => {
      const cx = x0 + pitch * (i + 0.5), bh = Math.max(1.5, h * yf(it.v));
      b.text(cx, y0 + h - bh - 6, it.vl !== undefined ? it.vl : (o.fv ? o.fv(it.v) : String(it.v)), { size: fs, weight: 600 });
      b.text(cx, y0 + h + 17, it.label, { size: fs + (o.lfs || 0), weight: 600 });
      if (it.sub) b.text(cx, y0 + h + 34, it.sub, { size: fs, fill: C.muted });
    });
    return pitch;
  }

  /* ---------- successive ionization energies, kJ/mol (IE1 matches the table in MGE) ---------- */
  const SIE = {
    H: [1312], He: [2372, 5250], Li: [520, 7298, 11815], Be: [900, 1757, 14849, 21007], B: [801, 2427, 3660, 25026, 32827],
    C: [1086, 2353, 4621, 6223, 37831, 47277], N: [1402, 2856, 4578, 7475, 9445, 53267, 64360], O: [1314, 3388, 5301, 7469, 10990, 13327, 71330, 84078],
    F: [1681, 3374, 6050, 8408, 11023, 15164, 17868, 92038, 106434], Ne: [2081, 3952, 6122, 9371, 12177, 15238, 19999, 23069, 115380, 131432],
    Na: [496, 4562, 6910, 9544, 13353, 16610, 20114], Mg: [738, 1451, 7733, 10543, 13630, 17995], Al: [578, 1817, 2745, 11577, 14842, 18379, 23326],
    Si: [787, 1577, 3232, 4356, 16091, 19805, 23780], P: [1012, 1907, 2914, 4964, 6274, 21267, 25431, 29872],
    S: [1000, 2252, 3357, 4556, 7004, 8496, 27107, 31719, 36621], Cl: [1251, 2298, 3822, 5159, 6542, 9362, 11018, 33604, 38600, 43961],
    Ar: [1521, 2666, 3931, 5771, 7238, 8781, 11995, 13842, 40760, 46186], K: [419, 3052, 4420, 5877, 7975], Ca: [590, 1145, 4912, 6491, 8153, 10496]
  };
  /* bar graph of successive ionization energies; jump line after the valence electrons */
  function sieSvg(sym, scale, o) {
    o = o || {}; const e = E.bySym[sym], data = SIE[sym], v = E.valence(e.z), nShow = Math.min(data.length, Math.min(v + 3, 11));
    const W = 680, x0 = 84, y0 = 50, w = 570, h = 190, b = SV.make(W, y0 + h + 66, { title: 'Successive ionization energies of ' + e.name, desc: 'Bar graph with a large jump after the valence electrons are removed' });
    const vals = data.slice(0, nShow), log = scale === 'log';
    const items = vals.map((val, i) => ({ v: val, label: 'IE_{' + (i + 1) + '}', color: i < v ? C.k : C.g, vl: nf(val) }));
    let cfgBars;
    if (log) {
      cfgBars = { ticks: [100, 1000, 10000, 100000], tf: (t) => nf(t), yf: (val) => (Math.log10(val) - 2) / (Math.log10(Math.pow(10, 5.4)) - 2) };
    } else {
      const mx = Math.max.apply(null, vals), step = [500, 1000, 2000, 5000, 10000, 20000, 50000].find((s) => mx / s <= 5), ymax = Math.ceil(mx * 1.06 / step) * step;
      cfgBars = { ymax, ticks: Array.from({ length: ymax / step + 1 }, (_, i) => i * step), tf: (t) => nf(t) };
    }
    const pitch = bars(b, Object.assign({ x0, y0, w, h, items, fs: 12, yTitle: 'Energy (kJ/mol)', titleX: 14 }, cfgBars));
    if (v < nShow) {
      const lx = x0 + pitch * v, tx = Math.min(Math.max(lx, x0 + 135), x0 + w - 135);
      b.line(lx, y0 - 12, lx, y0 + h, { stroke: C.bad, sw: 1.6, dash: '5 4' });
      b.text(tx, y0 - 22, 'big jump after IE_{' + v + '}: ' + v + ' valence electron' + (v > 1 ? 's' : ''), { size: 13, weight: 700, fill: C.bad });
    }
    const ly = y0 + h + 56;
    b.rect(x0, ly - 11, 12, 12, { fill: C.k, stroke: 'none' }); b.text(x0 + 18, ly, 'valence electrons removed', { anchor: 'start', size: 12 });
    b.rect(x0 + 200, ly - 11, 12, 12, { fill: C.g, stroke: 'none' }); b.text(x0 + 218, ly, 'core electrons removed' + (log ? '  (log scale)' : ''), { anchor: 'start', size: 12 });
    return b.html();
  }

  /* =====================================================  TOPIC 1: Bohr model  ===================================================== */
  function bohrFamily() {
    const zs = [3, 7, 10, 12, 17], b = SV.make(700, 232, { title: 'Bohr models of five elements', desc: 'Lithium, nitrogen, neon, magnesium and chlorine drawn with shells and electrons' });
    zs.forEach((z, i) => {
      const cx = 70 + i * 140, cy = 82, o = bohr(b, cx, cy, z, { r1: 26, step: 18 }), e = el(z);
      b.text(cx, cy + 78, e.name + ' (' + e.sym + ')', { size: 14, weight: 700 });
      b.text(cx, cy + 97, trimShells(z).join(', ') + '  →  ' + lastShell(z) + ' valence', { size: 12, fill: C.muted });
    });
    b.circle(210, 214, 3.4, { fill: C.e, stroke: 'none' }); b.text(220, 218, 'inner-shell electron', { anchor: 'start', size: 12 });
    b.circle(380, 214, 3.4, { fill: C.k, stroke: 'none' }); b.text(390, 218, 'valence electron (outer shell)', { anchor: 'start', size: 12 });
    return b.html();
  }
  function levelPanel(b, x, kind) {
    const ys = { 1: 262, 2: 188, 3: 134, 4: 102 }, x1 = x + 70, x2 = x + 290, gx = x + 175;
    [1, 2, 3, 4].forEach((n) => {
      b.text(x1 - 8, ys[n] + 4, 'n = ' + n, { anchor: 'end', size: 13, weight: 600 });
      b.line(x1, ys[n], gx - 7, ys[n], { sw: 2.2 }); b.line(gx + 7, ys[n], x2, ys[n], { sw: 2.2 });
    });
    if (kind === 'abs') {
      b.line(gx, ys[1] - 3, gx, ys[3] + 3, { stroke: C.k, sw: 2, arrow: 'end' });
      b.text(gx + 14, 232, 'absorbs', { anchor: 'start', size: 13, fill: C.k, weight: 700 }); b.text(gx + 14, 248, 'energy', { anchor: 'start', size: 13, fill: C.k, weight: 700 });
    } else {
      b.line(gx, ys[3] + 3, gx, ys[2] - 3, { stroke: C.e, sw: 2, arrow: 'end' });
      const wy = (ys[2] + ys[3]) / 2; let d = 'M ' + (gx + 22) + ' ' + wy;
      for (let i = 0; i < 5; i++) d += ' q 5 -9 10 0 t 10 0';
      b.path(d, { stroke: C.accent, sw: 2.2 });
      b.text(gx + 22 + 100 + 6, wy + 5, 'photon', { anchor: 'start', size: 13, fill: C.accent, weight: 700 });
    }
  }
  function energyLevels() {
    const b = SV.make(720, 296, { title: 'Energy levels, absorption and emission', desc: 'An electron absorbing energy jumps up; falling back down it emits a photon' });
    b.line(22, 270, 22, 70, { sw: 2, arrow: 'end' }); b.text(40, 170, 'Energy', { size: 13, weight: 700, rot: -90, fill: C.muted });
    levelPanel(b, 24, 'abs'); levelPanel(b, 372, 'em');
    b.text(190, 42, 'Absorption: electron jumps up', { size: 14, weight: 700 }); b.text(540, 42, 'Emission: electron falls down', { size: 14, weight: 700 });
    return b.html();
  }

  const T1 = {
    id: 'u3-bohr', title: 'Bohr model and energy levels', summary: 'Shells, 2-8-8-2 filling, valence electrons, and light from falling electrons.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'In the <b>Bohr model</b> an atom is a tiny <b>nucleus</b> (protons and neutrons) surrounded by electrons that travel in circular paths called <b>shells</b> or <b>energy levels</b>. Each shell is numbered <b>n = 1, 2, 3 …</b> starting from the one closest to the nucleus. An electron in a shell has one fixed amount of energy (Bohr called this <i>quantized</i>), and the farther the shell is from the nucleus, the more energy the electron has.' },
        { t: 'vocab', items: [
          { term: 'Shell (energy level)', def: 'A region around the nucleus where electrons of one energy are found. Numbered n = 1, 2, 3 … outward.' },
          { term: 'Valence electrons', def: 'Electrons in the <b>outermost occupied shell</b>. They are the ones used in bonding.' },
          { term: 'Core electrons', def: 'All the electrons in the inner shells (not valence).' },
          { term: 'Ground state', def: 'The lowest-energy arrangement: every electron is in the lowest shell available.' }
        ] },
        { t: 'key', title: 'Key ideas: the Bohr model', items: [
          'Shell n holds at most <b>2n²</b> electrons: shell 1 holds <b>2</b>, shell 2 holds <b>8</b>, shell 3 holds <b>18</b>, shell 4 holds 32.',
          'Electrons fill the <b>lowest shell first</b>. For the first 20 elements the pattern is <b>2, 8, 8, 2</b> (the third shell takes 8 and then the fourth shell starts with K and Ca).',
          'Number of occupied shells = <b>period number</b>.',
          'Valence electrons: group 1 has 1, group 2 has 2, and groups 13 to 18 have (group − 10). Helium has 2.',
          'In the nucleus label write the <b>number of protons</b> (the atomic number), for example <b>11+</b> for sodium.'
        ] },
        { t: 'diagram', id: 'u3-bohr-family', caption: 'Five Bohr models. Blue dots are inner-shell electrons; amber dots are valence electrons. The shell counts under each name are written smallest shell first.', svg: bohrFamily },
        { t: 'h', html: 'How to draw a Bohr model (5 steps)' },
        { t: 'p', html: '<ol><li>Find the <b>atomic number</b> Z. A neutral atom has Z protons and Z electrons.</li><li>Draw the nucleus and write <b>Z+</b> (the proton count) inside it.</li><li>Distribute the electrons: <b>2</b> in shell 1, then up to <b>8</b> in shell 2, then up to <b>8</b> in shell 3 (for Z up to 20), and so on.</li><li>Draw one <b>ring per occupied shell</b>, evenly spaced, and place the electrons on the rings as dots.</li><li>Check: the dots add up to Z, and the number of rings equals the period.</li></ol>' },
        { t: 'warn', items: [
          'Do not draw more than <b>2</b> electrons in the first shell or more than <b>8</b> in the second.',
          'The nucleus label is the <b>proton count</b>, not the mass number.',
          'For elements after calcium (Sc to Kr) the third shell grows to 18, so Bohr models of those atoms use the shell counts from the electron configuration. The widget at the end of this topic does this for you.'
        ] }
      ] },
      { title: 'Energy levels and light', blocks: [
        { t: 'p', html: 'Electrons cannot sit <i>between</i> shells. An electron can only be in one of the allowed energy levels, like standing on a step of a staircase and never in between steps. The steps are <b>not evenly spaced</b>: they get closer together as n increases.' },
        { t: 'diagram', id: 'u3-levels', caption: 'Left: an electron absorbs exactly the energy difference between two levels and jumps up (an excited state). Right: it falls back down and releases that same energy as a photon of light.', svg: energyLevels },
        { t: 'key', title: 'Key ideas: energy levels and light', items: [
          '<b>Ground state</b>: all electrons as low as possible. <b>Excited state</b>: at least one electron has jumped up to a higher level after absorbing energy.',
          'When an excited electron <b>falls to a lower level</b> it gives off the energy difference as a <b>photon</b> (light).',
          'A bigger drop gives a <b>higher-energy</b> photon, which means a <b>shorter wavelength</b> (for example, violet light carries more energy than red).',
          'Each element has its own set of levels, so each element gives off its own colors. This is why flame tests and emission spectra identify elements.'
        ] },
        { t: 'warn', items: [
          'Absorption goes <b>up</b> and needs energy in. Emission goes <b>down</b> and gives energy out. Students often swap them.',
          'The electron does <b>not</b> slide gradually. It jumps from one allowed level to another.'
        ] },
        { t: 'check', q: 'An electron in a hydrogen atom falls from n = 4 to n = 2. What happens?', choices: ['A photon is emitted and its energy equals the energy difference between the two levels', 'A photon is absorbed and the electron gains energy', 'The electron leaves the atom', 'Energy is emitted, but any amount of energy is possible'], answer: 0,
          why: 'Falling to a lower level releases the energy difference as one photon. Only certain energies are possible because the levels are quantized.', explain: [null, 'Absorbing a photon makes an electron go <i>up</i>.', 'Leaving the atom is ionization, which needs energy in.', 'The released energy is exactly the gap between the two allowed levels.'] },
        { t: 'check', q: 'Which transition releases the <b>most</b> energy?', choices: ['n = 2 to n = 1', 'n = 3 to n = 2', 'n = 4 to n = 3', 'n = 5 to n = 4'], answer: 0,
          why: 'The levels get closer together farther from the nucleus, so the gap between n = 2 and n = 1 is the biggest of these.' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Draw a Bohr model of phosphorus', problem: 'Describe the Bohr model of a neutral phosphorus atom (P, atomic number 15).', steps: [
          { h: 'Protons and electrons', html: 'Z = ' + MG.g('15') + ', so the nucleus is labeled <b>15+</b> and the atom has ' + MG.n('15 electrons') + '.' },
          { h: 'Fill shells in order', html: 'Shell 1: 2. Shell 2: 8. That uses 10, leaving 15 − 10 = 5 for shell 3.', why: 'Shell 3 can hold more than 5, so nothing spills into shell 4.' },
          { h: 'Check', html: '2 + 8 + 5 = 15. Three rings, so P is in period 3. The outer shell has 5 electrons, so it has ' + MG.f('5 valence electrons') + ' (group 15, 15 − 10 = 5).' }
        ], answer: 'Nucleus 15+, rings with <b>2, 8, 5</b> electrons; 5 valence electrons.' },
        { t: 'example', title: 'Identify an atom from its shells', problem: 'A neutral atom has 2 electrons in shell 1, 8 in shell 2 and 3 in shell 3. Name the element, its period and its group.', steps: [
          { h: 'Add the electrons', html: '2 + 8 + 3 = ' + MG.n('13') + ' electrons. A neutral atom has the same number of protons.' },
          { h: 'Use the atomic number', html: 'Z = 13 is <b>aluminum</b>.' },
          { h: 'Period and group', html: 'Three occupied shells: ' + MG.f('period 3') + '. Three valence electrons: group 13 (13 − 10 = 3).' }
        ], answer: 'Aluminum, period 3, group 13.' },
        { t: 'example', title: 'Ground state or excited state?', problem: 'A sodium atom (Z = 11) has its electrons arranged 2, 7, 2. Is it in the ground state? If not, what could happen next?', steps: [
          { h: 'Count first', html: '2 + 7 + 2 = 11, so it really is a neutral sodium atom.' },
          { h: 'Compare with the ground state', html: 'The ground state of sodium is ' + MG.k('2, 8, 1') + '. Here shell 2 has only 7 and shell 3 has 2, so one electron has jumped from shell 2 to shell 3.' },
          { h: 'Conclusion', html: 'This is an <b>excited state</b>. The electron can fall back to shell 2 and give off a photon of light with energy equal to the gap between the shells.' }
        ], answer: 'Excited state; a photon is emitted when the electron falls back.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Bohr model builder', desc: 'Pick any element from 1 to 36 and see its Bohr model, the electrons in each shell, and its valence electrons.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('p', { class: 'note' });
            const draw = (z) => {
              const e = el(z), b = SV.make(640, 270, { title: 'Bohr model of ' + e.name, desc: 'Shells and electrons' }), sh = trimShells(z);
              const cy = 135, cx = 140, o = bohr(b, cx, cy, z, { r1: 36, step: 22, r0: 15 });
              b.text(300, 40, e.name + ' (Z = ' + z + ')', { anchor: 'start', size: 17, weight: 700 });
              sh.forEach((c, i) => b.text(300, 76 + i * 28, 'Shell ' + (i + 1) + ':  ' + c + ' electron' + (c > 1 ? 's' : '') + '  (max ' + 2 * (i + 1) * (i + 1) + ')', { anchor: 'start', size: 14 }));
              b.box(300, 196, 310, 40, 'Valence electrons = ' + sh[sh.length - 1], { size: 15, fill: C.panel2 });
              out.innerHTML = b.html();
              info.innerHTML = 'Shell counts: <b>' + sh.join(', ') + '</b> &middot; ' + sh.length + ' shells = period ' + sh.length + (z > 20 ? ' &middot; Notice the third shell grows beyond 8 after calcium.' : '.');
            };
            root.appendChild(ctl.row(ctl.select('Element', E.list.filter((e) => e.z <= 36).map((e) => ({ v: e.z, t: e.z + '  ' + e.sym + ' (' + e.name + ')' })), 11, (v) => draw(+v))));
            root.appendChild(out); root.appendChild(info); draw(11);
          },
          states: [{ name: 'H', set(r) { setSel(r, 1); } }, { name: 'Ca', set(r) { setSel(r, 20); } }, { name: 'Zn', set(r) { setSel(r, 30); } }, { name: 'Kr', set(r) { setSel(r, 36); } }] },
        { t: 'check', q: 'How many valence electrons does a sulfur atom (Z = 16) have?', choices: ['2', '6', '8', '16'], answer: 1, why: 'Sulfur is 2, 8, 6, so the outer shell has 6 electrons (group 16).', explain: ['2 is the number in the first shell, not the outer shell.', null, '8 is the number in shell 2.', '16 is the total number of electrons.'] },
        { t: 'check', q: 'Which set of electrons per shell is a correct ground-state arrangement for calcium (Z = 20)?', choices: ['2, 8, 10', '2, 8, 8, 2', '2, 8, 6, 4', '2, 18'], answer: 1, why: 'Shell 3 takes 8 and then the fourth shell begins. Calcium is 2, 8, 8, 2, with 2 valence electrons.', explain: ['Shell 3 is treated as full at 8 for the first 20 elements.', null, 'The inner shells fill completely before an outer shell starts.', 'Shell 1 holds only 2.'] },
        { t: 'check', q: 'How many electrons can the <b>third</b> shell hold at most?', choices: ['8', '18', '32', '9'], answer: 1, why: 'The maximum is 2n² = 2(3)² = 18.' },
        { t: 'drill', title: 'Valence electrons from the atomic number', make: (R) => { const z = R.int(3, 20), e = el(z), v = lastShell(z);
          return { q: 'How many electrons are in the <b>outermost shell</b> of a neutral ' + e.name + ' atom (atomic number ' + z + ')?', ans: v, hint: 'Fill 2, 8, 8, 2 and see what is left for the last shell.',
            show: 'Shells: <b>' + trimShells(z).join(', ') + '</b> (total ' + z + '). The last shell holds <b>' + v + '</b>, so ' + e.name + ' has ' + v + ' valence electron' + (v > 1 ? 's' : '') + '.' }; } },
        { t: 'drill', title: 'How many shells?', make: (R) => { const z = R.int(3, 36), e = el(z), s = trimShells(z).length;
          return { q: 'How many occupied electron shells does a neutral ' + e.name + ' atom (Z = ' + z + ') have?', ans: s, hint: 'This equals the period number of the element.',
            show: e.name + ' is in period <b>' + e.period + '</b>, so it has <b>' + s + '</b> occupied shells (' + trimShells(z).join(', ') + ').' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 2: electron configurations  ===================================================== */
  function aufbauDiagram() {
    const b = SV.make(700, 414, { title: 'Aufbau diagonal rule', desc: 'Subshell boxes by shell with diagonal arrows showing the filling order' });
    const cols = { 0: 118, 1: 248, 2: 378, 3: 508 }, bw = 64, bh = 28, ry = (n) => 62 + (n - 1) * 46, names = 'spdf';
    const subs = [];
    for (let n = 1; n <= 7; n++) for (let l = 0; l <= Math.min(3, n - 1) && !(n === 7 && l > 1) && !(n === 6 && l > 2); l++) subs.push({ n, l });
    const order = subs.slice().sort((a, c) => (a.n + a.l) - (c.n + c.l) || a.n - c.n), idx = (n, l) => order.findIndex((o) => o.n === n && o.l === l) + 1;
    const used = {}; E.ORDER.forEach((o) => { used[o[0] + ',' + o[1]] = 1; });
    ['s  (max 2 e⁻)', 'p  (max 6 e⁻)', 'd  (max 10 e⁻)', 'f  (max 14 e⁻)'].forEach((t, i) => b.text(cols[i] + bw / 2, 34, t, { size: 13, weight: 700 }));
    for (let n = 1; n <= 7; n++) b.text(cols[0] - 12, ry(n) + bh / 2 + 5, 'n = ' + n, { anchor: 'end', size: 13, fill: C.muted });
    subs.forEach((s) => {
      const x = cols[s.l], y = ry(s.n), u = used[s.n + ',' + s.l];
      b.rect(x, y, bw, bh, { fill: u ? C.panel2 : 'none', stroke: u ? C.ink : C.muted, sw: u ? 1.6 : 1.1, rx: 5 });
      b.text(x + 10, y + 19, String(idx(s.n, s.l)), { anchor: 'middle', size: 12, fill: C.muted });
      b.text(x + 40, y + 19, s.n + names[s.l], { size: 15, weight: 700 });
    });
    subs.forEach((s) => {
      if (s.l === 0) return; const t = subs.find((q) => q.n === s.n + 1 && q.l === s.l - 1); if (!t) return;
      b.line(cols[s.l], ry(s.n) + bh, cols[t.l] + bw, ry(t.n), { stroke: C.accent, sw: 2, arrow: 'end' });
    });
    b.text(350, 402, 'Shaded boxes are used by elements 1 to 56. The small number is the filling order.', { size: 13, fill: C.muted });
    return b.html();
  }
  function blocksDiagram() {
    const b = SV.make(720, 440, { title: 'The periodic table colored by block', desc: 'The s, p, d and f blocks of the periodic table with element symbols for hydrogen through barium' });
    const x0 = 44, pitch = 36, cw = 32, y0 = 54, rp = 34, ch = 30, col = (g) => x0 + (g - 1) * pitch, row = (p) => y0 + (p - 1) * rp;
    const blockOf = (p, g) => (g <= 2 ? 's' : g >= 13 ? 'p' : 'd'), color = { s: C.g, p: C.f, d: C.k, f: C.n };
    for (let g = 1; g <= 18; g++) b.text(col(g) + cw / 2, 44, String(g), { size: 12, fill: C.muted });
    for (let p = 1; p <= 7; p++) {
      b.text(x0 - 10, row(p) + 20, String(p), { anchor: 'end', size: 12, fill: C.muted });
      for (let g = 1; g <= 18; g++) {
        if (p === 1 && g > 1 && g < 18) continue; if ((p === 2 || p === 3) && g > 2 && g < 13) continue;
        const bl = p === 1 ? 's' : blockOf(p, g), e = E.list.find((q) => q.period === p && q.group === g);
        b.rect(col(g), row(p), cw, ch, { fill: color[bl], op: 0.3, stroke: color[bl], sw: 1.4, rx: 4 });
        if (e) b.text(col(g) + cw / 2, row(p) + 20, e.sym, { size: 12, weight: 600 });
      }
    }
    [['4f', 8], ['5f', 9]].forEach(([lab, k], i) => {
      const y = row(8) + 4 + i * rp; b.text(col(3) - 10, y + 20, lab, { anchor: 'end', size: 13, weight: 700, fill: C.n });
      for (let g = 3; g <= 16; g++) b.rect(col(g), y, cw, ch, { fill: C.n, op: 0.3, stroke: C.n, sw: 1.4, rx: 4 });
    });
    b.text(290, 82, 'Block = the subshell that receives the', { size: 14, weight: 700 });
    b.text(290, 102, 'LAST electron (the highest-energy one)', { size: 14, weight: 700 });
    b.text(290, 128, 'Period number = shell n for s and p blocks', { size: 13, fill: C.muted });
    const ly = 420; [['s block: groups 1-2', 's', 40], ['p block: groups 13-18', 'p', 218], ['d block: groups 3-12', 'd', 410], ['f block', 'f', 596]].forEach(([t, k, x]) => {
      b.rect(x, ly - 13, 16, 16, { fill: color[k], op: 0.3, stroke: color[k], sw: 1.4, rx: 3 }); b.text(x + 24, ly, t, { anchor: 'start', size: 13 });
    });
    return b.html();
  }

  const T2 = {
    id: 'u3-config', title: 'Electron configurations', summary: 'Subshells, the aufbau order, full and condensed configurations, blocks, and the Cr and Cu exceptions.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Shells are split into <b>subshells</b> called <b>s, p, d and f</b>. An <b>electron configuration</b> lists which subshells hold electrons and how many. For example, <b>1s² 2s² 2p⁴</b> means 2 electrons in the 1s subshell, 2 in 2s and 4 in 2p (oxygen, 8 electrons). The big number is the shell n, the letter is the subshell, and the <b>superscript is the number of electrons</b>.' },
        { t: 'table', caption: 'Subshells and how many electrons they hold', head: ['Subshell', 'Orbitals (boxes)', 'Max electrons', 'First appears in shell'], rows: [['s', '1', '2', 'n = 1'], ['p', '3', '6', 'n = 2'], ['d', '5', '10', 'n = 3'], ['f', '7', '14', 'n = 4']], note: 'Each orbital holds at most 2 electrons. Shell n has n subshells: n = 3 has 3s, 3p and 3d.' },
        { t: 'key', title: 'Key ideas: writing a configuration', items: [
          'Electrons fill the <b>lowest-energy subshell first</b> (the <b>aufbau principle</b>, from the German for "building up").',
          'Filling order: <b>1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s</b>. Notice <b>4s fills before 3d</b>.',
          'Capacities: s = 2, p = 6, d = 10, f = 14. Superscripts must add up to the atomic number of a neutral atom.',
          'Follow the diagonal arrows in the diagram: each arrow runs from upper right to lower left, and the next arrow starts at the top of the next diagonal.'
        ] },
        { t: 'diagram', id: 'u3-aufbau', caption: 'The diagonal rule. Read the numbers in order (1, 2, 3 …) to get the filling order. The arrows connect subshells that fill one after another along each diagonal.', svg: aufbauDiagram },
        { t: 'warn', items: ['Stopping at the wrong place: the last subshell can be only partly full. Count electrons as you go and stop when you reach Z.', 'Writing 3d before 4s while <i>filling</i> is wrong. (Writing the finished configuration in shell order is allowed; see the next section.)'] }
      ] },
      { title: 'Table blocks and shortcuts', blocks: [
        { t: 'p', html: 'The periodic table is shaped by the subshells. Each <b>block</b> is named for the subshell that gets the <b>last electron</b>. You can read a configuration straight off the table by walking across the periods.' },
        { t: 'diagram', id: 'u3-blocks', caption: 'Periodic-table blocks. Symbols are shown for H through Ba (elements 1 to 56). Helium is in the s block (1s²) even though it sits in group 18. Some tables put La and Ac (or Lu and Lr) in group 3; here the f-block rows are drawn separately.', svg: blocksDiagram },
        { t: 'key', title: 'Key ideas: using the table', items: [
          '<b>Condensed (noble-gas) configuration</b>: replace the inner electrons with the symbol of the previous noble gas in brackets, then write what is left. Sulfur: <b>[Ne] 3s² 3p⁴</b>.',
          'The period tells you the <b>shell n of the s and p subshells</b>. The d subshell of a transition metal is <b>(n − 1)d</b>: period 4 uses 3d, period 5 uses 4d.',
          '<b>Valence electrons</b> are the electrons in the outermost shell: the s and p electrons of the highest n. For main-group elements this equals the group number (group − 10 for groups 13 to 18).',
          'In the d block the s electrons of the outer shell are usually counted as the valence electrons (most transition metals have 1 or 2).'
        ] },
        { t: 'h', html: 'The exceptions: chromium and copper' },
        { t: 'p', html: 'Following the diagonal rule gives Cr = [Ar] 4s² 3d⁴ and Cu = [Ar] 4s² 3d⁹. The real configurations are different:' },
        { t: 'table', head: ['Element', 'Expected', 'Actual (experiment)'], rows: [['Cr (24)', '[Ar] 4s² 3d⁴', '<b>[Ar] 4s¹ 3d⁵</b>'], ['Cu (29)', '[Ar] 4s² 3d⁹', '<b>[Ar] 4s¹ 3d¹⁰</b>']], note: 'Other heavier elements such as Mo and Ag behave the same way. For this course, remember Cr and Cu.' },
        { t: 'p', html: '<b>Why?</b> The 4s and 3d subshells are very close in energy, and a <b>half-filled</b> (d⁵) or <b>completely filled</b> (d¹⁰) d subshell is slightly more stable than d⁴ or d⁹. Moving one electron from 4s into 3d costs almost nothing and gives that extra stability, so one 4s electron moves.' },
        { t: 'tip', items: ['If the question says "write the electron configuration of Cr or Cu", check for the exception first. A multiple-choice answer with 4s² 3d⁴ for chromium is the trap.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Full and condensed configuration of selenium', problem: 'Write the full and condensed electron configuration of selenium (Se, Z = 34) and state its valence electrons.', steps: [
          { h: 'Count electrons', html: 'Neutral Se has Z = ' + MG.g('34') + ' electrons.' },
          { h: 'Fill in order', html: '1s² (2) → 2s² (4) → 2p⁶ (10) → 3s² (12) → 3p⁶ (18) → 4s² (20) → 3d¹⁰ (30) → 4p⁴ (34). Stop at 34.', why: 'The running total in brackets shows when to stop. The last subshell 4p holds up to 6, so it gets only 4.' },
          { h: 'Write the full configuration', html: MG.f('1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁴') },
          { h: 'Condense', html: 'The previous noble gas is argon (18 electrons): ' + MG.f('[Ar] 4s² 3d¹⁰ 4p⁴') + '.' },
          { h: 'Valence electrons', html: 'Outer shell is n = 4: 4s² + 4p⁴ = ' + MG.n('6') + ' valence electrons (group 16). The 3d electrons are in an inner shell.' }
        ], answer: '1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁴; condensed [Ar] 4s² 3d¹⁰ 4p⁴; 6 valence electrons.' },
        { t: 'example', title: 'Read the configuration off the table', problem: 'Write the condensed configuration of antimony (Sb) using only its position: period 5, group 15.', steps: [
          { h: 'Noble gas before it', html: 'The noble gas at the end of period 4 is krypton, so start with ' + MG.k('[Kr]') + '.' },
          { h: 'Walk across period 5', html: 'Period 5 starts with 5s (groups 1 to 2), then 4d (groups 3 to 12), then 5p (groups 13 to 18).' },
          { h: 'Count the boxes passed', html: 'Sb is in group 15: 5s² (2 electrons), 4d¹⁰ (10 electrons), then the third 5p element (group 13, 14, 15), so ' + MG.n('5p³') + '.' }
        ], answer: '[Kr] 5s² 4d¹⁰ 5p³ (5 valence electrons: 5s² and 5p³).' },
        { t: 'example', title: 'Identify an element from its configuration', problem: 'An atom has the configuration 1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d³. Which element is it, and in which block?', steps: [
          { h: 'Add the superscripts', html: '2 + 2 + 6 + 2 + 6 + 2 + 3 = ' + MG.n('23') + '.' },
          { h: 'Match to Z', html: 'Z = 23 is <b>vanadium</b>.' },
          { h: 'Block', html: 'The last electron went into 3d, so vanadium is in the ' + MG.f('d block') + ' (group 5, period 4).' }
        ], answer: 'Vanadium (V), a d-block element.' },
        { t: 'example', title: 'An exception', problem: 'Write the condensed configuration of copper (Z = 29) and explain it.', steps: [
          { h: 'Expected', html: 'Following the order gives [Ar] 4s² 3d⁹.' },
          { h: 'Apply the exception', html: 'One 4s electron moves into 3d to make the d subshell completely full: ' + MG.f('[Ar] 4s¹ 3d¹⁰') + '.' },
          { h: 'Check', html: '18 + 1 + 10 = 29 electrons.' }
        ], answer: '[Ar] 4s¹ 3d¹⁰ (a full 3d subshell is extra stable).' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Configuration builder', desc: 'Pick any element from 1 to 56 (hydrogen to barium). The bubbles show each subshell; filled bubbles are electrons.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' });
            const draw = (z) => {
              const e = el(z), conf = E.config(z).slice().sort((a, c) => (a.n + a.l) - (c.n + c.l) || a.n - c.n), caps = [2, 6, 10, 14];
              const b = SV.make(560, 20 + conf.length * 24, { title: 'Subshell filling for ' + e.name, desc: 'Circles are electron slots' });
              conf.forEach((o, i) => {
                const y = 18 + i * 24; b.text(40, y + 5, o.n + o.sub, { anchor: 'end', size: 14, weight: 700 });
                for (let j = 0; j < caps[o.l]; j++) b.circle(60 + j * 17, y, 6, { fill: j < o.e ? C.e : 'none', stroke: j < o.e ? C.e : C.muted, sw: 1.4 });
                b.text(60 + caps[o.l] * 17 + 6, y + 5, o.e + ' / ' + caps[o.l], { anchor: 'start', size: 12, fill: C.muted });
              });
              out.innerHTML = b.html();
              const exc = [24, 29, 41, 42, 44, 45, 46, 47].includes(z);
              info.innerHTML = '<p><b>' + e.name + '</b> (Z = ' + z + ', period ' + e.period + ', group ' + e.group + ', ' + e.block + ' block)</p>' +
                '<p>Full configuration: ' + cfg('<b>' + E.configStr(z) + '</b>') + '</p>' +
                '<p>Condensed: ' + cfg('<b>' + E.configStr(z, { condensed: true }) + '</b>') + '</p>' +
                '<p>Written in shell order: ' + cfg(E.configStr(z, { shellOrder: true })) + '</p>' +
                '<p>Valence electrons: <b>' + E.valence(z) + '</b>' + (e.block === 'd' ? ' (outer s electrons)' : '') + '</p>' +
                (exc ? '<p><b>Exception:</b> this element does not follow the simple filling order.' + (z === 24 || z === 29 ? ' A half-full or full d subshell is more stable.' : '') + '</p>' : '');
            };
            root.appendChild(ctl.row(ctl.select('Element', E.list.map((e) => ({ v: e.z, t: e.z + '  ' + e.sym + ' (' + e.name + ')' })), 26, (v) => draw(+v))));
            root.appendChild(out); root.appendChild(info); draw(26);
          },
          states: [{ name: 'H', set(r) { setSel(r, 1); } }, { name: 'Cr', set(r) { setSel(r, 24); } }, { name: 'Cu', set(r) { setSel(r, 29); } }, { name: 'Ba', set(r) { setSel(r, 56); } }, { name: 'Pd', set(r) { setSel(r, 46); } }] },
        { t: 'check', q: 'Which is the correct condensed electron configuration of iron (Z = 26)?', choices: ['[Ar] 4s² 3d⁸', '[Ar] 4s² 3d⁶', '[Ne] 4s² 3d⁶', '[Ar] 4s² 4d⁶'], answer: 1, why: 'Iron has 26 electrons: [Ar] accounts for 18, then 4s² (20) and 3d⁶ (26).', explain: ['That adds up to 28 electrons.', null, 'Neon is the core of only 10 electrons, so this total is wrong.', 'In period 4 the d subshell is 3d, not 4d.'] },
        { t: 'check', q: 'Which element has the configuration [Kr] 5s² 4d¹⁰ 5p⁴?', choices: ['Se', 'Te', 'Sn', 'Xe'], answer: 1, why: 'Period 5, 5p⁴ is the fourth p element: group 16, tellurium. Selenium is the same group but period 4.', explain: ['Selenium would be [Ar] 4s² 3d¹⁰ 4p⁴.', null, 'Tin has 5p².', 'Xenon would be 5p⁶.'] },
        { t: 'check', q: 'Chromium\'s actual configuration is [Ar] 4s¹ 3d⁵ because', choices: ['half-filled d subshells are extra stable and 4s and 3d are close in energy', '4s is always higher in energy than 3d', 'chromium has only 23 electrons', 'electrons prefer to be alone in every subshell'], answer: 0, why: 'The 4s and 3d energies are very close, so promoting one electron to make a half-full 3d is favorable.' },
        { t: 'drill', title: 'Count electrons in a subshell', make: (R) => { const z = R.pick([8, 9, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35]), e = el(z), c = E.config(z), opts = c.filter((o) => o.sub === 'p' || o.sub === 'd' || (o.sub === 's' && o.n > 1)), o = R.pick(opts);
          return { q: 'How many electrons are in the <b>' + o.n + o.sub + '</b> subshell of a neutral ' + e.name + ' atom (Z = ' + z + ')?', ans: o.e, hint: 'Write the configuration in filling order and read the superscript.', show: 'Configuration: <b>' + E.configStr(z) + '</b>. The ' + o.n + o.sub + ' subshell has <b>' + o.e + '</b>.' }; } },
        { t: 'drill', title: 'Total electrons in all p subshells', make: (R) => { const z = R.int(10, 36), e = el(z), t = E.config(z).filter((o) => o.sub === 'p').reduce((s, o) => s + o.e, 0);
          return { q: 'How many electrons in a neutral ' + e.name + ' atom (Z = ' + z + ') are in <b>p</b> subshells in total?', ans: t, hint: 'Add up the superscripts on every p subshell.', show: 'Configuration: <b>' + E.configStr(z) + '</b>. The p electrons add to <b>' + t + '</b>.' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 3: orbital diagrams  ===================================================== */
  const unpaired = (z, ch) => E.orbitals(z, ch || 0).reduce((t, o) => t + o.boxes.filter((x) => x === 1).length, 0);
  function miniOrb(label, boxes, caption) {
    const W = Math.max(200, boxes.length * 34 + 60), b = SV.make(W, 70, { title: 'Orbital diagram ' + label, desc: caption || 'Boxes and arrows' });
    orbRow(b, (W - boxes.length * 34) / 2, 12, label, boxes, { bw: 34 }); return b.html();
  }
  function rulesDiagram() {
    const b = SV.make(720, 300, { title: 'Hund and Pauli: right and wrong', desc: 'Orbital diagrams that obey or break Hund\'s rule and the Pauli exclusion principle' });
    const rows = [
      ['N  2p^{3}', [1, 1, 1], true, 'One in each box first, all spins the same (Hund).'],
      ['N  2p^{3}', [2, 1, 0], false, 'Paired up before every box had one (breaks Hund).'],
      ['N  2p^{3}', [1, 1, 'd'], false, 'Spins in separate boxes must match (breaks Hund).'],
      ['O  2p^{4}', [2, 1, 1], true, 'The 4th electron pairs up, spin opposite.'],
      ['Be  2s^{2}', ['uu'], false, 'Two in one box must have opposite spins (Pauli).']
    ];
    rows.forEach((r, i) => {
      const y = 16 + i * 55; b.text(20, y + 20, r[0], { anchor: 'start', size: 14, weight: 700 });
      orbRow(b, 130, y, '', r[1], { bw: 34 });
      const tag = r[2] ? 'Correct.' : 'Wrong.'; b.text(262, y + 20, tag, { anchor: 'start', size: 14, weight: 700, fill: r[2] ? C.good : C.bad });
      b.text(262 + tw(tag, 14, 700) + 8, y + 20, r[3], { anchor: 'start', size: 13 });
    });
    return b.html();
  }

  const T3 = {
    id: 'u3-orbital', title: 'Orbital diagrams and filling rules', summary: 'Boxes and arrows, Pauli, Hund, unpaired electrons and magnetism.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'An <b>orbital</b> is a region of space where an electron is likely to be found, and it can hold <b>at most 2 electrons</b>. In an <b>orbital diagram</b> each orbital is a <b>box</b> and each electron is an <b>arrow</b>. The arrow direction (↑ or ↓) shows the electron\'s <b>spin</b>. An s subshell has 1 box, p has 3, d has 5, and f has 7.' },
        { t: 'key', title: 'Key ideas: the three filling rules', items: [
          '<b>Aufbau principle:</b> fill the lowest-energy subshell first (1s, 2s, 2p, 3s, 3p, 4s, 3d …).',
          '<b>Pauli exclusion principle:</b> an orbital holds at most 2 electrons, and if there are 2 they have <b>opposite spins</b> (one ↑, one ↓).',
          '<b>Hund\'s rule:</b> in a subshell with several boxes, put <b>one electron in each box first</b> (all spinning the same way, ↑), and only then pair them up.',
          'An electron alone in a box is <b>unpaired</b>. An atom with unpaired electrons is <b>paramagnetic</b> (attracted to a magnet). If every electron is paired it is <b>diamagnetic</b> (weakly repelled).'
        ] },
        { t: 'diagram', id: 'u3-rules', caption: 'Following and breaking the rules. Blue arrows are spin up and pink arrows are spin down. Think of a bus: people sit alone in every seat before anyone sits with a partner.', svg: rulesDiagram },
        { t: 'warn', items: ['<b>Pairing before every box has one</b> is the most common mistake (carbon is 2p: ↑ ↑ _, not ↑↓ _ _).', 'Two arrows in the same box must point in opposite directions.', 'Write arrows in the same direction for the single electrons (all ↑).'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Draw the orbital diagram of silicon', problem: 'Draw the orbital diagram for silicon (Z = 14).', steps: [
          { h: 'Configuration first', html: '1s² 2s² 2p⁶ 3s² 3p² (2 + 2 + 6 + 2 + 2 = ' + MG.n('14') + ').' },
          { h: 'Boxes and arrows', html: 'Full subshells have every box paired. The two 3p electrons go in <b>separate boxes</b> with the same spin (Hund\'s rule), leaving the third box empty.', why: 'Pairing them in one box would put them closer together and costs extra energy.' },
          { h: 'The finished diagram', html: '<div class="dg">' + orbSvg(14) + '</div>' }
        ], answer: 'Two unpaired electrons in 3p (↑ ↑ _), so silicon is paramagnetic.' },
        { t: 'example', title: 'Count unpaired electrons in iron', problem: 'How many unpaired electrons does an iron atom have? Is it paramagnetic?', steps: [
          { h: 'Configuration', html: '[Ar] 4s² 3d⁶. Only the 3d subshell is partly full.' },
          { h: 'Place six electrons in five boxes', html: 'Five go in the five boxes (↑ each), then the sixth pairs up with the first: ↑↓, ↑, ↑, ↑, ↑.' },
          { h: 'Count', html: 'Four boxes have a single arrow: ' + MG.f('4 unpaired electrons') + '. Any unpaired electron means paramagnetic.' },
          { h: 'Diagram', html: '<div class="dg">' + miniOrb('3d^{6}', [2, 1, 1, 1, 1]) + '</div>' }
        ], answer: '4 unpaired electrons; iron is paramagnetic.' },
        { t: 'example', title: 'Find the error', problem: 'A student draws the 3p subshell of sulfur as shown below. What is wrong, and what is the correct diagram?', steps: [
          { h: 'The student\'s drawing', html: '<div class="dg">' + miniOrb('3p^{4} (wrong)', [2, 2, 0]) + '</div>' },
          { h: 'Count electrons', html: 'Sulfur has 6 valence electrons: 3s² and ' + MG.n('3p⁴') + '. Four electrons in the drawing is right.' },
          { h: 'Apply Hund\'s rule', html: 'The student paired electrons in two boxes while the third box is empty. Every box must get one electron first, and only the fourth electron pairs up.' },
          { h: 'Correct diagram', html: '<div class="dg">' + miniOrb('3p^{4} (correct)', [2, 1, 1]) + '</div>' }
        ], answer: 'Hund\'s rule was broken. Correct: ↑↓ ↑ ↑, which has 2 unpaired electrons.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Orbital diagram drawer', desc: 'Pick an element from 1 to 36. Subshells are drawn in filling order (4s before 3d). Blue arrows are spin up, pink are spin down.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' });
            const draw = (z) => {
              const e = el(z), u = unpaired(z);
              out.innerHTML = orbSvg(z, 0, { w: 660, h: 84 });
              info.innerHTML = '<p><b>' + e.name + '</b>: ' + cfg(E.configStr(z)) + '</p><p>Unpaired electrons: <b>' + u + '</b> &rarr; ' + (u ? '<b>paramagnetic</b> (attracted to a magnet)' : '<b>diamagnetic</b> (every electron is paired)') + '.</p>' +
                (z === 24 || z === 29 ? '<p><b>Exception:</b> one 4s electron moved into 3d.</p>' : '');
            };
            root.appendChild(ctl.row(ctl.select('Element', E.list.filter((e) => e.z <= 36).map((e) => ({ v: e.z, t: e.z + '  ' + e.sym + ' (' + e.name + ')' })), 7, (v) => draw(+v))));
            root.appendChild(out); root.appendChild(info); draw(7);
          },
          states: [{ name: 'H', set(r) { setSel(r, 1); } }, { name: 'Fe', set(r) { setSel(r, 26); } }, { name: 'Cr', set(r) { setSel(r, 24); } }, { name: 'Kr', set(r) { setSel(r, 36); } }, { name: 'Zn', set(r) { setSel(r, 30); } }] },
        { t: 'check', q: 'Which statement is <b>Hund\'s rule</b>?', choices: ['An orbital holds at most two electrons with opposite spins', 'Electrons fill the lowest-energy subshell first', 'Electrons occupy empty orbitals of a subshell singly (same spin) before pairing', 'Electrons in the same atom cannot have the same energy'], answer: 2, why: 'Hund\'s rule is about boxes in the same subshell: one electron each first, then pair up.', explain: ['That is the Pauli exclusion principle.', 'That is the aufbau principle.', null, 'Electrons in one subshell do have the same energy.'] },
        { t: 'check', q: 'How many unpaired electrons does a nitrogen atom have?', choices: ['0', '1', '3', '5'], answer: 2, why: 'N is 1s² 2s² 2p³. The three 2p electrons are each alone in a box (↑ ↑ ↑).' },
        { t: 'check', q: 'Which atom is diamagnetic?', choices: ['Oxygen', 'Magnesium', 'Chlorine', 'Manganese'], answer: 1, why: 'Mg is 1s² 2s² 2p⁶ 3s² and every electron is paired. O has 2, Cl has 1 and Mn has 5 unpaired electrons.' },
        { t: 'drill', title: 'Count the unpaired electrons', make: (R) => { const z = R.pick([3, 5, 6, 7, 8, 9, 11, 13, 14, 15, 16, 17, 19, 21, 22, 23, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35]), e = el(z), u = unpaired(z);
          return { q: 'How many <b>unpaired</b> electrons are in a neutral ' + e.name + ' atom (Z = ' + z + ')?', ans: u, hint: 'Write the outer configuration, draw boxes, and put one electron in each box before pairing.', show: 'Configuration: <b>' + E.configStr(z, { condensed: true }) + '</b>. Applying Hund\'s rule, there are <b>' + u + '</b> unpaired electron' + (u === 1 ? '' : 's') + '.' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 4: ions  ===================================================== */
  const condIon = (z, ch) => { const ne = z - ch; return NOBLE[ne] ? '[' + NOBLE[ne] + ']' : E.configStr(z, { charge: ch, condensed: true }); };
  function ionBohrDiagram() {
    const b = SV.make(720, 232, { title: 'Atoms becoming ions', desc: 'Sodium loses its outer electron and chlorine gains one, shown with Bohr models' });
    const cy = 86, o = { r1: 24, step: 17, r0: 14 };
    [[75, 11, 0, 'Na', '2, 8, 1', '11 p, 11 e⁻'], [285, 11, 1, 'Na^{+}', '2, 8', '11 p, 10 e⁻'], [435, 17, 0, 'Cl', '2, 8, 7', '17 p, 17 e⁻'], [645, 17, -1, 'Cl^{−}', '2, 8, 8', '17 p, 18 e⁻']].forEach(([cx, z, ch, name, sh, pe]) => {
      bohr(b, cx, cy, z, Object.assign({ charge: ch, ghost: ch === 1 }, o));
      b.text(cx, cy + 86, name + '  (' + sh + ')', { size: 14, weight: 700 }); b.text(cx, cy + 105, pe, { size: 12, fill: C.muted });
    });
    b.line(146, cy, 222, cy, { stroke: C.k, sw: 2, arrow: 'end' }); b.text(184, cy - 10, 'loses 1 e⁻', { size: 13, weight: 700, fill: C.k });
    b.line(506, cy, 580, cy, { stroke: C.k, sw: 2, arrow: 'end' }); b.text(543, cy - 10, 'gains 1 e⁻', { size: 13, weight: 700, fill: C.k });
    b.text(360, 222, 'Dashed ring: the shell Na+ no longer has. Na+ and Cl− both end with a full outer shell.', { size: 12, fill: C.muted });
    return b.html();
  }
  function feIonDiagram() {
    const b = SV.make(720, 232, { title: 'Iron loses 4s electrons first', desc: 'Orbital boxes for 4s and 3d in Fe, Fe2+ and Fe3+' });
    [['Fe', [2], [2, 1, 1, 1, 1], 'Fe: 4s² 3d⁶'], ['Fe^{2+}', [0], [2, 1, 1, 1, 1], 'lose both 4s electrons first'], ['Fe^{3+}', [0], [1, 1, 1, 1, 1], 'then one 3d electron: 3d⁵ (half full)']].forEach(([nm, s4, d3, note], i) => {
      const y = 14 + i * 72; b.text(30, y + 20, nm, { anchor: 'start', size: 15, weight: 700 });
      orbRow(b, 110, y, '4s', s4, { bw: 34 }); orbRow(b, 190, y, '3d', d3, { bw: 34 });
      b.text(400, y + 20, note, { anchor: 'start', size: 14 });
    });
    return b.html();
  }

  const T4 = {
    id: 'u3-ions', title: 'Electron configurations of ions', summary: 'Cations lose from the highest shell first, anions add electrons, isoelectronic species, and why ions get noble-gas configurations.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'An <b>ion</b> is an atom (or group of atoms) with a charge because its number of electrons no longer equals its number of protons. The <b>number of protons never changes</b>; only the electrons do. A <b>cation</b> is positive (electrons lost) and an <b>anion</b> is negative (electrons gained).' },
        { t: 'key', title: 'Key ideas: writing ion configurations', items: [
          'Electrons in an ion = protons − charge. For <b>S²⁻</b>: 16 − (−2) = 18 electrons. For <b>Al³⁺</b>: 13 − 3 = 10.',
          '<b>Cations:</b> start from the neutral atom\'s configuration and <b>remove electrons from the shell with the highest n first</b> (then from the highest l if tied).',
          '<b>Transition metals lose their s electrons before their d electrons</b>: Fe is [Ar] 4s² 3d⁶, Fe²⁺ is [Ar] 3d⁶ (not 4s² 3d⁴), and Fe³⁺ is [Ar] 3d⁵.',
          '<b>Anions:</b> keep adding electrons using the normal filling order. Cl⁻ is 17 + 1 = 18 electrons: 1s² 2s² 2p⁶ 3s² 3p⁶ = [Ar].',
          '<b>Isoelectronic</b> species have the <b>same number of electrons</b> (and the same configuration) but different numbers of protons.'
        ] },
        { t: 'diagram', id: 'u3-ion-bohr', caption: 'Sodium gives up its single valence electron, so the whole third shell disappears. Chlorine gains one electron to complete its outer shell.', svg: ionBohrDiagram },
        { t: 'h', html: 'Why main-group ions have noble-gas configurations' },
        { t: 'p', html: 'A noble gas has a completely filled outer shell (s² p⁶, or 1s² for helium), which is a very stable arrangement. Metals in groups 1, 2 and 13 have only 1 to 3 valence electrons, so it is easier to <b>lose</b> them and be left with the filled shell below. Nonmetals in groups 15 to 17 need only 1 to 3 more electrons to complete their octet, so they <b>gain</b> electrons. That is why the common ions are Na⁺, Mg²⁺, Al³⁺ and N³⁻, O²⁻, F⁻.' },
        { t: 'table', caption: 'A family of isoelectronic species: all have 10 electrons (1s² 2s² 2p⁶)', head: ['Species', MG.fm('N^3-'), MG.fm('O^2-'), MG.fm('F^-'), 'Ne', MG.fm('Na^+'), MG.fm('Mg^2+'), MG.fm('Al^3+')], rows: [['Protons', '7', '8', '9', '10', '11', '12', '13'], ['Electrons', '10', '10', '10', '10', '10', '10', '10']], rowHead: true, note: 'Only the number of protons differs. This matters for size: see the ionic radius topic.' }
      ] },
      { title: 'Transition metal ions', blocks: [
        { t: 'p', html: 'Transition metals can form more than one ion (Fe²⁺ and Fe³⁺, Cu⁺ and Cu²⁺), and they do not become noble-gas configurations. The rule is the same as before: <b>the highest shell loses electrons first</b>. In period 4 that is the 4s subshell, even though 4s was filled before 3d.' },
        { t: 'diagram', id: 'u3-fe-ions', caption: 'Iron becoming Fe²⁺ and Fe³⁺. The empty 4s box after losing electrons shows that 4s is emptied first.', svg: feIonDiagram },
        { t: 'warn', items: [
          'Removing electrons from 3d first (giving Fe²⁺ = [Ar] 4s² 3d⁴) is wrong.',
          'Do not write 4s² in an ion where the s electrons are gone.',
          'Zn²⁺ is [Ar] 3d¹⁰ and has no unpaired electrons. Most transition metal ions are paramagnetic.'
        ] },
        { t: 'tip', items: ['On a multiple-choice test, first count electrons in the ion. Many wrong choices have the wrong total.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Configuration of an anion', problem: 'Write the full electron configuration of the sulfide ion, S²⁻, and name the noble gas it matches.', steps: [
          { h: 'Count electrons', html: 'S has Z = ' + MG.g('16') + ' protons. Charge ' + MG.g('2−') + ' means 2 extra electrons: 16 + 2 = ' + MG.n('18') + '.' },
          { h: 'Fill 18 electrons', html: MG.f('1s² 2s² 2p⁶ 3s² 3p⁶') + ' (3p is now completely full).' },
          { h: 'Noble gas', html: 'Eighteen electrons: ' + MG.f('argon') + '. S²⁻ is isoelectronic with Ar, so its condensed configuration is [Ar].' }
        ], answer: '1s² 2s² 2p⁶ 3s² 3p⁶ = [Ar].' },
        { t: 'example', title: 'Configuration of a transition metal cation', problem: 'Write the condensed configuration of Mn²⁺ and say how many unpaired electrons it has.', steps: [
          { h: 'Neutral atom', html: 'Mn (Z = 25) is [Ar] 4s² 3d⁵.' },
          { h: 'Remove 2 electrons from the highest shell', html: 'The highest shell is n = 4, so both 4s electrons go: ' + MG.f('[Ar] 3d⁵') + '.', why: 'The 4s electrons are farther from the nucleus on average than the 3d electrons, so they are removed first.' },
          { h: 'Unpaired electrons', html: 'Five electrons in five 3d boxes, one each (Hund): ' + MG.n('5 unpaired') + '.' }
        ], answer: '[Ar] 3d⁵; 5 unpaired electrons.' },
        { t: 'example', title: 'Which ions are isoelectronic?', problem: 'Which of these has the same electron configuration as K⁺: Cl⁻, Ca²⁺, Na⁺, Ne?', steps: [
          { h: 'Electrons in K⁺', html: 'K has 19 protons; losing one electron gives 18.' },
          { h: 'Count the others', html: 'Cl⁻: 17 + 1 = 18. Ca²⁺: 20 − 2 = 18. Na⁺: 11 − 1 = 10. Ne: 10.' },
          { h: 'Match', html: 'Cl⁻ and Ca²⁺ both have ' + MG.n('18 electrons') + ' (1s² 2s² 2p⁶ 3s² 3p⁶), like K⁺.' }
        ], answer: 'Cl⁻ and Ca²⁺ (all three are isoelectronic with argon).' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Ion builder', desc: 'Pick an element and a charge. The widget counts protons and electrons, writes the configuration and draws the Bohr model.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' });
            let zz = 11, cc = 1;
            const draw = () => {
              const e = el(zz), ne = zz - cc; out.innerHTML = ''; 
              if (ne < 1) { info.innerHTML = '<p><b>' + e.name + ' only has ' + zz + ' electrons</b>, so it cannot lose ' + cc + '. Pick a smaller charge.</p>'; return; }
              if (ne > 36) { info.innerHTML = '<p>That would be more than 36 electrons, beyond what this widget draws.</p>'; return; }
              const b = SV.make(300, 240, { title: 'Bohr model of ' + e.sym + ' with charge ' + cc, desc: 'Shells and electrons of the ion' });
              bohr(b, 150, 110, zz, { charge: cc, r1: 30, step: 20, r0: 14, ghost: cc > 0 });
              b.text(150, 226, ionSv(e.sym, cc) + '  (' + trimShells(zz, cc).join(', ') + ')', { size: 15, weight: 700 }); out.innerHTML = b.html();
              const common = e.charge, nob = NOBLE[ne];
              info.innerHTML = '<p><b>' + ionH(e.sym, cc) + '</b>: ' + zz + ' protons, <b>' + ne + ' electrons</b></p><p>Full configuration: ' + cfg('<b>' + E.configStr(zz, { charge: cc }) + '</b>') + '</p><p>Condensed: ' + cfg('<b>' + condIon(zz, cc) + '</b>') + '</p>' +
                '<p>Unpaired electrons: <b>' + unpaired(zz, cc) + '</b>' + (nob ? ' &middot; <b>Isoelectronic with ' + nob + '</b> (noble-gas configuration)' : '') + '</p>' +
                (cc === 0 ? '' : (common === cc ? '<p>This is the common ion of ' + e.name + '.</p>' : '<p>Note: the most common charge for ' + e.name + ' is ' + (common === null ? 'variable' : (common > 0 ? '+' : '') + common) + '; this charge is less usual.</p>'));
            };
            const sel = ctl.select('Element', E.list.filter((e) => e.z >= 3 && e.z <= 35).map((e) => ({ v: e.z, t: e.z + '  ' + e.sym + ' (' + e.name + ')' })), 11, (v) => { zz = +v; draw(); });
            const chs = ctl.select('Charge', [{ v: 4, t: '+4' }, { v: 3, t: '+3' }, { v: 2, t: '+2' }, { v: 1, t: '+1' }, { v: 0, t: '0 (neutral)' }, { v: -1, t: '−1' }, { v: -2, t: '−2' }, { v: -3, t: '−3' }], 1, (v) => { cc = +v; draw(); });
            root.appendChild(ctl.row(sel, chs)); root.appendChild(out); root.appendChild(info); draw();
          },
          states: [{ name: 'Na+', set(r) { setSel(r, 11, 0); setSel(r, 1, 1); } }, { name: 'S2-', set(r) { setSel(r, 16, 0); setSel(r, -2, 1); } }, { name: 'Fe3+', set(r) { setSel(r, 26, 0); setSel(r, 3, 1); } }, { name: 'Li+4 invalid', set(r) { setSel(r, 3, 0); setSel(r, 4, 1); } }, { name: 'Br-', set(r) { setSel(r, 35, 0); setSel(r, -1, 1); } }] },
        { t: 'check', q: 'What is the configuration of Zn²⁺?', choices: ['[Ar] 4s² 3d⁸', '[Ar] 3d¹⁰', '[Ar] 4s² 3d¹⁰', '[Ar] 4s² 4p²'], answer: 1, why: 'Zn is [Ar] 4s² 3d¹⁰. Losing two electrons removes both 4s electrons first, leaving [Ar] 3d¹⁰.', explain: ['That would take two electrons from 3d, but 4s goes first.', null, 'That is the neutral atom.', 'This has the right number of electrons for Ge, not Zn²⁺.'] },
        { t: 'check', q: 'Which species is <b>not</b> isoelectronic with the others?', choices: ['O²⁻', 'F⁻', 'Mg²⁺', 'Al⁺'], answer: 3, why: 'O²⁻, F⁻ and Mg²⁺ all have 10 electrons. Al⁺ has 13 − 1 = 12 electrons.' },
        { t: 'check', q: 'Why does magnesium form Mg²⁺ and not Mg⁺ or Mg³⁺?', choices: ['Losing exactly 2 electrons leaves the stable filled-shell configuration of neon', 'Mg has only 2 protons', 'Mg²⁺ has more protons than Mg', 'Mg⁺ would have the configuration of argon'], answer: 0, why: 'Mg is [Ne] 3s². Removing the two 3s electrons leaves [Ne]. Removing a third would break into the stable 2p⁶ subshell, which takes much more energy.' },
        { t: 'drill', title: 'Electrons in an ion', make: (R) => { const pairs = [[7, -3], [8, -2], [9, -1], [11, 1], [12, 2], [13, 3], [15, -3], [16, -2], [17, -1], [19, 1], [20, 2], [34, -2], [35, -1], [3, 1], [4, 2], [26, 3], [26, 2], [29, 2], [30, 2]], p = R.pick(pairs), e = el(p[0]);
          return { q: 'How many electrons does the ion <b>' + ionH(e.sym, p[1]) + '</b> have?', ans: p[0] - p[1], hint: 'Electrons = protons − charge. Protons = atomic number.', show: e.sym + ' has ' + p[0] + ' protons. Electrons = ' + p[0] + ' − (' + (p[1] > 0 ? '+' : '−') + Math.abs(p[1]) + ') = <b>' + (p[0] - p[1]) + '</b>.' }; } },
        { t: 'drill', title: 'Which noble gas?', make: (R) => { const pairs = [[7, -3], [8, -2], [9, -1], [11, 1], [12, 2], [13, 3], [15, -3], [16, -2], [17, -1], [19, 1], [20, 2], [34, -2], [35, -1], [37, 1], [38, 2], [3, 1], [4, 2]], p = R.pick(pairs), e = el(p[0]), ng = NOBLE[p[0] - p[1]];
          return { q: 'The ion <b>' + ionH(e.sym, p[1]) + '</b> has the same electron configuration as which noble gas? (Type its symbol.)', ans: [ng, ng.toLowerCase()], hint: 'Count the electrons of the ion, then match: He 2, Ne 10, Ar 18, Kr 36.', show: 'Electrons = ' + p[0] + ' − (' + (p[1] > 0 ? '+' : '−') + Math.abs(p[1]) + ') = ' + (p[0] - p[1]) + ', the same as <b>' + ng + '</b>.' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 5: Coulomb's law  ===================================================== */
  function shieldDiagram() {
    const b = SV.make(720, 256, { title: 'Shielding in sodium', desc: 'The nucleus attracts the valence electron while the core electrons repel it, so the net pull is about +1' });
    b.box(40, 104, 150, 72, 'Nucleus\n11 protons: 11+', { size: 14, fill: C.panel2, stroke: C.p });
    b.box(270, 104, 190, 72, 'Core electrons\n10 e⁻ (shells 1 and 2)', { size: 14, fill: C.panel2, stroke: C.e });
    b.box(540, 104, 140, 72, 'Valence\nelectron (1 e⁻)', { size: 14, fill: C.panel2, stroke: C.k });
    b.line(190, 140, 270, 140, { stroke: C.p, sw: 2, arrow: 'end' }); b.text(230, 128, 'pulls', { size: 12, fill: C.muted });
    b.line(460, 140, 540, 140, { stroke: C.bad, sw: 2, arrow: 'end' }); b.text(500, 128, 'repel', { size: 12, fill: C.muted });
    b.path('M 115 104 C 115 36 610 36 610 104', { stroke: C.accent, sw: 2.2, arrow: 'end' });
    b.text(362, 34, 'attraction: all 11 protons pull the valence electron', { size: 13, weight: 700, fill: C.accent });
    b.box(40, 200, 640, 44, 'Net pull felt by the valence electron ≈ 11 − 10 = +1  (effective nuclear charge)', { size: 14, fill: C.panel });
    return b.html();
  }
  const K_E2 = 8.99e9 * 1.602e-19 * 1.602e-19;
  const coul = (q1, q2, rpm) => K_E2 * q1 * q2 / Math.pow(rpm * 1e-12, 2);

  const T5 = {
    id: 'u3-coulomb', title: 'Coulomb\'s law and trend explanations', summary: 'Charge, distance, effective nuclear charge and shielding: the reasoning behind every periodic trend.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Every periodic trend in this unit has the same explanation: the pull between the positive <b>nucleus</b> and the negative <b>valence electrons</b>. <b>Coulomb\'s law</b> says how strong that pull is.' },
        { t: 'rule', title: 'Coulomb\'s law', html: MG.eq('F = k · ' + MG.frac('q<sub>1</sub> q<sub>2</sub>', 'd<sup>2</sup>')) + 'F = force (attraction for opposite charges), q = the charges, d = the distance between them, k = a constant (8.99 × 10<sup>9</sup> N·m²/C²). So <b>F is proportional to q₁q₂ and inversely proportional to d²</b>.' },
        { t: 'key', title: 'Key ideas: reading Coulomb\'s law', items: [
          '<b>More charge, more force.</b> More protons in the nucleus means a stronger pull on each electron. Doubling a charge doubles the force.',
          '<b>More distance, much less force.</b> Doubling the distance cuts the force to <b>one quarter</b>; tripling it gives one ninth.',
          '<b>Nuclear charge</b> = the number of protons (Z). <b>Core electrons</b> are inner-shell electrons; they repel the valence electrons and <b>shield</b> (screen) them from the nucleus.',
          '<b>Effective nuclear charge</b> (Z<sub>eff</sub>) = the pull a valence electron really feels ≈ <b>protons − core electrons</b>.',
          'Going <b>down a group</b>: more shells, so the valence electrons are <b>farther away</b> and <b>more shielded</b>. Going <b>across a period</b>: shells and shielding stay the same but protons increase, so Z<sub>eff</sub> goes up.'
        ] },
        { t: 'diagram', id: 'u3-shield', caption: 'Shielding. The sodium valence electron is attracted by 11 protons but repelled by the 10 core electrons between it and the nucleus, so it feels a pull of only about +1.', svg: shieldDiagram },
        { t: 'warn', items: ['Shielding comes from <b>core</b> electrons. Electrons in the same shell as the valence electron shield each other only a little.', 'Do not say "more electrons means bigger". Say <b>more shells</b> means farther from the nucleus.', 'Distance is <b>squared</b> in the law, so distance matters more than charge when there is a big change.'] }
      ] },
      { title: 'Writing the justification', blocks: [
        { t: 'p', html: 'Questions often say <i>"Justify your answer using Coulomb\'s law."</i> Full credit comes from three parts: a <b>claim</b> (the answer), <b>evidence</b> (where the elements are on the table or what their numbers are) and <b>reasoning</b> (Coulomb\'s law).' },
        { t: 'rule', title: 'Fill-in sentence frame', html: '<b>Claim:</b> ___ has the (larger / smaller) (atomic radius / ionization energy).<br><b>Evidence:</b> ___ has (more / fewer) (protons / energy levels) than ___.<br><b>Reasoning:</b> Because ___ has (more energy levels, so its valence electrons are <b>farther</b> from the nucleus and more shielded / more protons in the same energy level, so a higher effective nuclear charge), the (attraction / force) between the nucleus and the valence electrons is (greater / weaker) by Coulomb\'s law (F ∝ q₁q₂/d²). So the valence electrons are held (more / less) tightly.' },
        { t: 'tip', title: 'Wording that earns credit', items: ['Use the words <b>nucleus</b>, <b>valence electrons</b>, <b>energy levels</b> (or shells), <b>distance</b>, <b>attraction</b> and <b>Coulomb\'s law</b>.', 'Name <b>both</b> elements and compare them directly. A vague "it has a stronger pull" is not enough.', 'For trends down a group say <b>distance and shielding</b>; for trends across a period say <b>more protons, same shell</b>.'] },
        { t: 'example', title: 'A complete justification', problem: 'Justify why sodium has a larger atomic radius than chlorine.', steps: [
          { h: 'Claim', html: 'Sodium has the larger atomic radius.' },
          { h: 'Evidence', html: 'Na and Cl are both in period 3 (same number of energy levels), but Na has ' + MG.g('11') + ' protons and Cl has ' + MG.g('17') + '.' },
          { h: 'Reasoning', html: 'The valence electrons of both are in the same shell with the same amount of shielding. Chlorine\'s larger nuclear charge gives a greater attraction (Coulomb\'s law, F ∝ q₁q₂/d²), which pulls the valence electrons in closer. Sodium\'s smaller nuclear charge pulls them less, so its radius is larger.' }
        ], answer: 'Same shell, fewer protons in Na means weaker pull and a larger radius.' }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Scaling with the law', problem: 'Two opposite charges attract with force F. What happens to the force if one charge is doubled and the distance is tripled?', steps: [
          { h: 'Write the proportion', html: 'F ∝ ' + MG.frac('q<sub>1</sub> q<sub>2</sub>', 'd<sup>2</sup>') },
          { h: 'Apply each change', html: 'One charge × ' + MG.g('2') + ' makes the top × 2. Distance × ' + MG.g('3') + ' makes the bottom × 3² = 9.' },
          { h: 'Combine', html: 'New force = F × 2 ÷ 9 = ' + MG.f('0.22 F') + ' (about 22% of the original).' }
        ], answer: 'The force becomes 2/9 of the original, about 0.22 F.' },
        { t: 'example', title: 'A real number', problem: 'A sodium valence electron feels a net charge of +1e from the core and is 180 pm from it. Find the attractive force, then the force if the distance doubled. (e = 1.602 × 10⁻¹⁹ C, k = 8.99 × 10⁹ N·m²/C²)', steps: [
          { h: 'Convert the distance', html: '180 pm = 180 × 10⁻¹² m = ' + MG.g('1.80 × 10⁻¹⁰ m') + '.' },
          { h: 'Substitute', html: 'F = ' + MG.k('8.99 × 10⁹') + ' × (1.602 × 10⁻¹⁹)(1.602 × 10⁻¹⁹) ÷ (1.80 × 10⁻¹⁰)²' },
          { h: 'Calculate', html: 'F = ' + MG.f(MG.sci(MG.round(coul(1, 1, 180) / 1e-9, 3), -9) + ' N') + '.' },
          { h: 'Double the distance', html: 'The force drops to one quarter: ' + MG.f(MG.sci(MG.round(coul(1, 1, 360) / 1e-9, 3), -9) + ' N') + '.', why: 'The distance is squared in the denominator: (2d)² = 4d².' }
        ], answer: '7.12 × 10⁻⁹ N, then 1.78 × 10⁻⁹ N at double the distance.' },
        { t: 'example', title: 'Which valence electron is held more tightly?', problem: 'Compare the valence electrons of sodium (Z = 11) and chlorine (Z = 17).', steps: [
          { h: 'Core electrons', html: 'Both have 10 core electrons (2 + 8) in shells 1 and 2, and their valence electrons are in shell 3.' },
          { h: 'Effective nuclear charge', html: 'Na: 11 − 10 = ' + MG.n('+1') + '. Cl: 17 − 10 = ' + MG.n('+7') + '.' },
          { h: 'Conclusion', html: 'Same distance (same shell), but Cl\'s Z<sub>eff</sub> is far larger, so the attraction is much stronger and chlorine\'s valence electrons are held ' + MG.f('more tightly') + '.' }
        ], answer: 'Chlorine (Z_eff about +7 versus +1).' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Coulomb\'s law explorer', desc: 'Change the nuclear charge felt, the electron\'s charge and the distance. The bar shows the attraction on a log scale compared with the starting case (charges 1 and 1 at 100 pm).',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' }); let q1 = 1, q2 = 1, r = 100;
            const draw = () => {
              const rel = q1 * q2 / Math.pow(r / 100, 2), b = SV.make(640, 190, { title: 'Attraction between a nucleus and an electron', desc: 'Distance and force bar' });
              const nx = 70, ex = nx + 1.3 * r;
              b.circle(nx, 50, 22, { fill: C.panel2, stroke: C.p, sw: 2 }); b.text(nx, 55, q1 + '+', { size: 14, weight: 700 });
              b.circle(ex, 50, 9, { fill: C.e, stroke: 'none' }); b.text(ex, 30, (q2 > 1 ? q2 : '') + '−', { size: 13, weight: 700 });
              b.line(ex - 12, 50, nx + 25, 50, { stroke: C.accent, sw: 2, arrow: 'end' });
              b.line(nx, 92, ex, 92, { arrow: 'both', sw: 1.4 }); b.text((nx + ex) / 2, 110, 'r = ' + r + ' pm', { size: 13, fill: C.muted });
              const frac = Math.max(0.02, Math.min(1, (Math.log10(rel) + 1.5) / 3.7));
              b.rect(70, 128, 500, 20, { stroke: C.ink, sw: 1.5, rx: 4 }); b.rect(73, 131, 494 * frac, 14, { fill: C.accent, stroke: 'none', rx: 3 });
              b.text(70, 172, 'weak', { anchor: 'start', size: 12, fill: C.muted }); b.text(570, 172, 'strong', { anchor: 'end', size: 12, fill: C.muted });
              out.innerHTML = b.html();
              info.innerHTML = '<p>F ∝ q₁q₂ / r² = (' + q1 + ' × ' + q2 + ') / (' + r + '/100)² = <b>' + MG.fmtText(rel, 3) + ' ×</b> the starting force.</p><p>Actual force: <b>' + MG.fmt(coul(q1, q2, r), 3) + ' N</b></p>' +
                '<p>Try it: double the distance and the force becomes ' + MG.fmtText(rel / 4, 3) + ' ×. Double the nuclear charge and it becomes ' + MG.fmtText(rel * 2, 3) + ' ×.</p>';
            };
            root.appendChild(ctl.row(ctl.slider('Nuclear charge felt (+)', 1, 10, 1, 1, (v) => { q1 = v; draw(); }, (v) => '+' + v), ctl.slider('Electron charge (−)', 1, 3, 1, 1, (v) => { q2 = v; draw(); }, (v) => '−' + v), ctl.slider('Distance (pm)', 50, 400, 10, 100, (v) => { r = v; draw(); }, (v) => v + ' pm')));
            root.appendChild(out); root.appendChild(info); draw();
            root.__set = (a, c, d) => { q1 = a; q2 = c; r = d; const ins = root.querySelectorAll('input'); ins[0].value = a; ins[1].value = c; ins[2].value = d; draw(); };
          },
          states: [{ name: 'start', set(r) { r.__set(1, 1, 100); } }, { name: 'big charge close', set(r) { r.__set(10, 3, 50); } }, { name: 'far away', set(r) { r.__set(1, 1, 400); } }, { name: 'Cl-like', set(r) { r.__set(7, 1, 100); } }] },
        { t: 'check', q: 'The distance between a nucleus and an electron triples and nothing else changes. The attraction becomes', choices: ['3 times larger', '1/3 as large', '1/9 as large', '9 times larger'], answer: 2, why: 'F ∝ 1/d². Tripling d makes d² nine times bigger, so the force is one ninth.' },
        { t: 'check', q: 'Which best explains why a potassium valence electron is held less tightly than a sodium valence electron?', choices: ['Potassium has fewer protons', 'Potassium\'s valence electron is in a higher energy level, so it is farther from the nucleus and more shielded', 'Potassium has fewer electrons', 'Potassium has a smaller effective nuclear charge only because of its mass'], answer: 1, why: 'Same core charge felt (about +1), but K has one more shell: a larger distance and more shielding means a weaker attraction by Coulomb\'s law.', explain: ['K has more protons (19 versus 11).', null, 'K has more electrons.', 'Mass is not part of Coulomb\'s law.'] },
        { t: 'check', q: 'What is the approximate effective nuclear charge felt by a valence electron of phosphorus (Z = 15)?', choices: ['+15', '+5', '+10', '+3'], answer: 1, why: 'P has 10 core electrons (2 + 8), so Z_eff ≈ 15 − 10 = +5.' },
        { t: 'drill', title: 'Scale the force', make: (R) => { const m = R.pick([2, 3, 4]), s = R.pick([2, 3, 0.5]), ans = m / (s * s), txt = s === 0.5 ? 'cut to half' : 'multiplied by ' + s;
          return { q: 'A nucleus and an electron attract with force F. One charge is multiplied by <b>' + m + '</b> and the distance between them is ' + txt + '. The new force is how many times F?', ans, tol: 0.02, hint: 'Multiply by the charge change and divide by the distance change squared.', show: 'F ∝ q₁q₂/d². New force = F × ' + m + ' ÷ (' + s + ')² = <b>' + MG.fmtText(ans, 3) + ' F</b>.' }; } },
        { t: 'drill', title: 'Effective nuclear charge', make: (R) => { const z = R.int(11, 18), e = el(z), ans = z - 10;
          return { q: 'Estimate the effective nuclear charge (protons − core electrons) felt by a valence electron of ' + e.name + ' (Z = ' + z + ').', ans, hint: 'The core electrons are the 10 electrons in shells 1 and 2.', show: z + ' − 10 = <b>+' + ans + '</b>.' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 6: atomic radius  ===================================================== */
  const MAING = [1, 2, 13, 14, 15, 16, 17, 18];
  function radiusTable() {
    const x0 = 120, pitch = 74, y0 = 66, rp = 96, sc = 0.13, periods = [2, 3, 4, 5];
    const b = SV.make(720, y0 + rp * 4 + 6, { title: 'Atomic radius across the table', desc: 'Circles drawn to scale for groups 1, 2 and 13 to 18 in periods 2 to 5' });
    b.line(x0, 24, x0 + 8 * pitch - 10, 24, { stroke: C.accent, sw: 2.2, arrow: 'end' }); b.text(x0 + 4 * pitch - 5, 16, 'Radius decreases across a period', { size: 13, weight: 700, fill: C.accent });
    b.line(14, y0 - 6, 14, y0 + rp * 4 - 4, { stroke: C.accent, sw: 2.2, arrow: 'end' }); b.text(36, y0 + rp * 2, 'Radius increases down a group', { size: 13, weight: 700, fill: C.accent, rot: -90 });
    MAING.forEach((g, i) => b.text(x0 + pitch * (i + 0.5) - 5, 50, String(g), { size: 12, fill: C.muted }));
    periods.forEach((p, r) => {
      b.text(x0 - 10, y0 + r * rp + 38, 'Period ' + p, { anchor: 'end', size: 12, fill: C.muted });
      MAING.forEach((g, i) => { const e = E.list.find((q) => q.period === p && q.group === g), cx = x0 + pitch * (i + 0.5) - 5, cy = y0 + r * rp + 38;
        b.circle(cx, cy, e.radius * sc, { fill: C.g, op: 0.35, stroke: C.g, sw: 1.5 }); b.text(cx, y0 + r * rp + 90, e.sym, { size: 13, weight: 700 }); });
    });
    return b.html();
  }
  const RV = {
    g1: ['Group 1 (alkali metals)', (e) => e.group === 1 && e.z > 1, 'sub'], g2: ['Group 2', (e) => e.group === 2], g13: ['Group 13', (e) => e.group === 13], g14: ['Group 14', (e) => e.group === 14],
    g15: ['Group 15', (e) => e.group === 15], g16: ['Group 16', (e) => e.group === 16], g17: ['Group 17 (halogens)', (e) => e.group === 17], g18: ['Group 18 (noble gases)', (e) => e.group === 18],
    p2: ['Period 2', (e) => e.period === 2], p3: ['Period 3', (e) => e.period === 3], p4: ['Period 4 (main-group elements only)', (e) => e.period === 4 && e.block !== 'd'], p5: ['Period 5 (main-group elements only)', (e) => e.period === 5 && e.block !== 'd']
  };
  function radiusSvg(key) {
    const items = E.list.filter(RV[key][1]), isG = key[0] === 'g', mx = Math.max.apply(null, items.map((e) => e.radius)), ymax = Math.ceil(mx / 50) * 50;
    const b = SV.make(680, 290, { title: 'Atomic radius of ' + RV[key][0], desc: 'Bar chart of atomic radius in picometers' });
    bars(b, { x0: 84, y0: 24, w: 570, h: 210, ymax, ticks: Array.from({ length: ymax / 50 + 1 }, (_, i) => i * 50), yTitle: 'Atomic radius (pm)', titleX: 16,
      items: items.map((e) => ({ v: e.radius, label: e.sym, sub: isG ? 'period ' + e.period : 'group ' + e.group, color: C.g })) });
    return b.html();
  }
  const gpos = (e) => e.group;       // left to right order
  function rankDrill(R) {
    for (let tries = 0; tries < 60; tries++) {
      const mode = R.pick(['group', 'period']), smallest = R.pick([false, true]); let pool;
      if (mode === 'group') pool = E.list.filter((e) => e.group === R.pick([1, 2, 13, 14, 15, 16, 17]) && e.z > 1); else { const p = R.pick([2, 3, 4]); pool = E.list.filter((e) => e.period === p && e.block !== 'd'); }
      pool = pool.filter((e, i, a) => a.findIndex((q) => q.group === pool[0].group && mode === 'group') >= 0 || true);
      if (pool.length < 4) continue;
      const pick = R.pickN(pool, 4), key = mode === 'group' ? (e) => e.period : (e) => -gpos(e), sorted = pick.slice().sort((a, c) => key(a) - key(c)), want = smallest ? sorted[0] : sorted[3];
      const byData = pick.slice().sort((a, c) => a.radius - c.radius), dataEnd = smallest ? byData[0] : byData[3], second = smallest ? byData[1] : byData[2];
      if (dataEnd !== want || dataEnd.radius === second.radius) continue;
      const shuf = R.shuffle(pick);
      return { q: 'Which of these has the <b>' + (smallest ? 'smallest' : 'largest') + '</b> atomic radius?', choices: shuf.map((e) => e.name + ' (' + e.sym + ')'), ans: shuf.indexOf(want), hint: mode === 'group' ? 'They are in the same group: radius grows down the group.' : 'They are in the same period: radius shrinks from left to right.',
        show: (mode === 'group' ? 'Same group, so compare periods: more energy levels means a larger radius.' : 'Same period, so compare protons: more protons pull the valence electrons in, so the radius gets smaller to the right.') + ' Answer: <b>' + want.name + '</b> (' + pick.map((e) => e.sym + ' ' + e.radius + ' pm').join(', ') + ').' };
    }
    return { q: 'Which is larger, sodium or potassium?', choices: ['Na', 'K'], ans: 1, show: 'K is below Na in group 1.' };
  }

  const T6 = {
    id: 'u3-radius', title: 'Atomic radius', summary: 'Trends, the Coulomb\'s law explanations, ranking elements, and common ranking mistakes.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: '<b>Atomic radius</b> is half the distance between the nuclei of two neighboring atoms of an element; in other words, how big the atom is. It is measured in picometers (pm; 1 pm = 10⁻¹² m).' },
        { t: 'key', title: 'Key ideas: atomic radius trends', items: [
          '<b>Down a group the radius increases.</b> Each step down adds an energy level, so the valence electrons are farther from the nucleus and are shielded by more core electrons. By Coulomb\'s law (F ∝ 1/d²) the attraction is weaker, so the atom is larger.',
          '<b>Across a period (left to right) the radius decreases.</b> The valence electrons stay in the same shell with about the same shielding, but the number of protons increases. The higher effective nuclear charge pulls the electrons in closer.',
          'Smallest atoms are at the <b>upper right</b> (He, Ne, F); the largest are at the <b>lower left</b> (Cs, Fr).',
          'The values in the guide are approximate. Rank by <b>position on the table</b>, not by tiny differences in numbers.'
        ] },
        { t: 'diagram', id: 'u3-radius-table', caption: 'Atomic radii drawn to scale for the main-group elements of periods 2 to 5. Compare any circle with the one above it (bigger below) and to its right (smaller).', svg: radiusTable },
        { t: 'warn', title: 'Common ranking mistakes', items: [
          'Reading the question backwards: "smallest to largest" starts with the <b>smallest</b>.',
          'Saying that more electrons makes the atom bigger across a period. Across a period electrons are added to the <b>same shell</b>, while the extra protons pull harder.',
          'Forgetting that <b>energy levels beat everything</b> within a group: more shells means a larger atom.',
          'Explaining without Coulomb\'s law. Always mention protons, distance and attraction.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Rank a mixed set', problem: 'Rank K, Mg, Ca and Be from smallest to largest atomic radius and justify the order.', steps: [
          { h: 'Locate each element', html: 'Be (period 2, group 2), Mg (period 3, group 2), Ca (period 4, group 2), K (period 4, group 1).' },
          { h: 'Group 2 first', html: 'Be, Mg and Ca are in the same group: radius grows down, so ' + MG.n('Be < Mg < Ca') + '.' },
          { h: 'Place K', html: 'K and Ca are both in period 4. K is to the left (fewer protons, 19 versus 20), so K is larger: ' + MG.n('Ca < K') + '.' },
          { h: 'Combine', html: MG.f('Be < Mg < Ca < K') + '.' },
          { h: 'Justify', html: 'Down group 2 each element has one more energy level, so the valence electrons are farther from the nucleus and more shielded; the Coulomb attraction is weaker and the atom is larger. K has one fewer proton than Ca in the same shell, so a weaker pull and a larger radius.' }
        ], answer: 'Be < Mg < Ca < K (105, 150, 180, 220 pm).' },
        { t: 'example', title: 'Rank across and down', problem: 'Rank P, N and F from smallest to largest atomic radius.', steps: [
          { h: 'Find the positions', html: 'N and F are in period 2; P is in period 3 (below N, same group 15).' },
          { h: 'Same period', html: 'F (group 17, 9 protons) pulls harder than N (group 15, 7 protons): ' + MG.n('F < N') + '.' },
          { h: 'Same group', html: 'P is below N: P has a third energy level, so ' + MG.n('N < P') + '.' },
          { h: 'Answer', html: MG.f('F < N < P') + '.' }
        ], answer: 'F < N < P (50, 65, 100 pm).' },
        { t: 'example', title: 'Full justification across a period', problem: 'Rank Sn, Rb, In and Sr from smallest to largest atomic radius and explain.', steps: [
          { h: 'All in period 5', html: 'Same number of energy levels (5). Order them left to right: Rb (group 1), Sr (2), In (13), Sn (14).' },
          { h: 'Radius shrinks to the right', html: 'The protons increase: Rb 37, Sr 38, In 49, Sn 50. Rank: ' + MG.f('Sn < In < Sr < Rb') + '.' },
          { h: 'Reasoning', html: 'The valence electrons are all in shell 5 with similar shielding, but nuclear charge increases left to right, so the effective nuclear charge and the attraction (Coulomb\'s law) increase and pull the electrons closer. Sn has the greatest pull and the smallest radius.' }
        ], answer: 'Sn < In < Sr < Rb.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Radius trend explorer', desc: 'Choose a group or a period and see the radii of its elements. In a period the bars fall from left to right; in a group they rise going down.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' });
            const draw = (k) => { out.innerHTML = radiusSvg(k); const isG = k[0] === 'g';
              info.innerHTML = '<p><b>' + RV[k][0] + ':</b> ' + (isG ? 'radius <b>increases down the group</b>: each element has one more energy level, so the valence electrons are farther away and more shielded.' : 'radius <b>decreases left to right</b>: more protons in the same shell increase the effective nuclear charge.') + '</p><p>Some neighbors have the same rounded value in the table (for example P, S and Cl); they still follow the trend overall.</p>'; };
            root.appendChild(ctl.row(ctl.select('Group or period', Object.keys(RV).map((k) => ({ v: k, t: RV[k][0] })), 'g1', (v) => draw(v))));
            root.appendChild(out); root.appendChild(info); draw('g1');
          },
          states: [{ name: 'group 1', set(r) { setSel(r, 'g1'); } }, { name: 'period 2', set(r) { setSel(r, 'p2'); } }, { name: 'period 3', set(r) { setSel(r, 'p3'); } }, { name: 'group 18', set(r) { setSel(r, 'g18'); } }, { name: 'period 4', set(r) { setSel(r, 'p4'); } }, { name: 'group 16', set(r) { setSel(r, 'g16'); } }] },
        { t: 'check', q: 'Which list is in order from <b>smallest to largest</b> atomic radius?', choices: ['Cs < Rb < K < Na', 'Cl < S < P < Si', 'Na < Mg < Al < Si', 'Li < Be < B < C'], answer: 1, why: 'Across period 3 the radius decreases left to right, so going from Cl (right) to Si (left) is smallest to largest. The other lists are in the wrong direction.', explain: ['That is largest to smallest.', null, 'That is largest to smallest.', 'That is largest to smallest.'] },
        { t: 'check', q: 'Why is the atomic radius of fluorine smaller than that of lithium?', choices: ['Fluorine has more energy levels', 'Fluorine has more protons pulling on electrons in the same energy level', 'Fluorine has fewer electrons', 'Fluorine has a lower mass'], answer: 1, why: 'Both have valence electrons in shell 2. Fluorine\'s nucleus has 9 protons versus 3, so a higher effective nuclear charge pulls them in.' },
        { t: 'check', q: 'Which has the larger atomic radius, calcium or strontium, and why?', choices: ['Ca, because it has more protons', 'Sr, because its valence electrons are in a higher energy level, farther from the nucleus', 'Ca, because it is higher in the group', 'They are the same because both are in group 2'], answer: 1, why: 'Sr is in period 5 and Ca in period 4. The extra energy level puts the valence electrons farther away and adds shielding, weakening the attraction.' },
        { t: 'drill', title: 'Pick the extreme', make: rankDrill }
      ] }
    ]
  };

  /* =====================================================  TOPIC 7: ionization energy  ===================================================== */
  function ieLine() {
    const x0 = 76, y0 = 28, w = 600, h = 210, b = SV.make(700, y0 + h + 50, { title: 'First ionization energy, elements 1 to 20', desc: 'Line graph with peaks at the noble gases and low points at the alkali metals' });
    const px = (z) => x0 + 18 + (z - 1) * (w - 36) / 19, py = (v) => y0 + h - h * v / 2600, els = E.list.filter((e) => e.z <= 20);
    b.line(x0, y0, x0, y0 + h, { sw: 1.5 }); b.line(x0, y0 + h, x0 + w, y0 + h, { sw: 1.5 });
    [0, 500, 1000, 1500, 2000, 2500].forEach((t) => { b.text(x0 - 9, py(t) + 4, nf(t), { anchor: 'end', size: 12, fill: C.muted }); if (t) b.line(x0 - 4, py(t), x0, py(t), { sw: 1 }); });
    b.text(14, y0 + h / 2, 'First ionization energy (kJ/mol)', { size: 13, fill: C.muted, rot: -90 });
    els.forEach((e) => b.text(px(e.z), y0 + h + 17, e.sym, { size: 12, weight: 600 }));
    b.text(x0 + w / 2, y0 + h + 42, 'Element, in order of atomic number', { size: 13, fill: C.muted });
    b.group(() => {
      b.poly(els.map((e) => [px(e.z), py(e.ie1)]), { stroke: C.g, sw: 2 });
      els.forEach((e) => b.circle(px(e.z), py(e.ie1), 4, { fill: e.group === 18 ? C.accent : e.group === 1 && e.z > 1 ? C.n : C.g, stroke: 'none' }));
    }, { ok: 'shape' });
    ['He', 'Ne', 'Ar'].forEach((s) => { const e = E.bySym[s]; b.text(px(e.z), py(e.ie1) - 10, s, { size: 12, weight: 700, fill: C.accent }); });
    ['B', 'O'].forEach((s) => { const e = E.bySym[s]; b.text(px(e.z), py(e.ie1) + 24, 'dip', { size: 12, weight: 700, fill: C.bad }); });
    return b.html();
  }
  const grpFromV = (v) => (v <= 2 ? v : v + 10);

  const T7 = {
    id: 'u3-ie', title: 'Ionization energy', summary: 'The trend, the two small dips, successive ionization energies and identifying an element.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'rule', title: 'Definition', html: '<b>First ionization energy (IE₁)</b> is the energy needed to remove the <b>most loosely held electron</b> from one mole of gaseous atoms: X(g) + energy → X⁺(g) + e⁻. It is measured in kJ/mol. A <b>high</b> value means the electron is held tightly.' },
        { t: 'key', title: 'Key ideas: ionization energy trends', items: [
          '<b>Down a group, IE decreases.</b> More energy levels mean the valence electron is farther from the nucleus and more shielded, so the attraction (Coulomb\'s law) is weaker and the electron is easier to remove.',
          '<b>Across a period, IE generally increases.</b> More protons in the same shell raise the effective nuclear charge, so the valence electrons are held more tightly.',
          'Highest IE: the <b>noble gases</b> (He is the highest of all). Lowest IE: the <b>alkali metals</b> (Cs, Fr).',
          'Atoms with a low IE lose electrons easily and form <b>cations</b> (metals). Atoms with a high IE hold electrons and tend to gain them (nonmetals).'
        ] },
        { t: 'diagram', id: 'u3-ie-graph', caption: 'First ionization energy of the first 20 elements. Peaks (labeled in blue) are noble gases; the lowest points (pink dots) are alkali metals. The red "dip" labels mark the two small exceptions in each period.', svg: ieLine },
        { t: 'h', html: 'The two small dips in each period' },
        { t: 'table', head: ['Dip', 'What happens', 'Why'], rows: [
          ['Be → B (group 2 → 13)', 'IE₁ drops (900 → 801)', 'B\'s outer electron is in a <b>2p</b> subshell, which is slightly higher in energy and farther out and shielded by the 2s electrons. Be\'s electron is in 2s, held more tightly.'],
          ['N → O (group 15 → 16)', 'IE₁ drops (1402 → 1314)', 'O\'s 2p⁴ has one pair of electrons sharing a box. <b>Electron-electron repulsion</b> in that box makes that electron easier to remove than N\'s unpaired 2p electron.']
        ], note: 'The same two dips happen in period 3: Mg → Al and P → S.' },
        { t: 'tip', items: ['When ranking, first rank by the general trend. Only use the dips when the two elements are neighbors Be/B or N/O (or Mg/Al, P/S) in the same period.'] },
        { t: 'warn', items: ['IE is the energy to remove an electron, so a big number means <b>harder</b> to remove.', 'Do not say a larger atom has more attraction. Larger atoms have <b>lower</b> IE.'] }
      ] },
      { title: 'Successive ionization energies', blocks: [
        { t: 'p', html: 'You can keep removing electrons one at a time. IE₂ is the energy to remove the second electron, IE₃ the third, and so on. Each one is larger than the last because the ion is more positive (the same protons hold fewer electrons). But there is a <b>huge jump</b> when you start removing electrons from a <b>core</b> shell, because those electrons are closer to the nucleus and not shielded.' },
        { t: 'key', title: 'Key ideas: reading successive IE data', items: [
          'Look for the <b>big jump</b> (usually 3 to 10 times bigger). The number of values <b>before the jump</b> is the number of <b>valence electrons</b>.',
          'Valence electrons tell you the group: 1 → group 1, 2 → group 2, 3 to 8 → group 13 to 18 (add 10).',
          'If the problem also gives the <b>period</b> (for example period 3), use group and period to name the element.',
          'Always justify: the valence electrons are removed from the outer shell, but the next electron comes from a shell closer to the nucleus with less shielding, so it is held much more strongly.'
        ] },
        { t: 'diagram', id: 'u3-sie-al', caption: 'Successive ionization energies of aluminum. The first three bars (amber) are the three valence electrons; the jump to IE₄ means the fourth electron comes from a core shell.', svg: () => sieSvg('Al', 'linear') },
        { t: 'warn', items: ['The jump is <b>after</b> the last valence electron, not before it. If the jump is between IE₃ and IE₄, there are 3 valence electrons (not 4).', 'Do not mix up the group with the jump number for transition metals; this method is used for main-group elements.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Rank with a dip', problem: 'Rank C, Be and B from lowest to highest first ionization energy and justify.', steps: [
          { h: 'Locate the elements', html: 'All three are in period 2: Be (group 2), B (group 13), C (group 14).' },
          { h: 'General trend', html: 'IE generally increases left to right: Be < B < C. But Be → B is a <b>dip</b>.' },
          { h: 'Apply the dip', html: 'B\'s outer electron is in 2p, higher in energy than Be\'s 2s electron, so ' + MG.n('B < Be') + '. C has more protons, so ' + MG.n('Be < C') + '.' },
          { h: 'Answer', html: MG.f('B < Be < C') + ' (801, 900, 1086 kJ/mol).' }
        ], answer: 'B < Be < C.' },
        { t: 'example', title: 'Rank O, N and F', problem: 'Rank O, N and F from lowest to highest first ionization energy.', steps: [
          { h: 'Same period', html: 'O (group 16), N (group 15) and F (group 17), all period 2.' },
          { h: 'Trend and dip', html: 'The simple trend N < O < F is wrong because of the N → O dip. O\'s paired 2p electron is repelled by its partner and is easier to remove than N\'s unpaired one, so ' + MG.n('O < N') + '.' },
          { h: 'F', html: 'Fluorine has the most protons and the highest effective nuclear charge: ' + MG.n('N < F') + '.' },
          { h: 'Answer', html: MG.f('O < N < F') + ' (1314, 1402, 1681 kJ/mol).' }
        ], answer: 'O < N < F.' },
        { t: 'example', title: 'Identify an element from its successive IEs', problem: 'Element X is in period 3. Its successive ionization energies (kJ/mol) are: IE₁ = 578, IE₂ = 1817, IE₃ = 2745, IE₄ = 11 577, IE₅ = 14 842. How many valence electrons does X have, and what is X?', steps: [
          { h: 'Look for the jump', html: 'The values rise gradually (578 → 1817 → 2745) and then jump from ' + MG.g('2745') + ' to ' + MG.g('11 577') + ' (about 4 times).' },
          { h: 'Count before the jump', html: 'The jump comes after IE₃, so there are ' + MG.f('3 valence electrons') + '.', why: 'IE₄ removes a core electron, which is closer to the nucleus and not shielded by other electrons.' },
          { h: 'Group and period', html: '3 valence electrons: group 13. Period 3: ' + MG.f('aluminum (Al)') + '.' }
        ], answer: '3 valence electrons; X is aluminum.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Successive ionization energy explorer', desc: 'Pick an element from hydrogen to calcium. The graph shows its successive ionization energies, with the big jump marked.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' }); let sym = 'Al', scale = 'linear';
            const draw = () => {
              const e = E.bySym[sym], v = E.valence(e.z), data = SIE[sym];
              if (data.length <= v) { out.innerHTML = ''; info.innerHTML = '<p><b>' + e.name + '</b> has ' + (e.z === 1 ? 'only 1 electron' : e.z + ' electrons, all of them valence electrons') + ', so there is no core to jump into. IE values: ' + data.map(nf).join(', ') + ' kJ/mol.</p>'; return; }
              out.innerHTML = sieSvg(sym, scale);
              const rat = data.slice(1).map((x, i) => x / data[i]), jump = rat.indexOf(Math.max.apply(null, rat)) + 1;
              info.innerHTML = '<p><b>' + e.name + '</b> (period ' + e.period + ', group ' + e.group + '): the biggest jump is after IE<sub>' + jump + '</sub> (' + nf(data[jump - 1]) + ' → ' + nf(data[jump]) + ', about ' + MG.fmtText(rat[jump - 1], 2) + ' times).</p><p>So there are <b>' + jump + '</b> valence electron' + (jump > 1 ? 's' : '') + ', which puts it in <b>group ' + grpFromV(jump) + '</b>.</p>';
            };
            root.appendChild(ctl.row(ctl.select('Element', Object.keys(SIE).map((s) => ({ v: s, t: E.bySym[s].z + '  ' + s + ' (' + E.bySym[s].name + ')' })), 'Al', (v) => { sym = v; draw(); }), ctl.select('Scale', [{ v: 'linear', t: 'Linear' }, { v: 'log', t: 'Log (shows small values)' }], 'linear', (v) => { scale = v; draw(); })));
            root.appendChild(out); root.appendChild(info); draw();
          },
          states: [{ name: 'Al linear', set(r) { setSel(r, 'Al', 0); setSel(r, 'linear', 1); } }, { name: 'Na log', set(r) { setSel(r, 'Na', 0); setSel(r, 'log', 1); } }, { name: 'H', set(r) { setSel(r, 'H', 0); } }, { name: 'Ne', set(r) { setSel(r, 'Ne', 0); setSel(r, 'linear', 1); } }, { name: 'Ar log', set(r) { setSel(r, 'Ar', 0); setSel(r, 'log', 1); } }, { name: 'Be', set(r) { setSel(r, 'Be', 0); setSel(r, 'linear', 1); } }] },
        { t: 'check', q: 'Which element has the <b>lowest</b> first ionization energy?', choices: ['Cl', 'Na', 'Ar', 'Mg'], answer: 1, why: 'All are in period 3. IE increases left to right, so the leftmost, Na, has the lowest value.' },
        { t: 'check', q: 'Why is the first ionization energy of oxygen lower than that of nitrogen?', choices: ['Oxygen has fewer protons', 'Oxygen has a paired p electron whose repulsion makes it easier to remove', 'Oxygen has a larger number of energy levels', 'Oxygen is a metal'], answer: 1, why: 'Oxygen is 2p⁴: one 2p box holds two electrons that repel each other, so that electron is easier to remove than nitrogen\'s unpaired electron.', explain: ['Oxygen has more protons (8 versus 7).', null, 'Both are in period 2.', 'Oxygen is a nonmetal.'] },
        { t: 'check', q: 'An element has IE₁ = 787, IE₂ = 1577, IE₃ = 3232, IE₄ = 4356, IE₅ = 16 091 kJ/mol. How many valence electrons does it have?', choices: ['3', '4', '5', '2'], answer: 1, why: 'The big jump (4356 → 16 091) comes after IE₄, so four electrons are valence electrons (group 14).' },
        { t: 'drill', title: 'Valence electrons from the data', make: (R) => { const s = R.pick(['Na', 'Al', 'Si', 'P', 'S', 'Cl']), e = E.bySym[s], v = E.valence(e.z), vals = SIE[s].slice(0, v + 2);
          return { q: 'An unknown period 3 element has these successive ionization energies (kJ/mol): ' + vals.map((x, i) => 'IE<sub>' + (i + 1) + '</sub> = ' + nf(x)).join(', ') + '. How many <b>valence electrons</b> does it have?', ans: v, hint: 'Find where the values jump suddenly. Count the values before the jump.', show: 'The big jump is between IE<sub>' + v + '</sub> (' + nf(vals[v - 1]) + ') and IE<sub>' + (v + 1) + '</sub> (' + nf(vals[v]) + '), so <b>' + v + '</b> valence electrons (group ' + grpFromV(v) + ', period 3: ' + e.name + ').' }; } },
        { t: 'drill', title: 'Name the element', make: (R) => { const s = R.pick(['Na', 'Al', 'Si', 'P', 'S', 'Cl']), e = E.bySym[s], v = E.valence(e.z), vals = SIE[s].slice(0, v + 2);
          return { q: 'An element in period 3 has successive ionization energies (kJ/mol): ' + vals.map(nf).join(', ') + '. Which element is it? (Type its symbol.)', ans: [s, e.name], hint: 'Count the electrons before the big jump to get the group, then use the period.', show: 'The jump is after value number ' + v + ', so ' + v + ' valence electrons, group ' + grpFromV(v) + ', period 3: <b>' + e.name + ' (' + s + ')</b>.' }; } }
      ] }
    ]
  };

  /* =====================================================  TOPIC 8: ionic radius and electronegativity  ===================================================== */
  const ION = (sym, ch, r) => ({ sym, ch, r, z: E.bySym[sym].z });
  const SERIES = {
    ne: ['Isoelectronic with Ne (10 electrons)', [ION('N', -3, 146), ION('O', -2, 140), ION('F', -1, 133), ION('Na', 1, 102), ION('Mg', 2, 72), ION('Al', 3, 54)], 'iso'],
    ar: ['Isoelectronic with Ar (18 electrons)', [ION('P', -3, 212), ION('S', -2, 184), ION('Cl', -1, 181), ION('K', 1, 138), ION('Ca', 2, 100), ION('Sc', 3, 75)], 'iso'],
    kr: ['Isoelectronic with Kr (36 electrons)', [ION('Se', -2, 198), ION('Br', -1, 196), ION('Rb', 1, 152), ION('Sr', 2, 118), ION('Y', 3, 90)], 'iso'],
    g1: ['Group 1 cations', [ION('Li', 1, 76), ION('Na', 1, 102), ION('K', 1, 138), ION('Rb', 1, 152), ION('Cs', 1, 167)], 'grp'],
    g17: ['Group 17 anions (halides)', [ION('F', -1, 133), ION('Cl', -1, 181), ION('Br', -1, 196), ION('I', -1, 220)], 'grp']
  };
  function seriesSvg(key) {
    const items = SERIES[key][1], b = SV.make(680, 290, { title: 'Ionic radii: ' + SERIES[key][0], desc: 'Bar chart of ionic radius in picometers with proton counts' });
    bars(b, { x0: 84, y0: 24, w: 570, h: 200, ymax: 250, ticks: [0, 50, 100, 150, 200, 250], yTitle: 'Ionic radius (pm)', titleX: 16,
      items: items.map((i) => ({ v: i.r, label: ionSv(i.sym, i.ch), sub: i.z + ' protons', color: i.ch > 0 ? C.g : C.n, lfs: 1 })) });
    return b.html();
  }
  function ionSizes() {
    const IR = { Na: 102, Mg: 72, Cl: 181, O: 140 }, CH = { Na: 1, Mg: 2, Cl: -1, O: -2 }, sc = 0.22, cy = 82;
    const b = SV.make(720, 196, { title: 'Atoms compared with their ions', desc: 'Circles drawn to scale: cations are smaller than their atoms and anions are larger' });
    ['Na', 'Mg', 'Cl', 'O'].forEach((s, i) => {
      const e = E.bySym[s], ra = e.radius * sc, ri = IR[s] * sc, lx = 14 + i * 177, ca = lx + ra, ci = lx + 2 * ra + 38 + ri, ch = CH[s];
      b.circle(ca, cy, ra, { fill: C.k, op: 0.3, stroke: C.k, sw: 1.6 }); b.circle(ci, cy, ri, { fill: ch > 0 ? C.g : C.n, op: 0.3, stroke: ch > 0 ? C.g : C.n, sw: 1.6 });
      b.line(lx + 2 * ra + 5, cy, lx + 2 * ra + 33, cy, { sw: 1.8, arrow: 'end' }); b.text(lx + 2 * ra + 19, cy - 10, (ch > 0 ? '−' : '+') + Math.abs(ch) + ' e⁻', { size: 12, fill: C.muted });
      b.text(ca, 146, s, { size: 14, weight: 700 }); b.text(ca, 164, e.radius + ' pm', { size: 12, fill: C.muted });
      b.text(ci, 146, ionSv(s, ch), { size: 14, weight: 700 }); b.text(ci, 164, IR[s] + ' pm', { size: 12, fill: C.muted });
    });
    b.text(360, 188, 'Circles are drawn to the same scale (atomic radii from the table; ionic radii are typical crystal values).', { size: 12, fill: C.muted });
    return b.html();
  }
  function enBars() {
    const b = SV.make(720, 290, { title: 'Electronegativity trends', desc: 'Bar charts of Pauling electronegativity across period 2 and down group 17' });
    const common = { y0: 44, h: 176, ymax: 4, ticks: [0, 1, 2, 3, 4], fv: (v) => v.toFixed(2), tf: (t) => t.toFixed(1) };
    const p2 = ['Li', 'Be', 'B', 'C', 'N', 'O', 'F'].map((s) => E.bySym[s]), g17 = ['F', 'Cl', 'Br', 'I'].map((s) => E.bySym[s]);
    b.text(230, 24, 'Across period 2: increases', { size: 14, weight: 700 }); b.text(560, 24, 'Down group 17: decreases', { size: 14, weight: 700 });
    bars(b, Object.assign({ x0: 70, w: 320, items: p2.map((e) => ({ v: e.en, label: e.sym, color: C.k })), yTitle: 'Electronegativity', titleX: 14 }, common));
    bars(b, Object.assign({ x0: 450, w: 240, items: g17.map((e) => ({ v: e.en, label: e.sym, color: C.k })) }, common));
    return b.html();
  }
  function enDrill(R) {
    for (let t = 0; t < 80; t++) {
      const mode = R.pick(['period', 'group']); let pool;
      if (mode === 'period') pool = E.list.filter((e) => e.period === R.pick([2, 3, 4]) && e.en !== null && e.block !== 'd'); else pool = E.list.filter((e) => e.group === R.pick([1, 2, 14, 15, 16, 17]) && e.z > 1 && e.en !== null);
      if (pool.length < 4) continue;
      const pick = R.pickN(pool, 4), want = pick.slice().sort(mode === 'period' ? (a, c) => c.group - a.group : (a, c) => a.period - c.period)[0], byData = pick.slice().sort((a, c) => c.en - a.en);
      if (byData[0] !== want || byData[0].en - byData[1].en < 0.1) continue;
      const sh = R.shuffle(pick);
      return { q: 'Which of these has the <b>highest</b> electronegativity?', choices: sh.map((e) => e.name + ' (' + e.sym + ')'), ans: sh.indexOf(want), hint: 'Electronegativity increases toward the upper right of the table (fluorine is the highest).',
        show: (mode === 'period' ? 'Same period: electronegativity increases left to right (more protons, same shell).' : 'Same group: electronegativity decreases down the group (more energy levels, farther from the nucleus).') + ' Answer: <b>' + want.name + '</b> (' + byData.map((e) => e.sym + ' ' + e.en.toFixed(2)).join(', ') + ').' };
    }
    return { q: 'Which is more electronegative, F or Cl?', choices: ['F', 'Cl'], ans: 0, show: 'F is above Cl in group 17.' };
  }
  function ionDrill(R) {
    const keys = ['ne', 'ar', 'kr'], s = SERIES[R.pick(keys)][1], pick = R.pickN(s, 4), small = R.pick([true, false]), sorted = pick.slice().sort((a, c) => a.r - c.r), want = small ? sorted[0] : sorted[3], sh = R.shuffle(pick);
    return { q: 'These ions are isoelectronic. Which has the <b>' + (small ? 'smallest' : 'largest') + '</b> radius?', choices: sh.map((i) => ionH(i.sym, i.ch)), ans: sh.indexOf(want), hint: 'Same number of electrons, so compare protons. More protons pull the electrons in harder.',
      show: 'All have ' + (want.z - want.ch) + ' electrons. The ion with the most protons is smallest and the one with the fewest protons is largest: ' + sorted.map((i) => ionH(i.sym, i.ch) + ' (' + i.z + ' p)').join(' &lt; ') + '. Answer: <b>' + ionH(want.sym, want.ch) + '</b>.' };
  }

  const T8 = {
    id: 'u3-ionic', title: 'Ionic radius and electronegativity', summary: 'Why cations shrink and anions grow, ranking isoelectronic ions, and the electronegativity trend.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'key', title: 'Key ideas: ionic radius', items: [
          '<b>A cation is smaller than its atom.</b> The atom loses its outer shell (or at least some electrons), so there are fewer energy levels, and the same number of protons now pull on fewer electrons, so there is less electron-electron repulsion and a stronger pull on each remaining electron.',
          '<b>An anion is larger than its atom.</b> The same number of protons now has to hold more electrons. The added electrons repel each other and spread out, and the attraction per electron falls.',
          '<b>Isoelectronic ions:</b> with the same number of electrons, the ion with <b>more protons</b> pulls harder and is <b>smaller</b>. For N³⁻, O²⁻, F⁻, Na⁺, Mg²⁺, Al³⁺: N³⁻ is the largest and Al³⁺ is the smallest.',
          'Down a group, ions of the same charge get larger (more energy levels).'
        ] },
        { t: 'diagram', id: 'u3-ion-sizes', caption: 'Atoms (amber) and their ions (blue for cations, pink for anions), drawn to the same scale. Sodium and magnesium lose their whole third shell and shrink a lot; chlorine and oxygen gain electrons and grow.', svg: ionSizes },
        { t: 'table', caption: 'Isoelectronic ions with 10 electrons, smallest to largest', head: ['Ion', MG.fm('Al^3+'), MG.fm('Mg^2+'), MG.fm('Na^+'), MG.fm('F^-'), MG.fm('O^2-'), MG.fm('N^3-')], rows: [['Protons', '13', '12', '11', '9', '8', '7'], ['Radius (pm)', '54', '72', '102', '133', '140', '146']], rowHead: true, note: 'The radius gets larger as the number of protons gets smaller.' },
        { t: 'warn', items: ['Do not say that Mg²⁺ is bigger than Mg because it has "more positive charge". Positive charge means <b>fewer</b> electrons.', 'Do not compare ions of different electron counts using only protons. Compare isoelectronic ions by protons; otherwise count energy levels first.'] }
      ] },
      { title: 'Electronegativity', blocks: [
        { t: 'rule', title: 'Definition', html: '<b>Electronegativity</b> is how strongly an atom <b>attracts the shared electrons</b> in a chemical bond. It has no units (the Pauling scale runs to 3.98 for fluorine).' },
        { t: 'key', title: 'Key ideas: electronegativity trend', items: [
          '<b>Increases across a period</b> (left to right): more protons in the same shell give a higher effective nuclear charge, so the nucleus pulls bonding electrons harder.',
          '<b>Decreases down a group</b>: more energy levels put the bonding electrons farther from the nucleus and shield them, so the attraction (Coulomb\'s law) is weaker.',
          '<b>Fluorine is the most electronegative element</b> (3.98), then oxygen (3.44), nitrogen and chlorine (about 3.0). Francium and cesium are among the lowest.',
          'Noble gases are usually left out because they hardly form bonds.'
        ] },
        { t: 'diagram', id: 'u3-en-bars', caption: 'Pauling electronegativity values: rising across period 2 from lithium to fluorine, and falling from fluorine down to iodine.', svg: enBars },
        { t: 'tip', items: ['Ionization energy, electronegativity and the "opposite" of atomic radius all follow the same pattern: bigger toward the <b>upper right</b>. Learn it once and justify it with Coulomb\'s law each time.'] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Rank isoelectronic ions', problem: 'Rank N³⁻, Mg²⁺, F⁻ and Na⁺ from smallest to largest radius. Justify your answer.', steps: [
          { h: 'Count electrons', html: 'N³⁻: 7 + 3 = ' + MG.n('10') + '. Mg²⁺: 12 − 2 = ' + MG.n('10') + '. F⁻: 9 + 1 = ' + MG.n('10') + '. Na⁺: 11 − 1 = ' + MG.n('10') + '. All isoelectronic.' },
          { h: 'Count protons', html: 'Mg²⁺ ' + MG.g('12') + ', Na⁺ ' + MG.g('11') + ', F⁻ ' + MG.g('9') + ', N³⁻ ' + MG.g('7') + '.' },
          { h: 'Apply the rule', html: 'Same electrons, so more protons means a stronger pull and a smaller ion: ' + MG.f('Mg²⁺ < Na⁺ < F⁻ < N³⁻') + '.' },
          { h: 'Justify', html: 'All four ions have the same electron configuration (1s² 2s² 2p⁶), so the same shielding and energy levels. Mg²⁺ has the largest nuclear charge, so by Coulomb\'s law it attracts the electrons most strongly and has the smallest radius.' }
        ], answer: 'Mg²⁺ < Na⁺ < F⁻ < N³⁻ (72, 102, 133, 146 pm).' },
        { t: 'example', title: 'Atoms and ions together', problem: 'Rank Na, Na⁺, Mg and Mg²⁺ from smallest to largest.', steps: [
          { h: 'Atoms first', html: 'Na and Mg are in period 3. Mg has one more proton, so ' + MG.n('Mg < Na') + '.' },
          { h: 'Ions', html: 'Both lose their third shell. Na⁺ and Mg²⁺ are isoelectronic with neon: Mg²⁺ has more protons, so ' + MG.n('Mg²⁺ < Na⁺') + '.' },
          { h: 'Ions versus atoms', html: 'Each ion has only 2 energy levels, but each atom has 3, so both ions are smaller than both atoms.' },
          { h: 'Answer', html: MG.f('Mg²⁺ < Na⁺ < Mg < Na') + '.' }
        ], answer: 'Mg²⁺ < Na⁺ < Mg < Na (72, 102, 150, 180 pm).' },
        { t: 'example', title: 'Rank electronegativity', problem: 'Rank Mg, Cl, F and Si from lowest to highest electronegativity.', steps: [
          { h: 'Period 3 elements', html: 'Mg (group 2), Si (group 14) and Cl (group 17): electronegativity increases left to right, so ' + MG.n('Mg < Si < Cl') + '.' },
          { h: 'Place F', html: 'F is directly above Cl in group 17. Electronegativity decreases down a group, so ' + MG.n('Cl < F') + '.' },
          { h: 'Answer', html: MG.f('Mg < Si < Cl < F') + ' (1.31, 1.90, 3.16, 3.98).', why: 'Fewer energy levels and more protons mean the nucleus pulls bonding electrons the hardest.' }
        ], answer: 'Mg < Si < Cl < F.' }
      ] },
      { title: 'Practice', blocks: [
        { t: 'widget', title: 'Ion size explorer', desc: 'Choose a family of ions. Blue bars are cations and pink bars are anions. Under each ion you can see the number of protons.',
          build(root, MG) {
            const { h, ctl } = MG, out = h('div', { class: 'dg' }), info = h('div', { class: 'note' });
            const draw = (k) => { out.innerHTML = seriesSvg(k); info.innerHTML = SERIES[k][2] === 'iso' ? '<p><b>' + SERIES[k][0] + '.</b> The electron count is the same for every ion, so the only thing that changes is the number of protons. <b>More protons pull the same electrons in harder, so the radius shrinks</b> as the proton count goes up.</p>' : '<p><b>' + SERIES[k][0] + '.</b> Each step down the group adds an energy level, so the outer electrons are farther from the nucleus and the ion is larger.</p>'; };
            root.appendChild(ctl.row(ctl.select('Family', Object.keys(SERIES).map((k) => ({ v: k, t: SERIES[k][0] })), 'ne', (v) => draw(v)))); root.appendChild(out); root.appendChild(info); draw('ne');
          },
          states: [{ name: 'Ne series', set(r) { setSel(r, 'ne'); } }, { name: 'Ar series', set(r) { setSel(r, 'ar'); } }, { name: 'Kr series', set(r) { setSel(r, 'kr'); } }, { name: 'group 1', set(r) { setSel(r, 'g1'); } }, { name: 'halides', set(r) { setSel(r, 'g17'); } }] },
        { t: 'check', q: 'Which is larger, Cl or Cl⁻?', choices: ['Cl, because it has more electrons', 'Cl⁻, because the same number of protons holds more electrons that repel each other', 'They are the same size', 'Cl, because it has more protons'], answer: 1, why: 'Cl⁻ has 18 electrons and 17 protons. The extra electron adds repulsion and the nucleus pulls each electron less strongly, so the ion is larger.', explain: ['Cl has fewer electrons (17), not more.', null, 'Adding an electron changes the radius.', 'Both have 17 protons.'] },
        { t: 'check', q: 'Which list ranks Rb⁺, Br⁻, Se²⁻ and Sr²⁺ from smallest to largest?', choices: ['Sr²⁺ < Rb⁺ < Br⁻ < Se²⁻', 'Se²⁻ < Br⁻ < Rb⁺ < Sr²⁺', 'Rb⁺ < Sr²⁺ < Se²⁻ < Br⁻', 'Br⁻ < Se²⁻ < Sr²⁺ < Rb⁺'], answer: 0, why: 'All have 36 electrons (isoelectronic with Kr). The proton counts are Sr 38, Rb 37, Br 35, Se 34, so the radius grows as protons decrease.' },
        { t: 'check', q: 'Which element has the highest electronegativity?', choices: ['Cesium', 'Selenium', 'Chlorine', 'Calcium'], answer: 2, why: 'Chlorine is far up and to the right. Electronegativity increases across a period and decreases down a group.' },
        { t: 'drill', title: 'Largest or smallest isoelectronic ion', make: ionDrill },
        { t: 'drill', title: 'Highest electronegativity', make: enDrill }
      ] }
    ]
  };
  const TOPICS = [T1,T2,T3,T4,T5,T6,T7,T8];

  MG.registerUnit({
    id: 'u3', num: 3, short: 'Electrons', title: 'Electrons and the Periodic Table', color: '#7a4fb0',
    tagline: 'Where the electrons are decides how atoms behave, and the periodic trends are Coulomb\'s law in action.',
    skills: [
      'Draw Bohr models (nucleus with protons, shells of 2, 8, 8 ...) and count valence electrons',
      'Explain how an electron falling to a lower energy level emits light',
      'Write full and condensed electron configurations for elements 1 to 56, including the Cr and Cu exceptions',
      'Draw orbital diagrams using the aufbau principle, Hund\'s rule and the Pauli exclusion principle, and count unpaired electrons',
      'Write configurations of cations and anions and identify isoelectronic species',
      'Use Coulomb\'s law, effective nuclear charge and shielding to justify periodic trends',
      'Rank atoms and ions by radius, ionization energy and electronegativity, with a full justification',
      'Use successive ionization energies to find the number of valence electrons and identify an element'
    ],
    topics: TOPICS
  });
})();
