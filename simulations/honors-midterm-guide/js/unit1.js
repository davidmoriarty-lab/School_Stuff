/* unit1.js: Unit 1, Measurement, significant figures and dimensional analysis. */
(function () {
  'use strict';
  const { sci, g, f, k, n, cx, frac, eq, h, ctl } = MG;
  const C = MG.chem, SC = SV.C;
  const SUPCH = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  const cm3 = 'cm<sup>3</sup>';

  /* ---------------- number tools (our own, so every rule can be shown) ---------------- */
  /* Read a number the way a student writes it: 0.0250, 2400., 1.50e5, 1.5 x 10^5, 1.5 × 10⁵.
     Returns the digits with a verdict for each: significant or not, and the rule that decides it. */
  function analyze(str) {
    let s = String(str).trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '');
    s = s.replace(/10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/, (m, a) => '10^' + a.split('').map((c) => SUPCH[c]).join(''));
    const m = /^([+-]?)(\d*\.?\d*)(?:e([+-]?\d+)|[x×*]10\^?\(?([+-]?\d+)\)?)?$/i.exec(s);
    if (!s) return { ok: false, msg: 'Type a number, for example 0.00250 or 2400. or 1.50e5.' };
    if (!m || !/\d/.test(m[2])) return { ok: false, msg: 'That is not a number I can read. Try something like 0.00250, 2400., or 1.50e5 (for 1.50 × 10<sup>5</sup>).' };
    const mant = m[2], expStr = m[3] !== undefined ? m[3] : m[4], isSci = expStr !== undefined, exp = isSci ? parseInt(expStr, 10) : 0;
    if ((mant.match(/\./g) || []).length > 1) return { ok: false, msg: 'A number can only have one decimal point.' };
    const hasDot = mant.indexOf('.') >= 0, chars = mant.split('');
    const digitIdx = []; chars.forEach((c, i) => { if (c !== '.') digitIdx.push(i); });
    const nz = digitIdx.filter((i) => chars[i] !== '0');
    if (!nz.length) return { ok: true, zero: true, digits: chars.map((c) => (c === '.' ? { dot: true, ch: '.' } : { ch: c, sig: false, rule: 'zero' })), count: 0, dp: 0, exp, sci: isSci, val: 0, neg: false, hasDot };
    const first = nz[0], last = nz[nz.length - 1];
    const digits = chars.map((c, i) => {
      if (c === '.') return { dot: true, ch: '.' };
      if (c !== '0') return { ch: c, sig: true, rule: 'nonzero' };
      if (i < first) return { ch: c, sig: false, rule: 'leading' };
      if (i < last) return { ch: c, sig: true, rule: 'captive' };
      if (isSci) return { ch: c, sig: true, rule: 'sci' };
      return hasDot ? { ch: c, sig: true, rule: 'trailing-dot' } : { ch: c, sig: false, rule: 'trailing-nodot' };
    });
    const count = digits.filter((d) => d.sig).length;
    const frac = hasDot ? chars.length - 1 - mant.indexOf('.') : 0;
    const tz = (!hasDot && !isSci) ? digits.filter((d) => d.rule === 'trailing-nodot').length : 0;
    return { ok: true, digits, count, dp: frac - exp - tz, exp, sci: isSci, hasDot, neg: m[1] === '-', val: (m[1] === '-' ? -1 : 1) * parseFloat(mant) * Math.pow(10, exp) };
  }
  const sfOf = (s) => analyze(s).count;
  const RULES = {
    nonzero: 'Nonzero digits always count.',
    captive: 'A zero between nonzero digits (a "captive" zero) counts.',
    leading: 'Leading zeros are only place holders. They never count.',
    'trailing-dot': 'A trailing zero counts when the number has a decimal point.',
    'trailing-nodot': 'A trailing zero in a number with no decimal point does not count (it only holds the place).',
    sci: 'In scientific notation every digit of the coefficient counts, zeros included.',
    zero: 'Zeros alone carry no information about precision.'
  };
  const rnd = (x, nsf) => (x < 0 ? -C.roundSig(-x, nsf) : C.roundSig(x, nsf));
  const rndDp = (x, dp) => (x < 0 ? -C.roundDp(-x, dp) : C.roundDp(x, dp));
  const show = (x, nsf) => (x === 0 ? '0' : MG.fmt(rnd(x, nsf), nsf).replace(/^-/, '−'));   // html, sig figs kept
  function showDp(x, dp) {
    const r = rndDp(x, dp);
    if (dp >= 0) return r.toFixed(dp).replace(/^-(0(\.0*)?)$/, '$1').replace(/^-/, '−');
    const e = r === 0 ? 0 : Math.floor(Math.log10(Math.abs(r))), s = e + 1 + dp;
    return s >= 1 ? MG.fmt(r, s) : String(r);
  }
  const raw = (x) => (x !== 0 && (Math.abs(x) >= 1e9 || Math.abs(x) < 1e-5)) ? x.toExponential(6) : String(+x.toPrecision(10));
  /* is x a rounding tie to nsf sig figs? (so the drills never ask a question whose answer depends on tie rules) */
  const isTie = (x, nsf) => { if (!x) return false; const e = Math.floor(Math.log10(Math.abs(x))), y = Math.abs(x) / Math.pow(10, e - nsf + 1); return Math.abs(y - Math.floor(y) - 0.5) < 1e-6; };
  const isTieDp = (x, dp) => { const y = Math.abs(x) * Math.pow(10, dp); return Math.abs(y - Math.floor(y) - 0.5) < 1e-6; };
  const plain = (x, dp) => (+x).toFixed(dp);

  MG.addStyle(`
  .u1-digs { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 4px; margin: .5rem 0 .3rem; }
  .u1-d { display: flex; flex-direction: column; align-items: center; min-width: 2.1rem; padding: .3rem .25rem .2rem; border-radius: 9px; border: 2px dashed var(--line); background: var(--panel2); color: var(--muted); }
  .u1-d b { font: 700 1.5rem/1.1 ui-monospace, Menlo, Consolas, monospace; } .u1-d i { font-style: normal; font-size: .8rem; font-weight: 700; }
  .u1-d.sig { border: 2px solid var(--f); background: var(--f-bg); color: var(--f-t); }
  .u1-dot { font: 700 1.6rem/1 ui-monospace, monospace; padding: 0 .05rem 1.1rem; color: var(--ink2); }
  .u1-x { font: 700 1.3rem/1 system-ui, sans-serif; align-self: center; padding-left: .4rem; }
  .u1-big { font-size: 1.15rem; font-weight: 700; margin: .2rem 0; }
  .u1-chain { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .5rem; margin: .5rem 0; font-size: 1.05rem; }
  .u1-chain .op { font-weight: 700; color: var(--ink2); }
  .u1-est { border-bottom: 3px double var(--n); color: var(--n-t); font-weight: 800; }
  .u1-cert { color: var(--g-t); font-weight: 700; }
  .u1-mini { width: 100%; border-collapse: collapse; margin: .4rem 0; font-size: .92rem; } .u1-mini td, .u1-mini th { border: 1px solid var(--line); padding: .25rem .5rem; text-align: left; } .u1-mini th { background: var(--panel2); }
  .u1-hl { background: var(--k-bg); font-weight: 700; }
  `);

  /* a text box with a label, used by several widgets */
  function textInput(label, value, onInput, width) {
    const i = h('input', { type: 'text', class: 'numin', value, 'aria-label': label, autocomplete: 'off', spellcheck: 'false' });
    i.style.width = width || '10rem'; i.addEventListener('input', () => onInput(i.value));
    const el = h('label', { class: 'ctl' }, h('span', { class: 'lab', html: label }), i); el.input = i; return el;
  }
  function checkbox(label, onChange) {
    const i = h('input', { type: 'checkbox' }); i.addEventListener('change', () => onChange(i.checked));
    const el = h('label', { class: 'ctl', style: 'flex-direction:row;align-items:center;gap:.4rem' }, i, h('span', { html: label })); el.input = i; return el;
  }
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));

  /* ======================= DIAGRAMS ======================= */

  /* 1. digits colored by whether they count */
  function dgDigits() {
    const rows = [
      { t: '0.004050', note: 'leading zeros out; captive and trailing 0 in', c: 4 },
      { t: '1002', note: 'the captive zeros sit between nonzero digits', c: 4 },
      { t: '2400', note: 'no decimal point: trailing zeros are out', c: 2 },
      { t: '2400.', note: 'decimal point present: every digit counts', c: 4 },
      { t: '0.0090', note: 'leading zeros out; trailing 0 counts', c: 2 },
      { t: '2.400', tail: '× 10^{3}', note: 'sci. notation: the whole coefficient counts', c: 4 }
    ];
    const W = 700, rh = 44, b = SV.make(W, 62 + rows.length * rh, { title: 'Which digits are significant', desc: 'Rows of numbers. Digits that count are filled and drawn with a solid outline; digits that do not count are dashed and grey.' });
    b.rect(24, 12, 20, 20, { fill: 'var(--f-bg)', stroke: SC.f, sw: 2, rx: 5 });
    b.text(52, 28, 'counts (significant)', { size: 13, anchor: 'start' });
    b.rect(216, 12, 20, 20, { fill: SC.panel2, stroke: SC.muted, sw: 1.5, rx: 5, dash: '4 3' });
    b.text(244, 28, 'does not count', { size: 13, anchor: 'start' });
    rows.forEach((r, i) => {
      const y = 50 + i * rh; let x = 24; const a = analyze(r.tail ? r.t + 'e3' : r.t);
      a.digits.forEach((d) => {
        if (d.dot) { b.text(x + 5, y + 26, '.', { size: 20, weight: 700 }); x += 12; return; }
        b.rect(x, y, 26, 32, { fill: d.sig ? 'var(--f-bg)' : SC.panel2, stroke: d.sig ? SC.f : SC.muted, sw: d.sig ? 2 : 1.5, rx: 5, dash: d.sig ? undefined : '4 3' });
        b.text(x + 13, y + 22, d.ch, { size: 18, weight: 700, fill: d.sig ? SC.ink : SC.muted });
        x += 30;
      });
      if (r.tail) b.text(x + 4, y + 22, r.tail, { size: 18, weight: 700, anchor: 'start' });
      b.text(268, y + 22, r.c + ' sig figs', { size: 15, weight: 700, anchor: 'start', ok: undefined });
      b.text(372, y + 22, r.note, { size: 13, anchor: 'start', fill: SC.muted });
    });
    return b.html();
  }

  /* 2. the two-way decision */
  function dgFlow() {
    const b = SV.make(690, 262, { title: 'Counting significant figures decision', desc: 'Ask whether the number has a decimal point, then count from the first nonzero digit.' });
    b.box(195, 12, 300, 46, 'Does the number have a\ndecimal point?', { size: 15, fill: 'var(--k-bg)', stroke: SC.k });
    b.line(265, 58, 175, 112, { arrow: 'end', stroke: SC.f, sw: 2 });
    b.line(425, 58, 515, 112, { arrow: 'end', stroke: SC.n, sw: 2 });
    b.text(190, 90, 'YES', { size: 14, weight: 700, anchor: 'end', fill: SC.f });
    b.text(500, 90, 'NO', { size: 14, weight: 700, anchor: 'start', fill: SC.n });
    b.box(15, 112, 320, 74, 'Start at the FIRST NONZERO digit\nand count every digit to the end.\nTrailing zeros DO count.', { size: 14, fill: 'var(--f-bg)', stroke: SC.f, weight: 500 });
    b.box(355, 112, 320, 74, 'Start at the FIRST nonzero digit and\nstop at the LAST nonzero digit.\nTrailing zeros do NOT count.', { size: 14, fill: 'var(--n-bg)', stroke: SC.n, weight: 500 });
    b.box(15, 204, 660, 44, 'Always: leading zeros never count; captive zeros always count; exact numbers are infinite.', { size: 13, fill: SC.panel2, weight: 500 });
    return b.html();
  }

  /* 3. rounding on a number line */
  function dgRoundLine() {
    const b = SV.make(660, 150, { title: 'Rounding on a number line', desc: 'The value 2.3468 sits between 2.34 and 2.35, past the halfway mark 2.345, so it rounds up to 2.35.' });
    const x0 = 70, x1 = 590, y = 96, xs = (v) => x0 + (v - 2.34) / 0.01 * (x1 - x0);
    b.line(40, y, 620, y, { stroke: SC.ink, sw: 2 });
    [[2.34, '2.34'], [2.345, '2.345'], [2.35, '2.35']].forEach(([v, lab]) => { b.line(xs(v), y - 9, xs(v), y + 9, { sw: 2 }); b.text(xs(v), y + 28, lab, { size: 14, weight: 700 }); });
    b.text(xs(2.345), 18, 'halfway: 5 or more rounds up', { size: 13, weight: 700, fill: SC.k });
    b.text((x0 + xs(2.345)) / 2, 40, 'closer to 2.34: round DOWN', { size: 13, fill: SC.muted });
    b.text((x1 + xs(2.345)) / 2, 40, 'closer to 2.35: round UP', { size: 13, fill: SC.muted });
    b.text(xs(2.3468), 62, 'value to round: 2.3468', { size: 13, weight: 700, fill: SC.n });
    b.circle(xs(2.3468), 76, 6, { fill: SC.n, stroke: SC.n });
    return b.html();
  }

  /* 4. adding in columns: the shortest decimal part limits the answer */
  function dgColumn() {
    const b = SV.make(660, 214, { title: 'Adding in columns', desc: '12.11 plus 18.0 plus 1.013 lines up by the decimal point. 18.0 stops at the tenths column, so the answer stops there: 31.1.' });
    const xd = 190, pitch = 30, xo = 46;
    const cell = (str, y, op) => {
      const lp = str.indexOf('.');
      str.split('').forEach((c, j) => b.text(xd + (j - lp) * pitch, y, c, { size: 24, weight: 600, fill: j > lp + 1 ? SC.muted : SC.ink }));
      if (op) b.text(xo, y, op, { size: 24, weight: 600 });
    };
    cell('12.11', 54); cell('18.0', 92); cell('1.013', 130, '+');
    b.line(xo - 14, 144, xd + 4 * pitch, 144, { sw: 2 });
    cell('31.123', 178, '=');
    b.rect(xd + pitch - 14, 26, 28, 110, { stroke: SC.k, sw: 2.5, rx: 6 });
    b.rect(xd + pitch - 14, 152, 28, 40, { stroke: SC.k, sw: 2.5, rx: 6 });
    b.text(xd + pitch, 17, 'tenths', { size: 13, weight: 700, fill: SC.k });
    b.text(345, 54, '2 decimal places', { size: 14, anchor: 'start' });
    b.text(345, 92, '1 decimal place (fewest: it limits)', { size: 14, anchor: 'start', weight: 700, fill: SC.k });
    b.text(345, 130, '3 decimal places', { size: 14, anchor: 'start' });
    b.text(345, 178, 'calculator 31.123, so write 31.1', { size: 14, anchor: 'start', weight: 700, fill: SC.f });
    return b.html();
  }

  /* 5. the metric staircase (steps of 10) */
  function dgStair() {
    const names = [['kilo', 'k'], ['hecto', 'h'], ['deka', 'da'], ['BASE', 'm, g, L'], ['deci', 'd'], ['centi', 'c'], ['milli', 'm']];
    const b = SV.make(680, 292, { title: 'Metric staircase', desc: 'Seven steps from kilo down to milli. Each step down is a factor of ten, a smaller unit, and a bigger number.' });
    const bw = 84, st = 92, bh = 50, dy = 24;
    names.forEach((nm, i) => {
      const x = 14 + i * st, y = 46 + i * dy, base = i === 3;
      b.rect(x, y, bw, bh, { fill: base ? 'var(--k-bg)' : SC.panel2, stroke: base ? SC.k : SC.ink, sw: base ? 2.5 : 1.5, rx: 7 });
      b.text(x + bw / 2, y + 20, nm[0], { size: 15, weight: 700 });
      b.text(x + bw / 2, y + 40, nm[1], { size: 13, fill: SC.muted });
    });
    b.line(36, 18, 600, 162, { stroke: SC.f, sw: 2, arrow: 'end' });
    b.text(14, 168, 'DOWN the stairs = smaller unit:', { size: 13, anchor: 'start', weight: 700, fill: SC.f });
    b.text(14, 186, 'bigger number, point moves RIGHT.', { size: 13, anchor: 'start', fill: SC.f });
    b.text(14, 214, 'UP the stairs = bigger unit:', { size: 13, anchor: 'start', weight: 700, fill: SC.n });
    b.text(14, 232, 'smaller number, point moves LEFT.', { size: 13, anchor: 'start', fill: SC.n });
    b.text(14, 262, 'Each step is one place (×10 or ÷10).', { size: 13, anchor: 'start', fill: SC.muted });
    return b.html();
  }

  /* 6. a conversion chain with units cancelling */
  function dgChain() {
    const b = SV.make(690, 206, { title: 'A conversion chain', desc: 'The given quantity 30.0 mi per hr is multiplied by two conversion factors. Miles cancel, then hours cancel, leaving feet per second.' });
    const y = 14, hh = 72;
    const fb = (x, w, top, bot, fill, stroke) => {
      b.rect(x, y, w, hh, { fill, stroke, sw: 2, rx: 8 });
      b.text(x + w / 2, y + 27, top, { size: 17, weight: 700 }); b.line(x + 12, y + 37, x + w - 12, y + 37, { sw: 1.6 }); b.text(x + w / 2, y + 62, bot, { size: 17, weight: 700 });
    };
    fb(10, 128, '30.0 mi', 'hr', 'var(--g-bg)', SC.g);
    b.text(160, y + 46, '×', { size: 24, weight: 700 });
    fb(182, 128, '5280 ft', '1 mi', 'var(--k-bg)', SC.k);
    b.text(332, y + 46, '×', { size: 24, weight: 700 });
    fb(354, 128, '1 hr', '3600 s', 'var(--k-bg)', SC.k);
    b.text(504, y + 46, '=', { size: 24, weight: 700 });
    fb(526, 150, '44.0 ft', 's', 'var(--f-bg)', SC.f);
    b.text(10, 124, 'mi: on top in the given, on the bottom of factor 1, so it cancels.', { size: 14, anchor: 'start' });
    b.text(10, 148, 'hr: on the bottom in the given, on top of factor 2, so it cancels.', { size: 14, anchor: 'start' });
    b.text(10, 172, 'Left over: ft on top and s on the bottom, so the answer is in ft/s.', { size: 14, anchor: 'start', weight: 700, fill: SC.f });
    b.text(10, 196, 'Each factor equals 1 (5280 ft = 1 mi, 1 hr = 3600 s), so the value is unchanged.', { size: 13, anchor: 'start', fill: SC.muted });
    return b.html();
  }

  /* 7. why cubing: a cube 1 inch on each side is 2.54 cm on each side */
  function dgCube() {
    const b = SV.make(660, 280, { title: 'Why a volume factor is cubed', desc: 'A cube 1 inch on each edge is also 2.54 cm on each edge, so its volume is 2.54 cubed = 16.4 cubic centimeters.' });
    const x = 70, y = 40, s = 110, d = 44;
    b.group(() => {
      b.poly([[x, y + d], [x + s, y + d], [x + s, y + d + s], [x, y + d + s]], { close: true, fill: 'var(--f-bg)', stroke: SC.f, sw: 2 });
      b.poly([[x, y + d], [x + d, y], [x + s + d, y], [x + s, y + d]], { close: true, fill: 'var(--panel2)', stroke: SC.f, sw: 2 });
      b.poly([[x + s, y + d], [x + s + d, y], [x + s + d, y + s], [x + s, y + d + s]], { close: true, fill: 'var(--k-bg)', stroke: SC.f, sw: 2 });
    }, { ok: 'shape' });
    b.text(x + (s + d) / 2, y + d + s + 28, 'each edge: 1 in = 2.54 cm', { size: 14, weight: 700 });
    b.text(330, 80, 'One edge:  1 in = 2.54 cm', { size: 15, anchor: 'start' });
    b.text(330, 114, 'Volume = edge × edge × edge', { size: 15, anchor: 'start' });
    b.text(330, 148, '1 in^{3} = (2.54 cm)^{3} = 16.4 cm^{3}', { size: 15, anchor: 'start', weight: 700, fill: SC.f });
    b.text(330, 182, 'So cube the number AND the unit:', { size: 15, anchor: 'start' });
    b.text(330, 212, '(1 in)^{3} / (2.54 cm)^{3}  =  1 in^{3} / 16.4 cm^{3}', { size: 15, anchor: 'start', fill: SC.k, weight: 700 });
    return b.html();
  }

  /* 8-9. measuring instruments */
  const SCALES = {
    cyl: { name: 'Graduated cylinder', unit: 'mL', mark: '1 mL', place: 0.1, dp: 1, min: 1, max: 24, step: 0.1, v: 14.3 },
    ruler: { name: 'Ruler', unit: 'cm', mark: '1 mm (0.1 cm)', place: 0.01, dp: 2, min: 0.5, max: 9.9, step: 0.01, v: 6.35 },
    therm: { name: 'Thermometer', unit: '°C', mark: '1 °C', place: 0.1, dp: 1, min: 16, max: 34, step: 0.1, v: 23.6 },
    buret: { name: 'Buret', unit: 'mL', mark: '0.1 mL', place: 0.01, dp: 2, min: 10.2, max: 14.8, step: 0.01, v: 12.37 }
  };
  /* draws one instrument with the reading v; returns the builder and the y (or x) of the reading */
  function scaleBuilder(kind, v, o) {
    o = o || {};
    const x0 = o.x0 !== undefined ? o.x0 : 120, W = o.w || 640, H = o.h || (kind === 'ruler' ? 176 : 310);
    const b = SV.make(W, H, { title: o.title || SCALES[kind].name, desc: o.desc || 'A measuring instrument showing a reading.' });
    let ly = 0;
    if (kind === 'cyl') {
      const y = (u) => 290 - u * 10; ly = y(v);
      b.rect(x0, 30, 60, 260, { stroke: SC.ink, sw: 2, rx: 4 });
      b.path('M' + (x0 + 3) + ' ' + (ly - 5) + ' Q' + (x0 + 30) + ' ' + (ly + 5) + ' ' + (x0 + 57) + ' ' + (ly - 5) + ' L' + (x0 + 57) + ' 287 L' + (x0 + 3) + ' 287 Z', { fill: 'var(--g-bg)', stroke: SC.g, sw: 1.5 });
      for (let u = 0; u <= 25; u++) { const major = u % 5 === 0; b.line(x0 + 60, y(u), x0 + 60 + (major ? 18 : 10), y(u), { sw: major ? 1.8 : 1 }); if (major) b.text(x0 + 84, y(u) + 5, String(u), { size: 13, anchor: 'start' }); }
    } else if (kind === 'buret') {
      const y = (u) => 30 + (u - 10) * 50; ly = y(v);
      b.rect(x0, 20, 40, 272, { stroke: SC.ink, sw: 2, rx: 4 });
      b.path('M' + (x0 + 3) + ' 23 L' + (x0 + 3) + ' ' + (ly - 4) + ' Q' + (x0 + 20) + ' ' + (ly + 4) + ' ' + (x0 + 37) + ' ' + (ly - 4) + ' L' + (x0 + 37) + ' 23 Z', { fill: 'var(--g-bg)', stroke: SC.g, sw: 1.5 });
      for (let i = 0; i <= 50; i++) { const u = 10 + i / 10, major = i % 10 === 0, half = i % 5 === 0; b.line(x0 + 40, y(u), x0 + 40 + (major ? 20 : half ? 14 : 8), y(u), { sw: major ? 1.8 : 1 }); if (major) b.text(x0 + 66, y(u) + 5, String(u), { size: 13, anchor: 'start' }); }
    } else if (kind === 'therm') {
      const y = (u) => 270 - (u - 15) * 12; ly = y(v);
      b.rect(x0, 20, 24, 270, { stroke: SC.ink, sw: 2, rx: 6 });
      b.rect(x0 + 6, ly, 12, 284 - ly, { fill: SC.p, stroke: SC.p, sw: 1 });
      for (let u = 15; u <= 35; u++) { const major = u % 5 === 0; b.line(x0 + 24, y(u), x0 + 24 + (major ? 18 : 9), y(u), { sw: major ? 1.8 : 1 }); if (major) b.text(x0 + 50, y(u) + 5, String(u), { size: 13, anchor: 'start' }); }
    } else {   // ruler, horizontal: zero mark at x = 60, 50 px per cm
      const px = 50, x = (u) => 60 + u * px; ly = x(v);
      b.rect(40, 100, 540, 56, { fill: 'var(--k-bg)', stroke: SC.ink, sw: 2, rx: 4 });
      for (let i = 0; i <= 100; i++) { const major = i % 10 === 0, half = i % 5 === 0; b.line(x(i / 10), 100, x(i / 10), 100 + (major ? 24 : half ? 17 : 10), { sw: major ? 1.8 : 1 }); if (major) b.text(x(i / 10), 144, String(i / 10), { size: 14, weight: 600 }); }
      b.text(606, 132, 'cm', { size: 13, fill: SC.muted });
      b.rect(60, 40, v * px, 30, { fill: 'var(--g-bg)', stroke: SC.g, sw: 2 });
      b.line(ly, 70, ly, 100, { stroke: SC.n, sw: 1.5, dash: '4 3' });
    }
    return { b, ly };
  }
  function dgCylinder() {
    const x0 = 250, r = scaleBuilder('cyl', 14.3, { x0, w: 660, h: 310, title: 'Reading a graduated cylinder', desc: 'The bottom of the meniscus sits three tenths of the way between the 14 and 15 mL marks, so the reading is 14.3 mL.' });
    const b = r.b, ly = r.ly;
    b.line(20, ly, x0 - 2, ly, { arrow: 'end', stroke: SC.n, sw: 2 });
    b.text(20, ly - 12, 'Eye level, straight across', { size: 13, anchor: 'start', fill: SC.n, weight: 700 });
    b.text(20, ly + 24, 'Read the BOTTOM of the meniscus', { size: 13, anchor: 'start' });
    b.text(420, 70, 'Marks every 1 mL', { size: 14, anchor: 'start', weight: 700 });
    b.text(420, 100, 'Last mark passed: 14 mL (certain)', { size: 14, anchor: 'start' });
    b.text(420, 130, 'Estimate between marks: 0.3', { size: 14, anchor: 'start', fill: SC.n });
    b.text(420, 168, 'Reading: 14.3 mL', { size: 16, anchor: 'start', weight: 700, fill: SC.f });
    b.text(420, 192, '3 sig figs: 1, 4 certain; 3 estimated', { size: 13, anchor: 'start', fill: SC.muted });
    return b.html();
  }
  function dgRuler() {
    const b = SV.make(660, 280, { title: 'Reading a ruler', desc: 'Three bars measured against a ruler marked in millimeters: 5.64 cm, 3.85 cm and 2.30 cm. Each is recorded to hundredths of a centimeter.' });
    const px = 90, X = (u) => 40 + u * px;
    b.text(10, 22, 'Smallest mark = 1 mm = 0.1 cm, so record to 0.01 cm (one estimated digit).', { size: 14, anchor: 'start', weight: 700 });
    [[5.64, 'A: 5.64 cm', 48], [3.85, 'B: 3.85 cm', 90], [2.30, 'C: 2.30 cm', 132]].forEach(([L, lab, y]) => {
      b.rect(X(0), y, L * px, 28, { fill: 'var(--g-bg)', stroke: SC.g, sw: 2 });
      b.text(X(L) - 10, y + 19, lab, { size: 14, anchor: 'end', weight: 700 });
      b.line(X(L), y + 28, X(L), 176, { stroke: SC.n, sw: 1.5, dash: '4 3' });
    });
    b.rect(X(0) - 20, 176, 6 * px + 40, 56, { fill: 'var(--k-bg)', stroke: SC.ink, sw: 2, rx: 4 });
    for (let i = 0; i <= 60; i++) { const major = i % 10 === 0, half = i % 5 === 0; b.line(X(i / 10), 176, X(i / 10), 176 + (major ? 24 : half ? 17 : 10), { sw: major ? 1.8 : 1 }); if (major) b.text(X(i / 10), 224, String(i / 10), { size: 14, weight: 600 }); }
    b.text(X(6) + 14, 252, 'cm', { size: 13, fill: SC.muted });
    b.text(10, 268, 'C ends exactly on the 2.3 mark: its estimated digit is 0, and it is still written (2.30).', { size: 13, anchor: 'start', fill: SC.muted });
    return b.html();
  }

  /* 10. accuracy and precision targets */
  function dgTargets() {
    const b = SV.make(660, 232, { title: 'Accuracy and precision targets', desc: 'Four targets: accurate and precise, precise but not accurate, accurate on average but not precise, neither.' });
    const cs = [78, 238, 398, 558], cy = 82, rr = [62, 44, 26, 8];
    const dots = [
      [[-6, -3], [4, -7], [7, 4], [-3, 8], [0, 0]],
      [[26, 24], [34, 30], [31, 38], [40, 26], [36, 34]],
      [[-34, -8], [30, -28], [-6, 36], [26, 20], [-14, -34]],
      [[-40, 30], [38, 10], [-12, -36], [30, -40], [14, 44]]
    ];
    const labs = [['Accurate', 'and precise'], ['Precise,', 'not accurate'], ['Accurate on average,', 'not precise'], ['Neither accurate', 'nor precise']];
    cs.forEach((cx0, i) => {
      b.group(() => {
        rr.forEach((r, j) => b.circle(cx0, cy, r, { fill: j % 2 ? 'none' : SC.panel2, stroke: SC.muted, sw: 1.2 }));
        dots[i].forEach((d) => b.circle(cx0 + d[0], cy + d[1], 4.5, { fill: SC.n, stroke: SC.ink, sw: 1 }));
      }, { ok: 'shape' });
      b.text(cx0, 184, labs[i][0], { size: 14, weight: 700 });
      b.text(cx0, 204, labs[i][1], { size: 14, weight: 700 });
    });
    return b.html();
  }

  /* prefix ladder used in the metric widget */
  const PREFIXES = [['giga', 'G', 9], ['mega', 'M', 6], ['kilo', 'k', 3], ['hecto', 'h', 2], ['deka', 'da', 1], ['(base)', '', 0], ['deci', 'd', -1], ['centi', 'c', -2], ['milli', 'm', -3], ['micro', 'µ', -6], ['nano', 'n', -9], ['pico', 'p', -12]];
  function dgLadder(from, to) {
    const b = SV.make(660, 128, { title: 'Prefix ladder', desc: 'The twelve metric prefixes in order with the start and end prefixes highlighted.' });
    PREFIXES.forEach((p, i) => {
      const x = 8 + i * 54, isF = i === from, isT = i === to;
      b.rect(x, 44, 50, 44, { fill: isF ? 'var(--g-bg)' : isT ? 'var(--f-bg)' : SC.panel2, stroke: isF ? SC.g : isT ? SC.f : SC.ink, sw: isF || isT ? 2.5 : 1.2, rx: 6 });
      b.text(x + 25, 62, p[1] || '—', { size: 15, weight: 700 });
      b.text(x + 25, 80, '10^{' + p[2] + '}', { size: 12, fill: SC.muted });
      b.text(x + 25, 108, p[0], { size: 12, fill: SC.muted });
    });
    if (from !== to) {
      const xa = 8 + from * 54 + 25, xb = 8 + to * 54 + 25, st = Math.abs(from - to);
      b.line(xa, 30, xb, 30, { arrow: 'end', stroke: SC.k, sw: 2.5 });
      b.text((xa + xb) / 2, 20, st + (st === 1 ? ' name step' : ' name steps'), { size: 13, weight: 700, fill: SC.k });
    }
    return b.html();
  }

  /* ======================= WIDGETS ======================= */
  const minus = (s) => String(s).replace(/-/g, '−');
  const setText = (el, v) => { el.value = v; fire(el, 'input'); };

  /* W1: type a number, see each digit judged */
  function wSig(root) {
    let val = '0.004050', exact = false;
    const out = h('div', { 'aria-live': 'polite' });
    const draw = () => {
      const a = analyze(val);
      if (!a.ok) { out.innerHTML = '<p class="note">' + a.msg + '</p>'; return; }
      if (a.zero) { out.innerHTML = '<p class="note">A number made only of zeros is a special case. Type a number that has at least one nonzero digit.</p>'; return; }
      let html = '<div class="u1-digs">' + a.digits.map((d) => (d.dot ? '<span class="u1-dot">.</span>' : '<span class="u1-d ' + (exact || d.sig ? 'sig' : '') + '"><b>' + d.ch + '</b><i>' + (exact || d.sig ? '✓' : '✗') + '</i></span>')).join('') +
        (a.sci ? '<span class="u1-x">× 10<sup>' + minus(a.exp) + '</sup></span>' : '') + '</div>';
      if (exact) html += '<p class="u1-big">Exact number: infinitely many significant figures. It never limits an answer.</p>';
      else {
        html += '<p class="u1-big">' + a.count + ' significant figure' + (a.count === 1 ? '' : 's') + '</p>';
        const grp = {}; a.digits.forEach((d) => { if (!d.dot) (grp[d.rule] = grp[d.rule] || []).push(d.ch); });
        html += '<ul>' + Object.keys(grp).map((r) => '<li><b>' + grp[r].join(' ') + '</b>: ' + RULES[r] + '</li>').join('') + '</ul>';
        if (grp['trailing-nodot']) html += '<p class="note"><b>Ambiguous zeros.</b> To show that those zeros count, add a decimal point at the end or use scientific notation (' + sci(a.digits.filter((d) => d.sig && !d.dot).map((d) => d.ch).join('').replace(/^(\d)/, '$1.'), '?').replace(' × 10<sup>?</sup>', '') + '… × 10<sup>n</sup>).</p>';
      }
      out.innerHTML = html;
    };
    const inp = textInput('Type a measured number (or 1.50e5 for 1.50 × 10⁵)', val, (v) => { val = v; draw(); }, '14rem');
    const chips = h('div', { class: 'ctlrow' }, ...['0.00250', '2400', '2400.', '100.0', '3.0070', '6.0e-4', '0.0300'].map((s) => ctl.button(s, () => setText(inp.input, s), 'small')));
    root.appendChild(ctl.row(inp, checkbox('Treat as an exact number (a count or a definition)', (c) => { exact = c; draw(); })));
    root.appendChild(chips); root.appendChild(out); draw();
    root.__set = (s, ex) => { setText(inp.input, s); };
  }

  /* W2: two-number calculation with the rule that applied */
  const PLACE = { '-3': 'thousands', '-2': 'hundreds', '-1': 'tens', 0: 'ones', 1: 'tenths', 2: 'hundredths', 3: 'thousandths', 4: 'ten-thousandths', 5: 'hundred-thousandths' };
  const placeName = (dp) => (PLACE[dp] || '10^' + (-dp) + ' place') + ' place';
  function calcDo(aS, bS, op, bEx) {
    const A = analyze(aS), B = analyze(bS);
    if (!A.ok) return { err: 'First number: ' + A.msg };
    if (!B.ok) return { err: 'Second number: ' + B.msg };
    if (A.zero || B.zero) return { err: 'Use numbers that each have at least one nonzero digit.' };
    if (op === 'div' && B.val === 0) return { err: 'Cannot divide by zero.' };
    const a = A.val, b = B.val, mult = op === 'mul' || op === 'div';
    const r = op === 'mul' ? a * b : op === 'div' ? a / b : op === 'add' ? a + b : a - b;
    const res = { A, B, r, mult, bEx };
    if (mult) {
      res.lim = bEx ? A.count : Math.min(A.count, B.count);
      res.who = bEx ? 'A' : (A.count < B.count ? 'A' : B.count < A.count ? 'B' : 'both');
      res.ans = show(r, res.lim);
    } else {
      res.lim = bEx ? A.dp : Math.min(A.dp, B.dp);
      res.who = bEx ? 'A' : (A.dp < B.dp ? 'A' : B.dp < A.dp ? 'B' : 'both');
      res.ans = showDp(r, res.lim);
    }
    return res;
  }
  function wCalc(root) {
    let aS = '15.62', bS = '4.2', op = 'div', bEx = false;
    const out = h('div', { 'aria-live': 'polite' });
    const draw = () => {
      const c = calcDo(aS, bS, op, bEx);
      if (c.err) { out.innerHTML = '<p class="note">' + c.err + '</p>'; return; }
      const sym = { mul: '×', div: '÷', add: '+', sub: '−' }[op];
      const row = (nm, i, ex, who) => '<tr class="' + (!ex && (c.who === who || c.who === 'both') ? 'u1-hl' : '') + '"><td>' + nm + '</td><td>' + (ex ? 'exact' : (c.mult ? i.count : i.dp)) + '</td></tr>';
      let html = '<div class="readout"><div class="u1-big">' + aS + ' ' + sym + ' ' + bS + '</div>';
      html += '<p>1. The calculator shows <b>' + raw(c.r) + '</b>. That has far too many digits to be honest.</p>';
      if (c.mult) {
        html += '<p>2. Rule: <b>multiply or divide: keep as many significant figures as the number with the FEWEST.</b></p>' +
          '<table class="u1-mini"><tr><th>Number</th><th>Sig figs</th></tr>' + row(aS, c.A, false, 'A') + row(bS, c.B, bEx, 'B') + '</table>';
        html += '<p>3. Fewest = <b>' + c.lim + '</b>' + (c.who === 'both' ? ' (a tie)' : '') + ', so round the calculator value to ' + c.lim + ' sig fig' + (c.lim === 1 ? '' : 's') + ':</p>';
      } else {
        const lab = (i, s) => placeName(i.dp);
        html += '<p>2. Rule: <b>add or subtract: keep as many DECIMAL PLACES as the number with the FEWEST.</b> (Line up the decimal points; the answer cannot be more precise than the least precise number.)</p>' +
          '<table class="u1-mini"><tr><th>Number</th><th>Last digit is in the</th><th>Decimal places</th></tr>' +
          '<tr class="' + (c.who === 'A' || c.who === 'both' ? 'u1-hl' : '') + '"><td>' + aS + '</td><td>' + placeName(c.A.dp) + '</td><td>' + c.A.dp + '</td></tr>' +
          '<tr class="' + (!bEx && (c.who === 'B' || c.who === 'both') ? 'u1-hl' : '') + '"><td>' + bS + '</td><td>' + (bEx ? 'exact' : placeName(c.B.dp)) + '</td><td>' + (bEx ? 'exact' : c.B.dp) + '</td></tr></table>';
        html += '<p>3. Fewest decimal places = <b>' + c.lim + '</b> (the ' + placeName(c.lim) + '), so round there:</p>';
      }
      html += '<p class="u1-big">Answer: ' + c.ans + '</p>';
      if (c.mult && c.lim < 1) html += '';
      html += '</div>';
      out.innerHTML = html;
    };
    const iA = textInput('First number', aS, (v) => { aS = v; draw(); }, '8rem'), iB = textInput('Second number', bS, (v) => { bS = v; draw(); }, '8rem');
    const sel = ctl.select('Operation', [{ v: 'mul', t: '× multiply' }, { v: 'div', t: '÷ divide' }, { v: 'add', t: '+ add' }, { v: 'sub', t: '− subtract' }], op, (v) => { op = v; draw(); });
    const ex = checkbox('Second number is exact', (c) => { bEx = c; draw(); });
    root.appendChild(ctl.row(iA, sel, iB, ex)); root.appendChild(out); draw();
    root.__set = (a, o, b, e) => { setText(iA.input, a); setText(iB.input, b); sel.input.value = o; fire(sel.input, 'change'); ex.input.checked = !!e; fire(ex.input, 'change'); };
  }

  /* W3: metric prefix converter, with the ladder, the decimal-point move and the factor-label chain */
  function wMetric(root) {
    let val = '2.75', from = 2, to = 7, unit = 'm';
    const out = h('div', { 'aria-live': 'polite' });
    const draw = () => {
      const A = analyze(val), P = PREFIXES;
      if (!A.ok || A.zero) { out.innerHTML = '<p class="note">' + (A.ok ? 'Type a number with a nonzero digit.' : A.msg) + '</p>'; return; }
      const fe = P[from][2], te = P[to][2], d = fe - te, x = A.val * Math.pow(10, d);
      const fu = P[from][1] + unit, tu = P[to][1] + unit;
      const ans = MG.fmt(x, A.count).replace(/^-/, '−');
      let html = '<div class="dg">' + dgLadder(from, to) + '</div><div class="readout">';
      html += '<p class="u1-big">' + val + ' ' + fu + ' = ' + ans + ' ' + tu + '</p>';
      if (d === 0) html += '<p>Same prefix, same unit: the number does not change.</p>';
      else {
        html += '<p><b>Decimal-point method.</b> A ' + fu + ' is ' + (d > 0 ? 'bigger' : 'smaller') + ' than a ' + tu + ', so the number must get ' + (d > 0 ? 'bigger' : 'smaller') + ': move the decimal point <b>' + Math.abs(d) + ' place' + (Math.abs(d) === 1 ? '' : 's') + ' to the ' + (d > 0 ? 'right' : 'left') + '</b> (that is × 10<sup>' + minus(d) + '</sup>).</p>';
        const sup = (e) => (e === 1 ? '10' : '10<sup>' + minus(e) + '</sup>');
        let chain = '<span>' + val + ' ' + fu + '</span>';
        if (fe !== 0) chain += '<span class="op">×</span>' + frac(sup(fe) + ' ' + unit, '1 ' + fu);
        if (te !== 0) chain += '<span class="op">×</span>' + frac('1 ' + tu, sup(te) + ' ' + unit);
        chain += '<span class="op">=</span><span><b>' + ans + ' ' + tu + '</b></span>';
        html += '<p><b>Factor-label method.</b> Go through the base unit (' + unit + '). Each fraction equals 1:</p><div class="u1-chain">' + chain + '</div>';
      }
      html += '<p class="note">Prefix conversions are exact definitions, so only the number you were given limits the significant figures (' + A.count + ' here).</p></div>';
      out.innerHTML = html;
    };
    const opts = PREFIXES.map((p, i) => ({ v: i, t: p[0] === '(base)' ? 'base unit (no prefix)' : p[0] + ' (' + p[1] + ')  10^' + p[2] }));
    const iv = textInput('Number', val, (v) => { val = v; draw(); }, '8rem');
    const sf = ctl.select('From', opts, from, (v) => { from = +v; draw(); }), st = ctl.select('To', opts, to, (v) => { to = +v; draw(); });
    const su = ctl.select('Unit', [{ v: 'm', t: 'meter (m)' }, { v: 'g', t: 'gram (g)' }, { v: 'L', t: 'liter (L)' }], unit, (v) => { unit = v; draw(); });
    root.appendChild(ctl.row(iv, sf, st, su)); root.appendChild(out); draw();
    root.__set = (v, f1, t1, u1) => { setText(iv.input, v); sf.input.value = f1; fire(sf.input, 'change'); st.input.value = t1; fire(st.input, 'change'); su.input.value = u1; fire(su.input, 'change'); };
  }

  /* W4: build a conversion chain one factor at a time */
  const CHAINS = [
    { name: 'Speed: 30.0 mi/hr to ft/s', start: { v: '30.0', n: [{ u: 'mi' }], d: [{ u: 'hr' }] }, steps: [
      { n: [{ c: '5280', u: 'ft' }], d: [{ c: '1', u: 'mi' }] }, { n: [{ c: '1', u: 'hr' }], d: [{ c: '3600', u: 's' }] }] },
    { name: 'Time: 3.5 days to minutes', start: { v: '3.5', n: [{ u: 'day' }], d: [] }, steps: [
      { n: [{ c: '24', u: 'hr' }], d: [{ c: '1', u: 'day' }] }, { n: [{ c: '60', u: 'min' }], d: [{ c: '1', u: 'hr' }] }] },
    { name: 'Volume (cubed): 125 cm³ to in³', start: { v: '125', n: [{ u: 'cm', p: 3 }], d: [] }, steps: [
      { n: [{ c: '1', u: 'in', p: 3 }], d: [{ c: '2.54', u: 'cm', p: 3 }] }] },
    { name: 'Density: 7.87 g/cm³ to kg/m³', start: { v: '7.87', n: [{ u: 'g' }], d: [{ u: 'cm', p: 3 }] }, steps: [
      { n: [{ c: '1', u: 'kg' }], d: [{ c: '1000', u: 'g' }] }, { n: [{ c: '100', u: 'cm', p: 3 }], d: [{ c: '1', u: 'm', p: 3 }] }] },
    { name: 'Measured factor: 45.0 mL of mercury to kg (13.6 g/mL)', start: { v: '45.0', n: [{ u: 'mL' }], d: [] }, steps: [
      { n: [{ c: '13.6', u: 'g' }], d: [{ c: '1', u: 'mL' }], sf: 3 }, { n: [{ c: '1', u: 'kg' }], d: [{ c: '1000', u: 'g' }] }] },
    { name: 'Rounded equality: 8.00 lb to kg (1 lb = 453.6 g)', start: { v: '8.00', n: [{ u: 'lb' }], d: [] }, steps: [
      { n: [{ c: '453.6', u: 'g' }], d: [{ c: '1', u: 'lb' }], sf: 4 }, { n: [{ c: '1', u: 'kg' }], d: [{ c: '1000', u: 'g' }] }] }
  ];
  const partHtml = (it, cancel) => { const p = it.p || 1, U = cancel ? cx(it.u) : it.u; return p === 1 ? (it.c ? it.c + ' ' : '') + U : (it.c ? '(' + it.c + ' ' + U + ')<sup>' + p + '</sup>' : U + '<sup>' + p + '</sup>'); };
  const unitHtml = (it) => it.u + ((it.p || 1) > 1 ? '<sup>' + it.p + '</sup>' : '');
  function chainTerms(c) { const t0 = { n: c.start.n.map((x, i) => (i === 0 ? Object.assign({}, x, { c: c.start.v }) : x)), d: c.start.d }; return [t0].concat(c.steps); }
  function cancelSet(terms, upto) {
    const ent = []; const done = new Set();
    for (let t = 0; t <= upto; t++) ['n', 'd'].forEach((side) => terms[t][side].forEach((it, i) => {
      const key = it.u + ':' + (it.p || 1), me = t + side + i;
      for (const e of ent) { if (!done.has(e.id) && e.side !== side && e.key === key && e.t < t) { done.add(e.id); done.add(me); return; } }
      ent.push({ id: me, t, side, key });
    }));
    return done;
  }
  function wChain(root) {
    let ci = 0, shown = 0;
    const out = h('div', { 'aria-live': 'polite' });
    const draw = () => {
      const c = CHAINS[ci], terms = chainTerms(c), N = terms.length - 1, done = cancelSet(terms, shown);
      const termHtml = (t, ti) => {
        const side = (s) => terms[ti][s].map((it, i) => partHtml(it, done.has(ti + s + i))).join(' ');
        const top = side('n'), bot = side('d'); return bot ? frac(top, bot) : '<span>' + top + '</span>';
      };
      let html = '<div class="u1-chain">';
      for (let t = 0; t <= shown; t++) html += (t ? '<span class="op">×</span>' : '') + '<span>' + termHtml(t, t) + '</span>';
      // remaining units
      const left = { n: [], d: [] };
      for (let t = 0; t <= shown; t++) ['n', 'd'].forEach((s) => terms[t][s].forEach((it, i) => { if (!done.has(t + s + i)) left[s].push(unitHtml(it)); }));
      const lu = left.n.length || left.d.length ? (left.d.length ? frac(left.n.join('·') || '1', left.d.join('·')) : left.n.join('·')) : '(no units)';
      html += '<span class="op">→ units left:</span><span>' + lu + '</span></div>';
      let val = analyze(c.start.v).val, sfs = [analyze(c.start.v).count];
      for (let t = 1; t <= shown; t++) {
        const s = terms[t], num = s.n.reduce((a, it) => a * Math.pow(parseFloat(it.c || 1), it.p || 1), 1), den = s.d.reduce((a, it) => a * Math.pow(parseFloat(it.c || 1), it.p || 1), 1);
        val *= num / den; if (s.sf) sfs.push(s.sf);
      }
      if (shown > 0) {
        const t = terms[shown], pairs = [];
        ['n', 'd'].forEach((s) => t[s].forEach((it, i) => { if (done.has(shown + s + i)) pairs.push('<b>' + it.u + (it.p > 1 ? '<sup>' + it.p + '</sup>' : '') + '</b> (' + (s === 'n' ? 'top' : 'bottom') + ' of this factor) cancels the ' + it.u + (it.p > 1 ? '<sup>' + it.p + '</sup>' : '') + ' on the ' + (s === 'n' ? 'bottom' : 'top') + ' above'); }));
        html += '<p><b>Factor ' + shown + ':</b> ' + (pairs.length ? pairs.join('; ') : 'nothing cancels yet') + '. Each factor equals 1, because the top and bottom describe the same amount.</p>';
      } else html += '<p>This is the given quantity. Press <b>Add next factor</b> and watch which unit cancels.</p>';
      if (shown === N) {
        const lim = Math.min.apply(null, sfs);
        html += '<div class="readout"><p class="u1-big">Answer: ' + MG.fmt(val, lim) + ' ' + lu + '</p><p>Given value: ' + sfs[0] + ' sig fig' + (sfs[0] === 1 ? '' : 's') + '. ' +
          (sfs.length > 1 ? 'Measured or rounded factor: ' + sfs.slice(1).join(', ') + ' sig figs. ' : 'The conversion factors are exact definitions, so they do not limit the answer. ') + 'The answer keeps <b>' + lim + '</b>.</p></div>';
      }
      out.innerHTML = html;
    };
    const sel = ctl.select('Conversion', CHAINS.map((c, i) => ({ v: i, t: c.name })), 0, (v) => { ci = +v; shown = 0; draw(); });
    const next = ctl.button('Add next factor', () => { if (shown < CHAINS[ci].steps.length) { shown++; draw(); } }, 'primary');
    const rst = ctl.button('Start over', () => { shown = 0; draw(); }, 'ghost'), all = ctl.button('Show all', () => { shown = CHAINS[ci].steps.length; draw(); });
    root.appendChild(ctl.row(sel)); root.appendChild(h('div', { class: 'ctlrow', style: 'margin:.5rem 0' }, next, all, rst)); root.appendChild(out); draw();
    root.__set = (i, s) => { sel.input.value = i; fire(sel.input, 'change'); shown = Math.min(s, CHAINS[ci].steps.length); draw(); };
  }

  /* W5: reading an instrument */
  function wRead(root) {
    let kind = 'cyl', v = SCALES.cyl.v, hide = false;
    const out = h('div', { 'aria-live': 'polite' }), sliderBox = h('span');
    const draw = () => {
      const S = SCALES[kind], rd = (+v).toFixed(S.dp), dg = scaleBuilder(kind, +v, { w: kind === 'ruler' ? 640 : 260, title: S.name + ' showing ' + rd + ' ' + S.unit, desc: 'The ' + S.name.toLowerCase() + ' reads ' + rd + ' ' + S.unit + '.' }).b.html();
      const cert = rd.slice(0, -1), est = rd.slice(-1), count = analyze(rd).count;
      let info = '<div class="readout"><p><b>' + S.name + '</b>: smallest mark = ' + S.mark + ', so estimate one more digit, to <b>' + S.place + ' ' + S.unit + '</b>.</p>';
      if (hide) info += '<p>Read the scale, then untick "Hide the reading" to check yourself.</p>';
      else {
        info += '<p class="u1-big">Reading: <span class="u1-cert">' + cert + '</span><span class="u1-est">' + est + '</span> ' + S.unit + '</p><p><span class="u1-cert">' + cert + '</span> = the digits you can be sure of (counted from the marks). <span class="u1-est">' + est + '</span> = the ONE estimated digit. Significant figures: <b>' + count + '</b>.</p>';
        if (est === '0') info += '<p class="note">The level is right on a mark, but the estimated digit is still written: <b>' + rd + '</b>, not ' + rd.replace(/0$/, '').replace(/\.$/, '') + '.</p>';
        if (kind === 'buret') info += '<p class="note">A buret reads <b>downward</b>: 0 is at the top and the numbers increase going down.</p>';
        if (kind === 'cyl') info += '<p class="note">Read the <b>bottom</b> of the curved water surface (the meniscus) with your eye level with it.</p>';
      }
      info += '</div>';
      out.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start"><div style="width:' + (kind === 'ruler' ? '100%' : '260px') + ';max-width:100%">' + dg + '</div><div style="flex:1 1 15rem">' + info + '</div></div>';
    };
    const mkSlider = () => {
      const S = SCALES[kind]; sliderBox.innerHTML = '';
      v = Math.min(S.max, Math.max(S.min, v));
      sliderBox.appendChild(ctl.slider(kind === 'ruler' ? 'Length of the bar' : 'Level', S.min, S.max, S.step, v, (x) => { v = x; draw(); }, (x) => (+x).toFixed(S.dp) + ' ' + S.unit));
    };
    const sel = ctl.select('Instrument', [{ v: 'cyl', t: 'Graduated cylinder (marks every 1 mL)' }, { v: 'ruler', t: 'Ruler (marks every 1 mm)' }, { v: 'therm', t: 'Thermometer (marks every 1 °C)' }, { v: 'buret', t: 'Buret (marks every 0.1 mL)' }], kind, (x) => { kind = x; v = SCALES[x].v; mkSlider(); draw(); });
    const hid = checkbox('Hide the reading', (c) => { hide = c; draw(); });
    const rnd1 = ctl.button('Random level', () => { const S = SCALES[kind]; v = +(S.min + Math.random() * (S.max - S.min)).toFixed(S.dp); mkSlider(); draw(); });
    root.appendChild(ctl.row(sel, sliderBox, hid, rnd1)); root.appendChild(out); mkSlider(); draw();
    root.__set = (k1, val, hd) => { kind = k1; sel.input.value = k1; v = val; hide = !!hd; hid.input.checked = hide; mkSlider(); draw(); };
  }

  /* W6: accuracy, precision and percent error from trial data */
  function wError(root) {
    let trialsS = '25.12, 25.09, 25.11, 25.10', accS = '25.00';
    const out = h('div', { 'aria-live': 'polite' });
    const plot = (vals, acc) => {
      const lo0 = Math.min.apply(null, vals.concat(acc)), hi0 = Math.max.apply(null, vals.concat(acc)), pad = (hi0 - lo0) * 0.12 || Math.abs(hi0) * 0.02 || 1, lo = lo0 - pad, hi = hi0 + pad;
      const X = (u) => 40 + (u - lo) / (hi - lo) * 580, b = SV.make(660, 190, { title: 'Trials compared with the accepted value', desc: 'Each trial is a dot on a number line; a dashed line marks the accepted value.' });
      const levels = []; const sorted = vals.slice().sort((p, q) => p - q);
      b.group(() => {
        b.line(40, 150, 620, 150, { sw: 2 });
        b.line(X(acc), 40, X(acc), 150, { stroke: SC.k, sw: 2, dash: '5 4' });
        sorted.forEach((u) => { let L = 0; while (levels.some((p) => p.L === L && Math.abs(p.x - X(u)) < 13)) L++; levels.push({ L, x: X(u) }); b.circle(X(u), 138 - L * 12, 5, { fill: SC.n, stroke: SC.ink, sw: 1 }); });
      }, { ok: 'shape' });
      const fl = (u) => String(+u.toPrecision(6));
      b.text(40, 176, fl(lo), { size: 13, anchor: 'start', fill: SC.muted }); b.text(620, 176, fl(hi), { size: 13, anchor: 'end', fill: SC.muted });
      b.text(Math.min(570, Math.max(110, X(acc))), 24, 'accepted value ' + accS.trim(), { size: 13, weight: 700, fill: SC.k });
      return b.html();
    };
    const draw = () => {
      const parts = trialsS.split(/[,;\s]+/).filter(Boolean), an = parts.map(analyze), A = analyze(accS);
      if (parts.length < 2 || parts.length > 8 || an.some((x) => !x.ok || x.zero)) { out.innerHTML = '<p class="note">Type between 2 and 8 trial values separated by commas, for example 25.12, 25.09, 25.11.</p>'; return; }
      if (!A.ok || A.zero) { out.innerHTML = '<p class="note">Type the accepted value (a nonzero number).</p>'; return; }
      const vals = an.map((x) => x.val), dp = Math.min.apply(null, an.map((x) => x.dp)), m = vals.reduce((p, q) => p + q, 0) / vals.length, acc = A.val;
      const range = Math.max.apply(null, vals) - Math.min.apply(null, vals), spread = range / Math.abs(m) * 100, pe = Math.abs(m - acc) / Math.abs(acc) * 100;
      const accurate = pe <= 2, precise = spread <= 2;
      const verdict = accurate && precise ? 'Accurate and precise' : precise ? 'Precise but not accurate (points to a systematic error)' : accurate ? 'Accurate on average, but not precise (large random error)' : 'Neither accurate nor precise';
      out.innerHTML = '<div class="dg">' + plot(vals, acc) + '</div><div class="readout"><table class="u1-mini"><tr><th>Mean (average)</th><td>' + showDp(m, dp) + ' <small>(sum, then divide by the exact count ' + vals.length + '; kept to ' + dp + ' decimal place' + (dp === 1 ? '' : 's') + ')</small></td></tr>' +
        '<tr><th>Range (high − low)</th><td>' + showDp(range, dp) + ' <small>= ' + show(spread, 2) + ' % of the mean</small></td></tr>' +
        '<tr><th>Percent error</th><td>' + show(pe, 2) + ' % <small>= |mean − accepted| ÷ accepted × 100</small></td></tr></table>' +
        '<p class="u1-big">' + verdict + '</p><p class="note">Cut-offs used here (a spread and an error of 2 % or less count as good) are just a teaching rule of thumb. Real labs choose cut-offs for the instrument.</p></div>';
    };
    const it = textInput('Trial values (separate with commas)', trialsS, (v) => { trialsS = v; draw(); }, '18rem'), ia = textInput('Accepted value', accS, (v) => { accS = v; draw(); }, '8rem');
    root.appendChild(ctl.row(it, ia)); root.appendChild(out); draw();
    root.__set = (t, a) => { setText(it.input, t); setText(ia.input, a); };
  }

  /* ======================= DRILL HELPERS ======================= */
  const unitsList = ['g', 'mL', 'm', 's', 'cm', 'kg', 'L'];
  /* four choices: the right one and the real mistakes. Returns {choices, ans} */
  function choiceSet(R, right, wrongs) {
    const seen = new Set([right]), list = [{ s: right, ok: true }];
    wrongs.forEach((w) => { if (w !== undefined && w !== null && !seen.has(w) && list.length < 4) { seen.add(w); list.push({ s: w, ok: false }); } });
    const sh = R.shuffle(list);
    return { choices: sh.map((x) => x.s), ans: sh.findIndex((x) => x.ok), n: list.length };
  }
  const decStr = (x, nsf) => x.toPrecision(nsf);          // keeps trailing zeros, for numbers that are not huge
  const trunc = (x, nsf) => { const e = Math.floor(Math.log10(Math.abs(x))), s = Math.pow(10, e - nsf + 1); return Math.trunc(+(x / s).toPrecision(12)) * s; };

  function drillCount(R) {
    const d = () => R.int(1, 9), z = () => R.int(0, 9);
    let s, disp, t = R.int(0, 5);
    if (t === 0) s = '0.00' + d() + z() + d();
    else if (t === 1) s = d() + '0' + d() + '0';
    else if (t === 2) s = d() + z() + '00';
    else if (t === 3) s = d() + '.' + z() + '0';
    else if (t === 4) s = d() + z() + '00.';
    else { const e = R.int(2, 7) * (R.int(0, 1) ? 1 : -1); s = d() + '.' + z() + '0e' + e; disp = s.split('e')[0] + ' × 10<sup>' + minus(e) + '</sup>'; }
    const a = analyze(s), u = R.pick(unitsList);
    const yes = a.digits.filter((x) => !x.dot && x.sig).map((x) => x.ch).join(' '), no = a.digits.filter((x) => !x.dot && !x.sig).map((x) => x.ch + ' (' + (x.rule === 'leading' ? 'leading' : 'trailing, no decimal point') + ')').join(', ');
    return { q: 'How many significant figures are in <b>' + (disp || s) + ' ' + u + '</b>?', ans: a.count, tol: 0.01, hint: 'Is there a decimal point? Then find the first nonzero digit.',
      show: 'Digits that count: <b>' + yes + '</b>, so ' + MG.n(a.count) + ' significant figures.' + (no ? ' Digits that do not count: ' + no + '.' : '') };
  }
  function drillRound(R) {
    for (let tries = 0; tries < 50; tries++) {
      const x = R.num(1, 9.9999, 5) * Math.pow(10, R.int(-3, 3)), ns = R.int(2, 4);
      if (isTie(x, ns)) continue;
      const right = show(x, ns), tr = trunc(x, ns), wr = [show(tr, ns), show(x, ns + 1), show(x, ns - 1)];
      const nr = right.replace(/<[^>]*>/g, '');
      if (wr.indexOf(right) >= 0 && wr.every((w) => w === right)) continue;
      const set = choiceSet(R, right, wr.concat([show(x, 5)]));
      if (set.n < 4) continue;
      return { q: 'Round <b>' + MG.fmt(x, 5) + '</b> to <b>' + ns + '</b> significant figures.', choices: set.choices, ans: set.ans,
        show: 'Keep the first ' + ns + ' significant digits and look at the next digit. If it is 5 or more, round the last kept digit up; otherwise leave it. Result: ' + MG.f(right) + '.' };
    }
    return { q: 'Round <b>4.5678</b> to 3 significant figures.', choices: ['4.57', '4.56', '4.6', '4.568'], ans: 0, show: 'The next digit is 7, so round up: 4.57.' };
  }
  function drillCalc(R) {
    for (let tries = 0; tries < 80; tries++) {
      if (R.int(0, 1)) {   // multiply or divide
        const na = R.int(2, 4), nb = R.int(2, 4); if (na === nb) continue;
        const a = R.num(1, 50, na), b = R.num(1, 30, nb), div = R.int(0, 1) === 1, r = div ? a / b : a * b, lim = Math.min(na, nb);
        if (isTie(r, lim)) continue;
        const set = choiceSet(R, show(r, lim), [show(r, lim + 1), lim > 1 ? show(r, lim - 1) : null, show(r, Math.max(na, nb)), raw(r)]);
        if (set.n < 4) continue;
        return { q: 'Calculate <b>' + decStr(a, na) + ' ' + (div ? '÷' : '×') + ' ' + decStr(b, nb) + '</b> and report the answer with the correct number of significant figures.', choices: set.choices, ans: set.ans,
          show: decStr(a, na) + ' has ' + na + ' sig figs and ' + decStr(b, nb) + ' has ' + nb + '. Multiplying or dividing keeps the <b>fewest</b>: ' + MG.n(lim) + '. Calculator: ' + raw(r) + ', rounded: ' + MG.f(show(r, lim)) + '.' };
      } else {   // add or subtract
        const da = R.int(0, 3), db = R.int(0, 3); if (da === db) continue;
        let a = R.int(10, 9999) / Math.pow(10, da), b = R.int(10, 9999) / Math.pow(10, db); const sub = R.int(0, 1) === 1; if (sub && b > a) { const t = a; a = b; b = t; }
        const swap = false, r = sub ? a - b : a + b, lim = Math.min(da, db);
        const sa = a.toFixed(sub && false ? 0 : (a === +a.toFixed(da) ? da : da)), sbb = b.toFixed(db);
        if (isTieDp(r, lim)) continue;
        const A = analyze(a.toFixed(da)), B = analyze(b.toFixed(db));
        const set = choiceSet(R, showDp(r, lim), [showDp(r, Math.max(da, db)), showDp(r, lim + 1 > Math.max(da, db) ? Math.max(da, db) : lim + 1), show(r, Math.min(A.count, B.count)), lim > 0 ? showDp(r, lim - 1) : null, raw(r)]);
        if (set.n < 4) continue;
        return { q: 'Calculate <b>' + a.toFixed(da) + ' ' + (sub ? '−' : '+') + ' ' + b.toFixed(db) + '</b> and report the answer with the correct number of significant figures.', choices: set.choices, ans: set.ans,
          show: a.toFixed(da) + ' has ' + da + ' decimal place' + (da === 1 ? '' : 's') + ' and ' + b.toFixed(db) + ' has ' + db + '. Adding or subtracting keeps the <b>fewest decimal places</b>: ' + MG.n(lim) + '. Calculator: ' + raw(r) + ', rounded: ' + MG.f(showDp(r, lim)) + '.' };
      }
    }
    return { q: 'Calculate 2.5 × 3.14.', choices: ['7.85', '7.9', '8', '7.8'], ans: 1, show: '2.5 has 2 sig figs: 7.9.' };
  }

  /* ======================= TOPIC 1: COUNTING SIG FIGS ======================= */
  const T1 = {
    id: 'u1-sigfigs', title: 'Counting significant figures', summary: 'Which digits of a measurement count, and why: the rules for zeros, scientific notation and exact numbers.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Every measurement has two parts: the digits the tool can <b>really</b> tell you, plus <b>one</b> last digit you estimate. Together these are the <b>significant figures</b> (sig figs). They tell the reader how precise the measurement is. A mass of <b>2.50 g</b> says "the balance was good to the hundredths place"; a mass of <b>2.5 g</b> says "good only to the tenths".' },
        { t: 'vocab', items: [
          { term: 'Significant figures', def: 'All the digits you are sure of, plus the one estimated digit at the end.' },
          { term: 'Place holder zero', def: 'A zero that only shows where the decimal point is (like the zeros in 0.0042 or in 4200). It is not a measured digit.' },
          { term: 'Exact number', def: 'A number with no uncertainty: a count (12 eggs) or a definition (100 cm = 1 m). It has infinitely many sig figs and never limits an answer.' },
          { term: 'Scientific notation', def: 'A number written as a coefficient between 1 and 10 times a power of ten, like 4.20 × 10<sup>3</sup>.' }
        ] },
        { t: 'key', title: 'The counting rules (memorize these)', items: [
          '<b>Nonzero digits always count.</b> (1 to 9)',
          '<b>Captive zeros count.</b> A zero between two nonzero digits is measured: 1002 has 4.',
          '<b>Leading zeros never count.</b> Zeros before the first nonzero digit are place holders: 0.0042 has 2.',
          '<b>Trailing zeros count only if the number has a decimal point.</b> 2.50 has 3, 2400. has 4, but 2400 has only 2.',
          '<b>Scientific notation:</b> every digit in the coefficient counts, and the × 10<sup>n</sup> part never counts. 2.40 × 10<sup>3</sup> has 3.',
          '<b>Exact numbers</b> (counts and definitions such as 60 s = 1 min) have unlimited sig figs.'
        ] },
        { t: 'diagram', id: 'u1-digits', svg: dgDigits, caption: 'Each digit is judged on its own. Filled boxes count; dashed grey boxes are place holders.' },
        { t: 'diagram', id: 'u1-flow', svg: dgFlow, caption: 'A fast way to count: the decimal point decides what happens to trailing zeros.' },
        { t: 'warn', items: [
          'Zeros are the only tricky digits. A zero is <b>significant</b> if it is between nonzero digits, or at the end of a number that has a decimal point. Otherwise it is a place holder.',
          '<b>0.0250</b> has 3 sig figs, not 5. The zeros in front never count, but the last zero does.',
          '<b>100</b> has 1 sig fig, <b>100.</b> has 3, <b>100.0</b> has 4, and <b>1.00 × 10<sup>2</sup></b> has 3. The same size of number can carry very different precision.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'A question like "which value has exactly 3 sig figs?" usually offers choices that are almost the same number. Rewrite each choice in scientific notation: the number of digits in the coefficient is the number of sig figs.',
          'Watch for numbers with a lone decimal point at the end (<b>350.</b>). It is easy to miss, and it changes the count from 2 to 3.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Count the sig figs, zero by zero', problem: 'How many significant figures are in each value? (a) 0.007080 g (b) 21,500 m (c) 21,500. m (d) 3.0200 × 10<sup>−5</sup> s',
          steps: [
            { h: 'Ask the decimal-point question', html: 'For each value, is there a decimal point? (a) yes, (b) no, (c) yes (the point at the end counts), (d) yes, in the coefficient.', why: 'Trailing zeros only count when there is a decimal point.' },
            { h: '(a) 0.007080', html: 'The first three digits <b>0.00</b> are leading zeros: do not count. Then 7 (nonzero), 0 (captive between 7 and 8), 8 (nonzero), 0 (trailing, and the number has a decimal point). Count: ' + n('7, 0, 8, 0') + ' = ' + n('4') + '.' },
            { h: '(b) 21,500', html: 'No decimal point, so the two trailing zeros are place holders. Only 2, 1, 5 count: ' + n('3') + '.' },
            { h: '(c) 21,500.', html: 'The decimal point after the last zero makes every digit count: 2, 1, 5, 0, 0 = ' + n('5') + '.', why: 'Same digits as (b), but the decimal point says the zeros were measured.' },
            { h: '(d) 3.0200 × 10⁻⁵', html: 'Only look at the coefficient 3.0200. Every digit counts, including both trailing zeros and the captive zero: ' + n('5') + '. The 10<sup>−5</sup> never counts.' }
          ], answer: '(a) ' + f('4') + ', (b) ' + f('3') + ', (c) ' + f('5') + ', (d) ' + f('5') },
        { t: 'example', title: 'Show a chosen number of sig figs', problem: 'A length of 45,000 m was measured. Write it with (i) 2, (ii) 3 and (iii) 5 significant figures.',
          steps: [
            { h: 'Why plain 45,000 is not enough', html: '45,000 has no decimal point, so it has only <b>2</b> sig figs as written. To show more, the zeros must be made clearly significant.', why: 'Scientific notation removes the doubt, because every digit in the coefficient counts.' },
            { h: 'Move the decimal point', html: '45,000 = 4.5 × 10<sup>4</sup> (that is the first digits only).' },
            { h: 'Write each version', html: '(i) 2 sf: ' + g('4.5 × 10<sup>4</sup>') + ' m<br>(ii) 3 sf: ' + g('4.50 × 10<sup>4</sup>') + ' m<br>(iii) 5 sf: ' + g('4.5000 × 10<sup>4</sup>') + ' m, or <b>45,000.</b> with a decimal point.' }
          ], answer: '4.5 × 10<sup>4</sup>, 4.50 × 10<sup>4</sup> and 4.5000 × 10<sup>4</sup>' },
        { t: 'example', title: 'Rank by precision (stretch)', problem: 'Rank these from the <b>most</b> to the <b>fewest</b> significant figures: 0.04500 g, 4.5 × 10<sup>3</sup> g, 4500 g, 4500. g, 0.0450 g.',
          steps: [
            { h: 'Count each one', html: '0.04500 → leading zeros out; 4, 5, 0, 0 count = <b>4</b><br>4.5 × 10<sup>3</sup> → coefficient 4.5 = <b>2</b><br>4500 → no decimal point, trailing zeros out = <b>2</b><br>4500. → decimal point present = <b>4</b><br>0.0450 → 4, 5, 0 count = <b>3</b>' },
            { h: 'Sort', html: 'Most: 0.04500 and 4500. (tie at 4), then 0.0450 (3), then 4.5 × 10<sup>3</sup> and 4500 (tie at 2).', why: 'Notice 4500 and 4.5 × 10³ are the same quantity, but with two sig figs each. Only 4500. or 4.500 × 10³ would show four.' }
          ], answer: '0.04500 = 4500. (4) &gt; 0.0450 (3) &gt; 4.5 × 10<sup>3</sup> = 4500 (2)' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Digit detector', desc: 'Type any number and see each digit judged, with the rule that decides it. Tick "exact" to see what an exact number does.',
          build: wSig, states: [
            { name: 'leading and trailing zeros', set: (r) => r.__set('0.004050') }, { name: 'no decimal point', set: (r) => r.__set('2400') },
            { name: 'decimal point at the end', set: (r) => r.__set('2400.') }, { name: 'sci notation', set: (r) => r.__set('1.500e-3') }, { name: 'bad input', set: (r) => r.__set('12abc') }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'How many significant figures are in <b>0.0300 g</b>?', choices: ['1', '2', '3', '5'], answer: 2,
          why: 'The zeros in 0.0 are leading (do not count). The 3 counts, and both zeros after it count because the number has a decimal point: 3 sig figs.', explain: ['That counts only the 3. The trailing zeros count here, because there is a decimal point.', 'The two trailing zeros count since the number has a decimal point.', '', 'Leading zeros never count, so not all digits are significant.'] },
        { t: 'check', q: 'Which value has exactly <b>four</b> significant figures?', choices: ['0.04050', '4050', '0.0405', '4.05 × 10<sup>3</sup>'], answer: 0,
          why: '0.04050: the 0.0 is leading, then 4, 0, 5, 0 all count (the last zero follows a decimal point) = 4. The others each have 3.', explain: ['', '4050 has no decimal point, so the trailing zero does not count: 3.', '0.0405 has 3: the leading zeros are out.', '4.05 × 10³ has 3: coefficient 4.05.'] },
        { t: 'check', q: 'Which of these is an <b>exact</b> number?', choices: ['the mass of a penny, 2.50 g', 'the 12 items in one dozen', 'a length of 15.2 cm', 'a temperature of 25.0 °C'], answer: 1,
          why: 'Counts and definitions (12 items = 1 dozen) are exact. Anything read from an instrument is a measurement with uncertainty.' },
        { t: 'check', q: 'A student writes a mass as <b>1200 g</b>. Which statement is correct?', choices: ['It has 4 sig figs because every digit is written.', 'It has 2 sig figs; to show all four digits as significant write 1.200 × 10<sup>3</sup> g.', 'It has 3 sig figs.', 'It has 2 sig figs; writing 1.2 × 10<sup>3</sup> g shows four.'], answer: 1,
          why: 'No decimal point means the trailing zeros are place holders, so 1200 has 2 sig figs. Scientific notation with 1.200 shows four.' },
        { t: 'check', q: 'Which has the <b>most</b> significant figures?', choices: ['0.00031 g', '3.10 × 10<sup>−4</sup> g', '310 g', '0.0031 g'], answer: 1,
          why: '3.10 × 10⁻⁴ has 3 (coefficient 3.10). 0.00031, 310 and 0.0031 each have 2.' },
        { t: 'drill', title: 'Count the sig figs', make: drillCount }
      ] }
    ]
  };

  /* ======================= TOPIC 2: ROUNDING AND CALCULATING ======================= */
  const T2 = {
    id: 'u1-calc', title: 'Rounding and calculating with sig figs', summary: 'Rounding rules, the multiply/divide rule, the add/subtract rule, and when to round.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'A calculator happily shows 8 or 10 digits, but your measurements did not have that much precision. <b>An answer can never be more precise than the data it came from</b>, so we round it. There are two different rules, and choosing the right one is the whole skill.' },
        { t: 'rule', title: 'Multiplying and dividing', html: 'The answer has the same number of <b>significant figures</b> as the measurement with the <b>fewest</b> significant figures.' },
        { t: 'rule', title: 'Adding and subtracting', html: 'The answer has the same number of <b>decimal places</b> as the measurement with the <b>fewest</b> decimal places. (Line the decimal points up and stop at the first column where any number runs out.)' },
        { t: 'diagram', id: 'u1-column', svg: dgColumn, caption: 'The number 18.0 has no digit past the tenths column, so no answer can claim digits past the tenths column.' },
        { t: 'p', html: '<b>Why a different rule for adding?</b> When you add, you add place values column by column. If one number has no digit in the hundredths place, you cannot know the hundredths digit of the total. When you multiply, the relative uncertainty (the fraction of the number that is uncertain) is what matters, and sig figs track exactly that.' },
        { t: 'key', title: 'Rounding and the rules together', items: [
          '<b>Look at the digit just after the last digit you keep.</b> 5 or more: round the last kept digit up. 4 or less: leave it.',
          '<b>Look at only that one digit.</b> 2.3449 to 2 decimal places is 2.34 (the next digit is 4), not 2.35.',
          '<b>Multiply or divide: fewest sig figs.</b> <b>Add or subtract: fewest decimal places.</b>',
          '<b>Exact numbers</b> (counts, defined conversions) never limit the answer.',
          '<b>Round only at the very end.</b> Carry extra digits through the middle steps, and round the final answer once.',
          '<b>Scientific notation:</b> for multiplying and dividing, count the digits in the coefficients. For adding, first rewrite both numbers with the same power of ten.'
        ] },
        { t: 'diagram', id: 'u1-roundline', svg: dgRoundLine, caption: 'Rounding is picking the nearer neighbor. Exactly halfway (a 5 followed by nothing) rounds up by the usual classroom rule.' },
        { t: 'more', title: 'Go deeper: mixed operations', blocks: [
          { t: 'p', html: 'When a problem mixes adding and multiplying, work in the order of operations and keep track of the <b>sig figs of each intermediate result</b>, but do not actually round until the end. Keep the digits on your calculator and just remember "this result is good to 2 sig figs". Use the matching rule at each step, then round once at the end.' },
          { t: 'p', html: 'Example: (12.5 − 10.25) × 3.0. The subtraction gives 2.25, good to the tenths, so 2 sig figs. Multiply by 3.0 (2 sig figs): 6.75 on the calculator, so the answer is 2 sig figs: <b>6.8</b>. (Rounding too early to 2.3 would give 6.9, which is off in the last digit. Test writers avoid such close calls, but rounding only at the end is always the safe habit.)' }
        ] },
        { t: 'warn', items: [
          'Do not use the multiply rule for adding. 12.5 + 0.25 = 12.75, which is <b>12.8</b> (tenths), even though 12.5 has 3 sig figs and 0.25 has 2.',
          'Do not round at every step. Repeated rounding piles up small errors.',
          'A final answer of 3.70 means 3 sig figs. If the rule says 3 sig figs, keep the trailing zero: writing 3.7 would claim less precision than you have.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'The calculator-display answer (e.g. 11.227) is almost always one of the wrong choices. The other wrong choices are usually "one sig fig too many" and "one too few".',
          'Decide first: is it a multiply/divide problem or an add/subtract problem? Then count either sig figs or decimal places, not both.',
          'If the problem includes an exact number such as "5 test tubes" or "100 cm = 1 m", ignore it when finding the limit.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Dividing: a density', problem: 'A liquid has a mass of 15.62 g and a volume of 4.2 mL. Find its density in g/mL.',
          steps: [
            { h: 'Pick the rule', html: 'Dividing: use <b>sig figs</b> and keep the fewest.' },
            { h: 'Count the sig figs', html: '15.62 g has ' + n('4') + ' sig figs; 4.2 mL has ' + n('2') + '. The fewest is ' + n('2') + '.' },
            { h: 'Calculate with all the digits', html: 'density = ' + g('15.62 g') + ' ÷ ' + g('4.2 mL') + ' = 3.7190476... g/mL' },
            { h: 'Round at the end', html: 'Keep 2 sig figs: 3.7190... rounds to ' + f('3.7') + ' g/mL.', why: 'The volume was only measured to 2 sig figs, so the density cannot be more precise than that.' }
          ], answer: '3.7 g/mL' },
        { t: 'example', title: 'Adding in a column', problem: 'Add 12.11 g + 18.0 g + 1.013 g.',
          steps: [
            { h: 'Pick the rule', html: 'Adding: use <b>decimal places</b>.' },
            { h: 'Count decimal places', html: '12.11 → ' + n('2') + '; 18.0 → ' + n('1') + '; 1.013 → ' + n('3') + '. The fewest is ' + n('1') + ' (tenths).' },
            { h: 'Add', html: '12.11 + 18.0 + 1.013 = 31.123 g.' },
            { h: 'Round to the tenths place', html: 'The hundredths digit is 2, so round down: ' + f('31.1') + ' g.', why: 'See the column diagram: 18.0 has nothing after the tenths place, so the total cannot either.' }
          ], answer: '31.1 g' },
        { t: 'example', title: 'Mixed operations and an exact number', problem: 'A student weighs the same object three times: 4.51 g, 4.49 g, 4.53 g. Find the average mass. Then find (24.6 − 21.31) × 8.325.',
          steps: [
            { h: 'Average: add first (decimal places)', html: '4.51 + 4.49 + 4.53 = 13.53 g. All values have 2 decimal places, so the sum is good to 2 decimal places.' },
            { h: 'Divide by the exact count', html: '13.53 ÷ <b>3</b> = 4.51 g. The 3 is a count of trials: an <b>exact number</b>, so it does not limit anything. Answer: ' + f('4.51 g') + '.' },
            { h: 'Second problem, subtract first', html: '24.6 − 21.31 = 3.29. Fewest decimal places is 1 (24.6), so this middle result is good to the tenths: <b>2 sig figs</b> (3.3). Keep 3.29 on the calculator.' },
            { h: 'Multiply and round once', html: '3.29 × 8.325 = 27.389... The limiting count is 2 sig figs (from the subtraction), so ' + f('27') + '.', why: 'Rounding the middle step to 3.3 first gives 27.47, which also rounds to 27 here, but do not rely on that.' }
          ], answer: '4.51 g; 27' },
        { t: 'example', title: 'Scientific notation', problem: 'Calculate (4.60 × 10<sup>3</sup> g) ÷ (2.0 × 10<sup>−2</sup> mL).',
          steps: [
            { h: 'Count the coefficients', html: '4.60 has ' + n('3') + ' sig figs; 2.0 has ' + n('2') + '. The fewest is ' + n('2') + '.' },
            { h: 'Divide coefficients, subtract exponents', html: '4.60 ÷ 2.0 = 2.30 and 10<sup>3</sup> ÷ 10<sup>−2</sup> = 10<sup>5</sup>, so the calculator gives 2.30 × 10<sup>5</sup>.' },
            { h: 'Round to 2 sig figs', html: 'Write ' + f('2.3 × 10<sup>5</sup>') + ' g/mL. Do not write 230,000 (it shows only 2 sig figs, but looks like more).', why: 'Scientific notation shows the exact number of sig figs.' }
          ], answer: '2.3 × 10<sup>5</sup> g/mL' },
        { t: 'example', title: 'One digit only (stretch)', problem: 'Round 2.3449 to 2 decimal places. A student does it step by step: 2.3449 → 2.345 → 2.35. What went wrong?',
          steps: [
            { h: 'Find the digit that decides', html: 'We keep two decimal places: 2.34|49. The deciding digit is the one right after: <b>4</b>.' },
            { h: 'Round once', html: '4 is less than 5, so leave the 4: ' + f('2.34') + '.' },
            { h: 'What the student did wrong', html: 'They rounded 2.3449 to 2.345 first, and then rounded that 5 up. Never round in stages. Always round once from the original digits.', why: 'The original number is closer to 2.34 than to 2.35.' }
          ], answer: '2.34' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Which rule applied?', desc: 'Type two numbers, pick an operation and see which number limits the answer. Tick "second number is exact" to see what a count does.',
          build: wCalc, states: [
            { name: 'divide', set: (r) => r.__set('15.62', 'div', '4.2', false) }, { name: 'add', set: (r) => r.__set('12.11', 'add', '18.0', false) },
            { name: 'exact count', set: (r) => r.__set('13.53', 'div', '3', true) }, { name: 'subtract with zeros', set: (r) => r.__set('1500', 'sub', '25.25', false) },
            { name: 'sci notation', set: (r) => r.__set('4.60e3', 'mul', '2.0e-2', false) }, { name: 'bad input', set: (r) => r.__set('abc', 'add', '1', false) }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'What is <b>6.25 cm × 2.1 cm</b> with the correct number of sig figs?', choices: ['13.125 cm²', '13.1 cm²', '13 cm²', '13.13 cm²'], answer: 2,
          why: '6.25 has 3 sig figs and 2.1 has 2. Multiplying keeps the fewest: 2. 13.125 rounds to 13 cm².', explain: ['That is the raw calculator answer.', 'That keeps 3 sig figs, one too many.', '', 'That keeps 4 sig figs.'] },
        { t: 'check', q: 'What is <b>12.52 g + 1.4 g</b>?', choices: ['13.9 g', '13.92 g', '14 g', '13.920 g'], answer: 0,
          why: 'Adding uses decimal places. 1.4 has 1 decimal place, so the answer has 1: 13.92 rounds to 13.9 g.', explain: ['', 'This keeps 2 decimal places. 1.4 limits the answer to 1.', 'That is the multiplication rule (2 sig figs), the wrong rule for adding.', 'That adds extra digits that were never measured.'] },
        { t: 'check', q: 'Round <b>0.0074651</b> to 3 significant figures.', choices: ['0.00747', '0.00746', '0.0075', '0.007465'], answer: 0,
          why: 'The leading zeros do not count. The first 3 sig digits are 7, 4, 6. The next digit is 5, so round the 6 up: 0.00747.' },
        { t: 'check', q: 'A student finds the average of three masses by adding them and dividing by 3. How does the 3 affect the sig figs?', choices: ['It limits the answer to 1 sig fig.', 'It does not limit them: 3 is an exact count.', 'It limits the answer to the number of decimal places in the sum.', 'It must be written 3.0.'], answer: 1,
          why: 'The number of trials is counted, not measured. Exact numbers never limit sig figs.' },
        { t: 'check', q: 'Calculate <b>84.0 mL − 3.27 mL</b>.', choices: ['80.73 mL', '80.7 mL', '81 mL', '80.730 mL'], answer: 1,
          why: '84.0 has 1 decimal place, so the answer has 1 decimal place: 80.73 rounds to 80.7 mL.' },
        { t: 'check', q: '(3.0 × 10<sup>8</sup> m/s) × (2.50 s) = ?', choices: ['7.5 × 10<sup>8</sup> m', '7.50 × 10<sup>8</sup> m', '8 × 10<sup>8</sup> m', '750,000,000 m'], answer: 0,
          why: '3.0 has 2 sig figs and 2.50 has 3. Multiplying keeps 2: 7.5 × 10⁸ m. (750,000,000 would be written with just 2 sig figs hidden in zeros.)' },
        { t: 'drill', title: 'Round it (multiple choice)', make: drillRound },
        { t: 'drill', title: 'Calculate it (multiple choice)', make: drillCalc }
      ] }
    ]
  };

  /* ======================= TOPIC 3: METRIC SYSTEM ======================= */
  function drillMetric(R) {
    const P = PREFIXES.filter((p) => ['hecto', 'deka', 'pico'].indexOf(p[0]) < 0);
    let a, b;
    do { a = R.pick(P); b = R.pick(P); } while (a === b);
    const u = R.pick(['m', 'g', 'L']), v = R.num(1, 99, 3), x = v * Math.pow(10, a[2] - b[2]), d = a[2] - b[2];
    const fu = a[1] + u, tu = b[1] + u;
    return { q: 'Convert <b>' + v + ' ' + fu + '</b> to ' + tu + '. (Type a number; scientific notation like 2.5e4 is fine.)', ans: x, unit: tu, hint: 'Is a ' + fu + ' bigger or smaller than a ' + tu + '? The number must go the opposite way.',
      show: 'A ' + fu + ' is ' + (d > 0 ? 'bigger' : 'smaller') + ' than a ' + tu + ', so the number gets ' + (d > 0 ? 'bigger' : 'smaller') + ': × 10<sup>' + minus(d) + '</sup>. ' + v + ' ' + fu + ' = ' + MG.f(MG.fmt(x, 3) + ' ' + tu) + '.' };
  }
  const T3 = {
    id: 'u1-metric', title: 'The metric system and prefixes', summary: 'Base units, prefixes from giga to nano, and converting by moving the decimal point or by factor-label.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: 'Scientists everywhere use the <b>metric system</b> (SI, the International System of Units), because every unit is related to the others by powers of ten. Each quantity has one <b>base unit</b>, and a <b>prefix</b> in front multiplies it by a power of ten.' },
        { t: 'table', caption: 'Base units you need', head: ['Quantity', 'Base unit', 'Symbol'], rows: [['Length', 'meter', 'm'], ['Mass', 'gram (the SI base unit is the kilogram, but chemists work in grams)', 'g'], ['Volume', 'liter', 'L'], ['Time', 'second', 's'], ['Temperature', 'kelvin (and the Celsius scale)', 'K, °C'], ['Amount of substance', 'mole', 'mol']], rowHead: true },
        { t: 'table', caption: 'Prefixes (memorize the bold ones)', head: ['Prefix', 'Symbol', 'Meaning', 'Power of 10'], rowHead: true, rows: [
          ['<b>giga</b>', 'G', 'one billion', '10<sup>9</sup>'], ['<b>mega</b>', 'M', 'one million', '10<sup>6</sup>'], ['<b>kilo</b>', 'k', 'one thousand', '10<sup>3</sup>'], ['hecto', 'h', 'one hundred', '10<sup>2</sup>'], ['deka', 'da', 'ten', '10<sup>1</sup>'],
          ['(base unit)', '', 'one', '10<sup>0</sup>'], ['<b>deci</b>', 'd', 'one tenth', '10<sup>−1</sup>'], ['<b>centi</b>', 'c', 'one hundredth', '10<sup>−2</sup>'], ['<b>milli</b>', 'm', 'one thousandth', '10<sup>−3</sup>'], ['<b>micro</b>', 'µ', 'one millionth', '10<sup>−6</sup>'], ['<b>nano</b>', 'n', 'one billionth', '10<sup>−9</sup>'], ['pico', 'p', 'one trillionth', '10<sup>−12</sup>']] },
        { t: 'key', title: 'Facts to know cold', items: [
          'A prefix is just a number: <b>1 km = 10<sup>3</sup> m</b>, <b>1 mm = 10<sup>−3</sup> m</b>, <b>1 cm = 10<sup>−2</sup> m</b>.',
          '<b>1 mL = 1 cm<sup>3</sup></b> (exactly). <b>1 L = 1000 mL = 1000 cm<sup>3</sup> = 1 dm<sup>3</sup></b>.',
          '1 kg = 1000 g, 1 g = 1000 mg, 1 m = 100 cm = 1000 mm, 1 L = 1000 mL.',
          'The <b>bigger</b> the unit, the <b>fewer</b> of them you need: 2.5 m = 250 cm = 0.0025 km.',
          'The numbers in prefix definitions are <b>exact</b>, so they never limit sig figs.'
        ] },
        { t: 'diagram', id: 'u1-stair', svg: dgStair, caption: 'The staircase for the steps of ten. Moving down one step multiplies the number by 10.' },
        { t: 'p', html: '<b>Two ways to convert.</b> (1) <b>Decimal-point move:</b> count the steps between the prefixes in the table of powers and slide the decimal point that many places (down the stairs or toward a smaller unit means right). (2) <b>Factor-label:</b> multiply by a fraction that equals 1, written so the old unit cancels. For example, to convert 350 mL to L: 350 mL × (1 L / 1000 mL) = 0.350 L. Both methods always agree; use whichever you trust, and use the other to check.' },
        { t: 'warn', items: [
          'Do not forget that <b>milli</b> is 10<sup>−3</sup> but <b>micro</b> is 10<sup>−6</sup>, and <b>mega</b> (M) is 10<sup>6</sup> while <b>milli</b> (m) is 10<sup>−3</sup>. Capitalization matters: Mm and mm are very different.',
          'The prefix must be on the correct side. 1 km = 1000 m, but 1000 km ≠ 1 m.',
          'Volume units are cubes: 1 m<sup>3</sup> is 1000 L, not 100 or 10, because 1 m<sup>3</sup> = (100 cm)<sup>3</sup> = 10<sup>6</sup> cm<sup>3</sup> = 10<sup>6</sup> mL = 1000 L.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'Before you calculate, ask: should my number get bigger or smaller? A quick sanity check catches most wrong choices.',
          'Multiple-choice wrong answers are usually the right digits with the decimal point misplaced. Count the places carefully.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Both methods on one conversion', problem: 'Convert 2.75 km to centimeters.',
          steps: [
            { h: 'Method 1: stairs', html: 'km → m is 3 steps toward a smaller unit; m → cm is 2 more. That is ' + n('5') + ' places, and the number gets bigger, so move the decimal 5 places <b>right</b>: 2.75 → 275,000.' },
            { h: 'Method 2: factor-label through meters', html: g('2.75 km') + ' × ' + frac(k('10<sup>3</sup> m'), k('1 km')) + ' × ' + frac(k('1 cm'), k('10<sup>−2</sup> m')) + '. Both km and m cancel.', why: 'Each fraction equals 1: 1000 m is the same distance as 1 km.' },
            { h: 'Calculate', html: '2.75 × 10<sup>3</sup> ÷ 10<sup>−2</sup> = 2.75 × 10<sup>5</sup>.' },
            { h: 'Sig figs', html: 'The given 2.75 has 3 sig figs and the prefix factors are exact, so keep 3: ' + f('2.75 × 10<sup>5</sup> cm') + '.', why: '275,000 would look like 2 sig figs, so we use scientific notation.' }
          ], answer: '2.75 × 10<sup>5</sup> cm' },
        { t: 'example', title: 'Going up the stairs', problem: 'Convert 825 µg to milligrams.',
          steps: [
            { h: 'Compare the units', html: 'A µg is 10<sup>−6</sup> g; a mg is 10<sup>−3</sup> g. So 1 mg is <b>1000</b> µg: the mg is bigger, and the number must get smaller.' },
            { h: 'Factor-label', html: g('825 µg') + ' × ' + frac(k('10<sup>−6</sup> g'), k('1 µg')) + ' × ' + frac(k('1 mg'), k('10<sup>−3</sup> g')) + ' = 825 × 10<sup>−3</sup> mg.' },
            { h: 'Answer', html: 'Move the decimal 3 places left: ' + f('0.825 mg') + ' (3 sig figs).' }
          ], answer: '0.825 mg' },
        { t: 'example', title: 'Trailing zeros after a conversion', problem: 'Convert 0.0640 L to mL, and 485 nm to m.',
          steps: [
            { h: 'First: L to mL', html: '1 L = 1000 mL, and mL is smaller, so the number grows: 0.0640 × 1000 = 64.0. The given 0.0640 has 3 sig figs (0.0 is leading; 6, 4 and the final 0 count), so write ' + f('64.0 mL') + ', not 64.' },
            { h: 'Second: nm to m', html: 'nm → m goes up the stairs 9 powers of ten: 485 × 10<sup>−9</sup> m. In scientific notation: ' + f('4.85 × 10<sup>−7</sup> m') + ' (3 sig figs).', why: 'Always keep the same number of sig figs as the original measurement.' }
          ], answer: '64.0 mL; 4.85 × 10<sup>−7</sup> m' },
        { t: 'example', title: 'Volume (stretch)', problem: 'A tank holds 2.5 L. How many cm<sup>3</sup> is that? How many m<sup>3</sup>?',
          steps: [
            { h: 'Use mL = cm³', html: 'First go to mL: ' + g('2.5 L') + ' × ' + frac(k('1000 mL'), k('1 L')) + ' = 2500 mL. Since 1 mL = 1 cm<sup>3</sup>, the volume is ' + f('2.5 × 10<sup>3</sup> cm<sup>3</sup>') + ' (2 sig figs).' },
            { h: 'Now to m³', html: '1 m = 100 cm, so 1 m<sup>3</sup> = (100 cm)<sup>3</sup> = 10<sup>6</sup> cm<sup>3</sup>. ' + g('2.5 × 10<sup>3</sup> cm<sup>3</sup>') + ' × ' + frac(k('1 m<sup>3</sup>'), k('10<sup>6</sup> cm<sup>3</sup>')) + ' = ' + f('2.5 × 10<sup>−3</sup> m<sup>3</sup>') + '.', why: 'The factor is cubed because volume has three length dimensions.' }
          ], answer: '2.5 × 10<sup>3</sup> cm<sup>3</sup> = 2.5 × 10<sup>−3</sup> m<sup>3</sup>' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Prefix converter', desc: 'Pick a number, a starting prefix and an ending prefix. See the steps on the ladder, the decimal move and the factor-label setup.',
          build: wMetric, states: [
            { name: 'km to cm', set: (r) => r.__set('2.75', 2, 7, 'm') }, { name: 'µg to mg', set: (r) => r.__set('825', 9, 8, 'g') }, { name: 'L to mL', set: (r) => r.__set('0.0640', 5, 8, 'L') },
            { name: 'nano to base', set: (r) => r.__set('485', 10, 5, 'm') }, { name: 'same prefix', set: (r) => r.__set('12.5', 3, 3, 'g') }, { name: 'giga to pico', set: (r) => r.__set('1.5', 0, 11, 'm') }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Which quantity is the <b>largest</b>?', choices: ['5 mg', '5 µg', '5 cg', '5 ng'], answer: 2,
          why: 'Prefix sizes: centi (10⁻²) &gt; milli (10⁻³) &gt; micro (10⁻⁶) &gt; nano (10⁻⁹). So 5 cg is the largest.' },
        { t: 'check', q: '<b>0.045 kg</b> equals', choices: ['0.000045 g', '4.5 g', '45 g', '4500 g'], answer: 2,
          why: '1 kg = 1000 g, so multiply by 1000: 0.045 × 1000 = 45 g (2 sig figs).', explain: ['That moved the decimal the wrong way.', 'The decimal was moved only 2 places; kilo to base is 3.', '', 'That moved 5 places instead of 3.'] },
        { t: 'check', q: 'Which statement is <b>true</b>?', choices: ['1 mL = 1 m<sup>3</sup>', '1 mL = 1 cm<sup>3</sup>', '1 L = 100 mL', '1 L = 1 cm<sup>3</sup>'], answer: 1,
          why: 'A milliliter is exactly one cubic centimeter. A liter is 1000 mL = 1000 cm³.' },
        { t: 'check', q: 'Which set-up converts <b>350 mL to L</b> correctly?', choices: ['350 mL × (1000 mL / 1 L)', '350 mL × (1 L / 1000 mL)', '350 mL × (1 mL / 1000 L)', '350 mL × (1 L / 100 mL)'], answer: 1,
          why: 'The unit you want to get rid of (mL) goes on the bottom of the fraction so it cancels. 1 L = 1000 mL.' },
        { t: 'check', q: 'Convert <b>3.6 mm</b> to micrometers (µm).', choices: ['3.6 × 10<sup>−3</sup> µm', '3.6 × 10<sup>3</sup> µm', '3.6 × 10<sup>6</sup> µm', '3.6 × 10<sup>−6</sup> µm'], answer: 1,
          why: 'There are 1000 µm in 1 mm (milli = 10⁻³, micro = 10⁻⁶, a gap of 3 powers). The number gets bigger: 3.6 × 10³ µm.' },
        { t: 'drill', title: 'Metric conversions', make: drillMetric }
      ] }
    ]
  };

  /* ======================= TOPIC 4: DIMENSIONAL ANALYSIS ======================= */
  function drillDim(R) {
    const gens = [
      () => { const v = R.num(20, 120, 3); return { q: 'A car travels at <b>' + v + ' km/hr</b>. What is its speed in m/s?', ans: v * 1000 / 3600, unit: 'm/s', hint: 'km to m, then hr to s: you need two factors.', show: g(v + ' km') + '/hr × ' + frac(k('1000 m'), k('1 km')) + ' × ' + frac(k('1 hr'), k('3600 s')) + ' = ' + f(MG.fmt(v * 1000 / 3600, 3) + ' m/s') + '.' }; },
      () => { const v = R.num(10, 90, 3); return { q: 'A runner moves at <b>' + v + ' mi/hr</b>. What is that in ft/s? (1 mi = 5280 ft)', ans: v * 5280 / 3600, unit: 'ft/s', hint: 'mi to ft, hr to s.', show: g(v + ' mi') + '/hr × ' + frac(k('5280 ft'), k('1 mi')) + ' × ' + frac(k('1 hr'), k('3600 s')) + ' = ' + f(MG.fmt(v * 5280 / 3600, 3) + ' ft/s') + '.' }; },
      () => { const v = R.num(50, 900, 3); return { q: 'Convert <b>' + v + ' cm<sup>3</sup></b> to in<sup>3</sup>. (1 in = 2.54 cm)', ans: v / Math.pow(2.54, 3), unit: 'in³', hint: 'Cube the whole conversion factor, number and unit.', show: g(v + ' cm<sup>3</sup>') + ' × ' + frac(k('(1 in)<sup>3</sup>'), k('(2.54 cm)<sup>3</sup>')) + ' = ' + g(v) + ' ÷ 16.387 = ' + f(MG.fmt(v / Math.pow(2.54, 3), 3) + ' in<sup>3</sup>') + '.' }; },
      () => { const v = R.num(0.6, 19, 3); return { q: 'The density of a metal is <b>' + v + ' g/cm<sup>3</sup></b>. Convert to kg/m<sup>3</sup>.', ans: v * 1000, unit: 'kg/m³', hint: 'g to kg is ÷1000; cm³ to m³ is × 10⁶ (cube of 100).', show: g(v + ' g') + '/cm<sup>3</sup> × ' + frac(k('1 kg'), k('1000 g')) + ' × ' + frac(k('(100 cm)<sup>3</sup>'), k('(1 m)<sup>3</sup>')) + ' = ' + f(MG.fmt(v * 1000, 3) + ' kg/m<sup>3</sup>') + '.' }; },
      () => { const v = R.num(2, 40, 3); return { q: 'A cyclist moves at <b>' + v + ' m/s</b>. Convert to km/hr.', ans: v * 3.6, unit: 'km/hr', hint: 'm to km (÷1000), s to hr (× 3600).', show: g(v + ' m') + '/s × ' + frac(k('1 km'), k('1000 m')) + ' × ' + frac(k('3600 s'), k('1 hr')) + ' = ' + f(MG.fmt(v * 3.6, 3) + ' km/hr') + '.' }; },
      () => { const v = R.num(1.5, 9.9, 3); return { q: 'A rope is <b>' + v + ' yd</b> long. How many cm is that? (1 yd = 3 ft, 1 ft = 12 in, 1 in = 2.54 cm)', ans: v * 3 * 12 * 2.54, unit: 'cm', hint: 'Chain three factors: yd to ft to in to cm.', show: g(v + ' yd') + ' × ' + frac(k('3 ft'), k('1 yd')) + ' × ' + frac(k('12 in'), k('1 ft')) + ' × ' + frac(k('2.54 cm'), k('1 in')) + ' = ' + f(MG.fmt(v * 91.44, 3) + ' cm') + '.' }; }
    ];
    return R.pick(gens)();
  }
  const T4 = {
    id: 'u1-dimanalysis', title: 'Dimensional analysis (factor-label)', summary: 'Set up conversion factors so the unwanted units cancel: multi-step, rates, and squared or cubed units.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'p', html: '<b>Dimensional analysis</b> (also called the <b>factor-label method</b>) turns the units into a map. You multiply the starting quantity by one or more <b>conversion factors</b> arranged so the unwanted units cancel and only the unit you want is left.' },
        { t: 'vocab', items: [
          { term: 'Conversion factor', def: 'A fraction made from an equality, like 1 in = 2.54 cm, written as 1 in / 2.54 cm or 2.54 cm / 1 in. Both top and bottom describe the same amount, so the fraction equals 1.' },
          { term: 'Defined (exact) factor', def: 'An equality that is a definition (1 in = 2.54 cm, 1 hr = 3600 s, 1 mi = 5280 ft). It has unlimited sig figs.' },
          { term: 'Measured or rounded factor', def: 'An equality that came from a measurement or was rounded (1 lb = 453.6 g as given in a problem, or a density). Its sig figs can limit the answer.' }
        ] },
        { t: 'key', title: 'The method', items: [
          '<b>Start with the given</b> (number and unit) and write what you want to find (unit).',
          '<b>Write each conversion factor so the unit you want to get rid of is in the opposite place</b> (top ↔ bottom) from where it is now. Then it cancels.',
          '<b>Chain as many factors as you need</b>, each one canceling the unit before it.',
          '<b>Only the final unit should remain.</b> If it does not, the set-up is wrong. Fix it before doing any arithmetic.',
          '<b>Multiply everything on top, divide by everything on the bottom</b>, then round to the right sig figs.',
          '<b>Squared or cubed units:</b> cube the entire factor, number and unit. (1 in/2.54 cm)<sup>3</sup> = 1 in<sup>3</sup>/16.4 cm<sup>3</sup>.'
        ] },
        { t: 'diagram', id: 'u1-chain', svg: dgChain, caption: 'A rate converted with two factors. Check the cancelations before touching the calculator.' },
        { t: 'h', html: 'Squared and cubed units' },
        { t: 'p', html: 'If a length conversion is 1 in = 2.54 cm, then a <b>volume</b> conversion cubes both parts, because a volume has three lengths multiplied together. A cube that is 1 in on each side is 2.54 cm on each side.' },
        { t: 'diagram', id: 'u1-cube', svg: dgCube, caption: 'The conversion factor for volume is the length factor cubed: 1 in<sup>3</sup> = 16.4 cm<sup>3</sup>.' },
        { t: 'table', caption: 'Equalities worth knowing', head: ['Equality', 'Exact?'], rows: [['1 in = 2.54 cm', 'yes (defined)'], ['1 mi = 5280 ft; 1 ft = 12 in; 1 yd = 3 ft', 'yes'], ['1 hr = 60 min = 3600 s; 1 day = 24 hr', 'yes'], ['1 mL = 1 cm³; 1 L = 1000 mL', 'yes'], ['1 lb ≈ 453.6 g; 1 kg ≈ 2.205 lb', 'rounded (use as given)'], ['1 mi ≈ 1.609 km', 'rounded (use as given)']], rowHead: false, note: 'If a problem gives you the equalities, use those exactly as given; they decide which are exact.' },
        { t: 'warn', items: [
          'Do not just multiply or divide by a number until it "looks right." Always write the units and cancel them.',
          'Cubing: (1 in/2.54 cm)<sup>3</sup> is <b>not</b> 1 in<sup>3</sup>/2.54 cm<sup>3</sup>. The 2.54 must be cubed too (16.4).',
          'Rates have a unit on the bottom as well (mi/hr). Convert the top and the bottom with <b>separate</b> factors.',
          'A defined conversion (like 60 s = 1 min) does not limit sig figs. Only the measured numbers do.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'Eliminate choices by checking the <b>direction</b>: converting to a smaller unit must make the number bigger, and converting to a larger unit must make it smaller.',
          'The common wrong answers are the factor flipped upside down, or a length factor used for a volume (not cubed). Test each choice against those.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'A rate: km/hr to m/s', problem: 'A cyclist rides at 72.0 km/hr. Express this in m/s.',
          steps: [
            { h: 'Write the given and the goal', html: 'Given: ' + g('72.0 km') + '/hr. Goal: m/s. Two units must change: km → m on top, hr → s on the bottom.' },
            { h: 'Set up the factors', html: g('72.0 km') + '/hr × ' + frac(k('1000 m'), k('1 km')) + ' × ' + frac(k('1 hr'), k('3600 s')) + '. The km cancels (bottom of factor 1), and the hr cancels (top of factor 2).', why: 'hr is on the bottom of the given, so the second factor must have hr on top.' },
            { h: 'Multiply and divide', html: '72.0 × 1000 ÷ 3600 = 20.0' },
            { h: 'Sig figs', html: 'The factors are exact. The given has 3 sig figs: ' + f('20.0 m/s') + '.' }
          ], answer: '20.0 m/s' },
        { t: 'example', title: 'Many steps', problem: 'How many seconds are there in 4.2 days?',
          steps: [
            { h: 'Plan a path', html: 'days → hr → min → s. Three factors.' },
            { h: 'Chain them', html: g('4.2 day') + ' × ' + frac(k('24 hr'), k('1 day')) + ' × ' + frac(k('60 min'), k('1 hr')) + ' × ' + frac(k('60 s'), k('1 min')) + '. Cancel day, hr and min; s is left.' },
            { h: 'Calculate', html: '4.2 × 24 × 60 × 60 = 362,880 on the calculator.' },
            { h: 'Round to 2 sig figs', html: 'The 4.2 limits the answer; every other number is exact: ' + f('3.6 × 10<sup>5</sup> s') + '.', why: 'Write it in scientific notation, because 360,000 would not show how many digits are significant.' }
          ], answer: '3.6 × 10<sup>5</sup> s' },
        { t: 'example', title: 'A cubed unit', problem: 'Convert 125 cm<sup>3</sup> to in<sup>3</sup>. (1 in = 2.54 cm)',
          steps: [
            { h: 'The factor must be cubed', html: 'cm<sup>3</sup> has three length units, so the conversion factor is (1 in / 2.54 cm)<sup>3</sup>.' },
            { h: 'Write it out', html: g('125 cm<sup>3</sup>') + ' × ' + frac(k('(1 in)<sup>3</sup>'), k('(2.54 cm)<sup>3</sup>')) + '. The cm<sup>3</sup> cancels.' },
            { h: 'Cube the numbers', html: '(2.54)<sup>3</sup> = 16.387... so the factor is 1 in<sup>3</sup> / 16.387 cm<sup>3</sup>.' },
            { h: 'Calculate', html: '125 ÷ 16.387 = 7.628, so ' + f('7.63 in<sup>3</sup>') + ' (3 sig figs).' }
          ], answer: '7.63 in<sup>3</sup>' },
        { t: 'example', title: 'A density (stretch)', problem: 'The density of iron is 7.87 g/cm<sup>3</sup>. Convert it to kg/m<sup>3</sup>.',
          steps: [
            { h: 'Two things to change', html: 'g → kg on top (a length-free change) and cm<sup>3</sup> → m<sup>3</sup> on the bottom (a cubed change).' },
            { h: 'Set up', html: g('7.87 g') + '/cm<sup>3</sup> × ' + frac(k('1 kg'), k('1000 g')) + ' × ' + frac(k('(100 cm)<sup>3</sup>'), k('(1 m)<sup>3</sup>')) + '. Check: g cancels; cm<sup>3</sup> cancels; kg/m<sup>3</sup> remains.', why: 'The cm<sup>3</sup> is on the bottom of the given, so the second factor needs cm<sup>3</sup> on top.' },
            { h: 'Calculate', html: '(100)<sup>3</sup> = 10<sup>6</sup>, so 7.87 × 10<sup>6</sup> ÷ 1000 = 7870.' },
            { h: 'Sig figs', html: f('7.87 × 10<sup>3</sup> kg/m<sup>3</sup>') + '.' }
          ], answer: '7.87 × 10<sup>3</sup> kg/m<sup>3</sup>' },
        { t: 'example', title: 'Speed and sig figs (stretch)', problem: 'A sprinter runs 100.0 m in 9.58 s. What is the speed in km/hr?',
          steps: [
            { h: 'Find the speed first', html: '100.0 m ÷ 9.58 s = 10.438... m/s. (Keep all the digits.)' },
            { h: 'Convert the unit', html: g('10.438 m') + '/s × ' + frac(k('1 km'), k('1000 m')) + ' × ' + frac(k('3600 s'), k('1 hr')) + ' = 37.578... km/hr.' },
            { h: 'Round at the end', html: '100.0 has 4 sig figs and 9.58 has 3. The fewest is 3: ' + f('37.6 km/hr') + '.', why: 'Only one rounding, at the very end.' }
          ], answer: '37.6 km/hr' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Conversion-chain builder', desc: 'Pick a problem, then add the factors one at a time. Watch which units cancel and what unit is left.',
          build: wChain, states: [
            { name: 'start of speed', set: (r) => r.__set(0, 0) }, { name: 'speed done', set: (r) => r.__set(0, 2) }, { name: 'cubed', set: (r) => r.__set(2, 1) },
            { name: 'density', set: (r) => r.__set(3, 2) }, { name: 'measured factor', set: (r) => r.__set(4, 2) }, { name: 'rounded equality', set: (r) => r.__set(5, 1) }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'To convert <b>5.0 hr to seconds</b> which set-up is correct?', choices: ['5.0 hr × (1 hr / 3600 s)', '5.0 hr × (3600 s / 1 hr)', '5.0 hr × (3600 hr / 1 s)', '5.0 hr ÷ (3600 s / 1 hr) ÷ 60'], answer: 1,
          why: 'The hr you want to cancel must be on the bottom of the factor: (3600 s / 1 hr). Then hr cancels and seconds remain.' },
        { t: 'check', q: '<b>1 in = 2.54 cm</b>. What is <b>1 in<sup>3</sup></b> in cm<sup>3</sup>?', choices: ['2.54 cm<sup>3</sup>', '7.62 cm<sup>3</sup>', '16.4 cm<sup>3</sup>', '6.45 cm<sup>3</sup>'], answer: 2,
          why: '2.54<sup>3</sup> = 16.4. Cubing both the number and the unit gives 16.4 cm³.', explain: ['The number must be cubed too.', '2.54 × 3 is not the same as 2.54 cubed.', '', 'That is 2.54 squared, for area.'] },
        { t: 'check', q: 'A student converts a speed from mi/hr to ft/s and gets a number <b>bigger</b> than the original. Is that reasonable?', choices: ['No: ft/s must give a smaller number', 'Yes: a foot is much smaller than a mile (× 5280) but a second is much smaller than an hour (÷ 3600), and the net factor is 1.47', 'Yes: it always gets bigger', 'No: it must stay the same'], answer: 1,
          why: '5280 ÷ 3600 = 1.47, so ft/s numbers are 1.47 times the mi/hr numbers. For example 30 mi/hr = 44 ft/s.' },
        { t: 'check', q: 'Which of these does <b>not</b> limit the number of sig figs in a conversion?', choices: ['1 in = 2.54 cm (defined)', 'A measured mass of 12.5 g', 'A density of 13.6 g/mL given in the problem', 'A length read from a ruler'], answer: 0,
          why: 'Defined equalities are exact. Measured values, and any equality that comes from a measurement or is given rounded, can limit sig figs.' },
        { t: 'check', q: 'Convert <b>8.00 lb</b> to kg using 1 lb = 453.6 g. How many sig figs?', choices: ['8.00 lb has 3 sig figs, and 453.6 has 4, so the answer has 3: 3.63 kg', 'The answer has 4 sig figs: 3.629 kg', 'The answer has 1 sig fig: 4 kg', 'The answer has 5 sig figs'], answer: 0,
          why: '8.00 × 453.6 ÷ 1000 = 3.6288. The fewest sig figs is 3 (from 8.00): 3.63 kg.' },
        { t: 'drill', title: 'Dimensional analysis practice', make: drillDim }
      ] }
    ]
  };

  /* ======================= TOPIC 5: READING MEASUREMENTS ======================= */
  function drillRuler(R) {
    const v = R.int(150, 940) / 100, svg = scaleBuilder('ruler', v, { w: 640, title: 'A bar against a ruler', desc: 'A bar whose right end is read against a ruler marked in millimeters.' }).b.html();
    return { q: 'The ruler is marked every 1 mm (0.1 cm). Read the length of the bar in cm, including the one estimated digit.<div class="dg">' + svg + '</div>', ans: v, tol: 0.03 / v, unit: 'cm',
      hint: 'Find the last mark the end has passed, then estimate how far to the next mark in tenths of a gap.', show: 'The end falls at about ' + MG.f(v.toFixed(2) + ' cm') + ': the digits up to tenths come from the marks, and the hundredths digit is estimated. (Answers within ±0.03 cm are accepted.)' };
  }
  const T5 = {
    id: 'u1-reading', title: 'Reading and recording measurements', summary: 'Rulers, graduated cylinders, burets, thermometers and balances: all certain digits plus one estimated digit.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'key', title: 'The one rule for every instrument', items: [
          '<b>Record every digit you can be sure of (from the marks), plus ONE estimated digit.</b>',
          'The estimated digit is <b>one decimal place beyond the smallest marks</b>: estimate to about a tenth of the gap between marks.',
          'If the level is exactly on a mark, the estimated digit is <b>0</b>, and you still write it (4.20, not 4.2).',
          'Always <b>include the unit</b>.',
          'A digital balance or meter: write <b>all the digits shown</b> (its last digit is its own estimate).'
        ] },
        { t: 'table', caption: 'Typical instruments', head: ['Instrument', 'Smallest mark', 'Record to', 'Example'], rows: [
          ['Ruler (mm marks)', '0.1 cm', '0.01 cm', '6.35 cm'], ['Graduated cylinder (1 mL marks)', '1 mL', '0.1 mL', '14.3 mL'], ['Buret (0.1 mL marks)', '0.1 mL', '0.01 mL', '12.37 mL'], ['Thermometer (1 °C marks)', '1 °C', '0.1 °C', '23.6 °C'], ['Digital balance', 'n/a', 'every digit shown', '12.346 g']], rowHead: true },
        { t: 'diagram', id: 'u1-cyl', svg: dgCylinder, caption: 'The meniscus is the curved surface of the liquid. Read the bottom of the curve, with your eye level with the surface.' },
        { t: 'diagram', id: 'u1-ruler', svg: dgRuler, caption: 'Three bars against a ruler marked in mm. Each reading has two certain decimals plus... no: one decimal from the marks (tenths of cm) and one estimated (hundredths).' },
        { t: 'warn', items: [
          'Line the object up with the <b>0 mark</b>, not with the end of the ruler (rulers often have a blank margin).',
          'Read a graduated cylinder at <b>eye level</b>. Looking from above or below shifts the reading (parallax).',
          'A <b>buret</b> numbers <b>downward</b> (0 at the top). The volume delivered is the <b>final reading minus the initial reading</b>.',
          'Do not drop the final zero: 4.50 mL shows the estimate was 0; 4.5 mL says you only knew the tenths.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'You will be shown a picture of a scale and asked for the reading. Find the smallest mark, name its value, then add one more digit. The answer choices often differ only in the last digit or in a missing zero.',
          'A reading of 3.5 vs 3.50 vs 3.500 are all different choices: pick the one with exactly one digit past the marks.',
          'Accept a small range: your estimated digit may be off by 1 from the answer key, but the certain digits cannot be.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Reading a ruler', problem: 'The right end of a rod falls about halfway between the 6.3 cm and 6.4 cm marks on a ruler marked in millimeters. Record the length.',
          steps: [
            { h: 'Find the smallest mark', html: 'Marks are every 1 mm = ' + n('0.1 cm') + '.' },
            { h: 'Certain digits', html: 'The end passed the 6.3 mark but not 6.4, so the certain digits are ' + g('6.3') + '.' },
            { h: 'Estimate one more digit', html: 'About halfway between 6.3 and 6.4 is 6.35: the estimated digit is 5.' },
            { h: 'Record', html: f('6.35 cm') + ' (3 sig figs: two certain, one estimated).' }
          ], answer: '6.35 cm' },
        { t: 'example', title: 'Exactly on a mark', problem: 'A rod ends exactly on the 4.2 cm mark of the same ruler. How should the length be recorded?',
          steps: [
            { h: 'Certain digits', html: '4.2 cm is read straight from the marks.' },
            { h: 'The estimated digit', html: 'It is exactly on the line, so the estimate is 0. We still write it.' },
            { h: 'Record', html: f('4.20 cm') + ' (3 sig figs).', why: 'Writing 4.2 would claim only tenths precision, which is less than the ruler can give.' }
          ], answer: '4.20 cm' },
        { t: 'example', title: 'Graduated cylinder', problem: 'The bottom of the meniscus in a cylinder marked every 1 mL is about three tenths of the way from the 14 mL mark to the 15 mL mark. Record the volume.',
          steps: [
            { h: 'Smallest mark and record-to place', html: 'Marks are 1 mL apart, so estimate to ' + n('0.1 mL') + '.' },
            { h: 'Read', html: 'Certain: 14. Estimated: 0.3.' },
            { h: 'Record', html: f('14.3 mL') + ' (3 sig figs).' }
          ], answer: '14.3 mL' },
        { t: 'example', title: 'Buret and subtraction', problem: 'A buret reads 3.42 mL at the start of a titration and 27.86 mL at the end. How much liquid was delivered, with the right sig figs?',
          steps: [
            { h: 'Subtract', html: 'Delivered = final − initial = ' + g('27.86') + ' − ' + g('3.42') + ' = 24.44 mL.' },
            { h: 'Apply the subtraction rule', html: 'Both readings have 2 decimal places, so the answer has 2: ' + f('24.44 mL') + ' (4 sig figs).', why: 'The buret is read to 0.01 mL, so both numbers carry hundredths.' }
          ], answer: '24.44 mL' },
        { t: 'example', title: 'Balance and thermometer', problem: 'A digital balance shows 12.346 g. A thermometer with 1 °C marks has its liquid 6 tenths of the way from 23 to 24 °C. Record both.',
          steps: [
            { h: 'Balance', html: 'Record every digit displayed: ' + f('12.346 g') + ' (5 sig figs). The last digit is the balance\'s own estimate.' },
            { h: 'Thermometer', html: 'Marks every 1 °C: certain 23, estimated 0.6, so ' + f('23.6 °C') + ' (3 sig figs).' }
          ], answer: '12.346 g and 23.6 °C' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Move the level, read the scale', desc: 'Choose an instrument and slide the level. The readout shows the certain digits, the single estimated digit and the sig figs. Tick "Hide the reading" and try it yourself first.',
          build: wRead, states: [
            { name: 'cylinder', set: (r) => r.__set('cyl', 14.3, false) }, { name: 'ruler', set: (r) => r.__set('ruler', 4.2, false) }, { name: 'ruler long', set: (r) => r.__set('ruler', 9.9, false) },
            { name: 'thermometer', set: (r) => r.__set('therm', 23.6, false) }, { name: 'buret', set: (r) => r.__set('buret', 12.37, true) }, { name: 'cylinder low', set: (r) => r.__set('cyl', 1, false) }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'A ruler is marked in millimeters. Which is a correct way to record a length?', choices: ['4.5 cm', '4.50 cm', '4.500 cm', '4 cm'], answer: 1,
          why: 'Marks are every 0.1 cm, so you give one more digit: hundredths. 4.50 cm has two certain digits (4.5) and one estimated (0).' },
        { t: 'check', q: 'A graduated cylinder has marks every 1 mL. Which reading is written correctly?', choices: ['14 mL', '14.3 mL', '14.32 mL', '14.300 mL'], answer: 1,
          why: 'Estimate one place past the marks: tenths. 14.3 mL.' },
        { t: 'check', q: 'A buret starts at 0.55 mL and ends at 18.20 mL. The volume delivered is', choices: ['17.65 mL', '17.7 mL', '18.75 mL', '17.650 mL'], answer: 0,
          why: '18.20 − 0.55 = 17.65 mL. Both readings have 2 decimal places, so the answer keeps 2.' },
        { t: 'check', q: 'You look at a graduated cylinder from slightly above the liquid. Your reading will be', choices: ['too high or too low depending on the scale: parallax error', 'exactly right', 'exact but with fewer sig figs', 'unaffected because you read the meniscus'], answer: 0,
          why: 'Not holding your eye level with the meniscus causes a parallax error, which is a mistake in the way you read.' },
        { t: 'drill', title: 'Read the ruler', make: drillRuler }
      ] }
    ]
  };

  /* ======================= TOPIC 6: ACCURACY, PRECISION, ERROR ======================= */
  function drillPE(R) {
    const acc = R.num(5, 120, 3);
    let m; do { m = +(acc * (1 + (R.int(0, 1) ? 1 : -1) * R.int(1, 9) / 100)).toPrecision(3); } while (m === acc);
    const pe = Math.abs(m - acc) / acc * 100;
    return { q: 'A student measures a quantity as <b>' + m + '</b>. The accepted value is <b>' + acc + '</b>. What is the percent error?', ans: pe, unit: '%', hint: '|measured − accepted| ÷ accepted × 100',
      show: '|' + g(m) + ' − ' + k(acc) + '| ÷ ' + k(acc) + ' × 100 = ' + Math.abs(m - acc).toPrecision(3) + ' ÷ ' + acc + ' × 100 = ' + f(MG.fmt(pe, 2) + ' %') + '. (Percent error is usually given to 2 sig figs.)' };
  }
  const T6 = {
    id: 'u1-error', title: 'Accuracy, precision and error', summary: 'Accurate vs precise, random vs systematic error, percent error and percent difference.',
    sections: [
      { title: 'Learn it', blocks: [
        { t: 'vocab', items: [
          { term: 'Accuracy', def: 'How close a measurement (or the average of measurements) is to the true or accepted value.' },
          { term: 'Precision', def: 'How close repeated measurements are to each other. You can judge it without knowing the true value.' },
          { term: 'Random error', def: 'Unpredictable small differences from trial to trial (reading a scale, tiny fluctuations). Sometimes high, sometimes low. Repeating trials and averaging reduces it.' },
          { term: 'Systematic error', def: 'An error that pushes every result the same way: a balance that is not zeroed, a miscalibrated thermometer. Repeating does not fix it; you must find and correct the cause.' }
        ] },
        { t: 'diagram', id: 'u1-targets', svg: dgTargets, caption: 'Think of darts. Tight cluster = precise. Centered on the bullseye (on average) = accurate.' },
        { t: 'key', title: 'Formulas and ideas', items: [
          '<b>Percent error = |experimental − accepted| ÷ accepted × 100.</b> Use it when there is an accepted (true) value.',
          '<b>Percent difference = |a − b| ÷ ((a + b) ÷ 2) × 100.</b> Use it to compare two experimental values when neither is the accepted one.',
          '<b>Average (mean) = sum of values ÷ number of values.</b> Add with the decimal-place rule; the count is exact and does not limit sig figs, so the mean is reported to the same decimal place as the data.',
          '<b>Precise but not accurate</b> usually points to a <b>systematic</b> error. <b>Accurate on average but not precise</b> points to large <b>random</b> error.',
          'Percent error is normally written with 1 or 2 sig figs: the error itself is only roughly known.'
        ] },
        { t: 'warn', items: [
          'Accurate and precise are <b>not</b> the same thing. You can be precise (all trials agree) and still wrong (all too high).',
          'Percent error is always written as a positive number (use the absolute value). Do not divide by the experimental value; divide by the <b>accepted</b> value.',
          'Human mistakes such as spilling a sample or misreading a scale are <b>blunders</b>, not random error. Redo the trial.'
        ] },
        { t: 'tip', title: 'On the test', items: [
          'Picture the dartboard. "Close together" is precision; "close to the center" is accuracy. Decide each separately.',
          'If every trial is above the accepted value by about the same amount, pick <b>systematic error</b>. If trials scatter both above and below, pick <b>random error</b>.',
          'When a percent error is asked, check the choices for the one that divided by the accepted value and used the absolute value.'
        ] }
      ] },
      { title: 'Worked examples', blocks: [
        { t: 'example', title: 'Percent error', problem: 'A student measures the density of aluminum as 2.82 g/cm<sup>3</sup>. The accepted value is 2.70 g/cm<sup>3</sup>. Find the percent error.',
          steps: [
            { h: 'Write the formula', html: 'percent error = |experimental − accepted| ÷ accepted × 100' },
            { h: 'Substitute', html: '|' + g('2.82') + ' − ' + k('2.70') + '| ÷ ' + k('2.70') + ' × 100 = 0.12 ÷ 2.70 × 100.' },
            { h: 'Calculate and round', html: '= 4.444...: ' + f('4.4 %') + ' (2 sig figs).', why: 'The difference 0.12 has only 2 sig figs, so 2 is the honest number to keep.' }
          ], answer: '4.4 %' },
        { t: 'example', title: 'Accurate or precise?', problem: 'The accepted boiling point of ethanol is 78.4 °C. Student A records 78.1, 78.5, 78.3, 78.4 °C. Student B records 80.1, 80.2, 80.1, 80.1 °C. Who is more accurate, and who is more precise?',
          steps: [
            { h: 'Average each set', html: 'A: (78.1 + 78.5 + 78.3 + 78.4) ÷ 4 = 313.3 ÷ 4 = 78.325 → ' + f('78.3 °C') + '.<br>B: 320.5 ÷ 4 = 80.125 → ' + f('80.1 °C') + '. (The 4 is an exact count; keep 1 decimal place.)' },
            { h: 'Accuracy: compare with 78.4', html: 'A: |78.3 − 78.4| ÷ 78.4 × 100 = 0.13 %. B: |80.1 − 78.4| ÷ 78.4 × 100 = 2.2 %. A is far more <b>accurate</b>.' },
            { h: 'Precision: compare the spread', html: 'A ranges from 78.1 to 78.5 (spread 0.4 °C). B ranges 80.1 to 80.2 (spread 0.1 °C). B is more <b>precise</b>.', why: 'B is a tight cluster away from the bullseye: precise but not accurate. Likely a systematic error (for example a thermometer reading 1.7 °C high).' }
          ], answer: 'A is more accurate; B is more precise (and has a likely systematic error)' },
        { t: 'example', title: 'Percent difference and classifying errors', problem: 'Two trials give masses of 5.12 g and 5.20 g. (a) Find the percent difference. (b) A balance that was not zeroed read +0.15 g on every measurement: what kind of error is that?',
          steps: [
            { h: '(a) Formula', html: '|5.20 − 5.12| ÷ ((5.20 + 5.12) ÷ 2) × 100' },
            { h: 'Calculate', html: '0.08 ÷ 5.16 × 100 = 1.55...: ' + f('1.6 %') + ' (2 sig figs from 0.08).' },
            { h: '(b) Classify', html: 'Every reading is off by the same amount in the same direction: a ' + f('systematic') + ' error. Averaging more trials would not remove it; zeroing (taring) the balance would.' }
          ], answer: '(a) 1.6 %; (b) systematic error' },
        { t: 'example', title: 'Average and sig figs', problem: 'Three trials give 12.45 mL, 12.51 mL and 12.48 mL. Report the average.',
          steps: [
            { h: 'Add', html: '12.45 + 12.51 + 12.48 = 37.44 mL (2 decimal places).' },
            { h: 'Divide by the exact count', html: '37.44 ÷ 3 = 12.48 mL. The 3 does not limit sig figs.' },
            { h: 'Report', html: f('12.48 mL') + '. The mean is kept to the same decimal place as the data.' }
          ], answer: '12.48 mL' }
      ] },
      { title: 'Explore', blocks: [
        { t: 'widget', title: 'Trials versus the accepted value', desc: 'Enter your trial results and the accepted value. See the mean, the spread, the percent error and a verdict on accuracy and precision.',
          build: wError, states: [
            { name: 'accurate and precise', set: (r) => r.__set('25.12, 25.09, 25.11, 25.10', '25.00') }, { name: 'precise not accurate', set: (r) => r.__set('26.12, 26.09, 26.11, 26.10', '25.00') },
            { name: 'accurate not precise', set: (r) => r.__set('21.1, 28.4, 24.6, 25.9', '25.0') }, { name: 'duplicates', set: (r) => r.__set('5.0, 5.0, 5.0, 5.0', '5.0') }, { name: 'bad input', set: (r) => r.__set('x', '0') }] }
      ] },
      { title: 'Practice', blocks: [
        { t: 'check', q: 'Four trials give 9.81, 9.80, 9.82 and 9.81 m/s². The accepted value is 9.80 m/s². These results are', choices: ['precise and accurate', 'precise but not accurate', 'accurate but not precise', 'neither'], answer: 0,
          why: 'The trials agree closely (precise), and the mean 9.81 is within 0.1 % of 9.80 (accurate).' },
        { t: 'check', q: 'A thermometer reads 2 °C too high every time. This is', choices: ['random error', 'systematic error', 'a blunder only', 'poor precision'], answer: 1,
          why: 'A constant offset in one direction is a systematic error.' },
        { t: 'check', q: 'Which formula is percent error?', choices: ['|experimental − accepted| ÷ experimental × 100', '|experimental − accepted| ÷ accepted × 100', '(experimental − accepted) ÷ accepted', 'accepted ÷ experimental × 100'], answer: 1,
          why: 'Divide by the accepted value, take the absolute value, then multiply by 100.' },
        { t: 'check', q: 'Repeating a measurement many times and averaging mainly reduces', choices: ['systematic error', 'random error', 'both equally', 'neither'], answer: 1,
          why: 'Random errors scatter in both directions and partly cancel in the average. A systematic offset remains.' },
        { t: 'drill', title: 'Percent error', make: drillPE }
      ] }
    ]
  };

  MG.registerUnit({
    id: 'u1', num: 1, short: 'Measurement', title: 'Measurement, Significant Figures and Dimensional Analysis', color: '#2457d6',
    tagline: 'How to measure, record and calculate with numbers so that every digit you write is honest.',
    skills: [
      'Count the <b>significant figures</b> in any number, including zeros and scientific notation',
      '<b>Round</b> correctly and carry the right number of sig figs through multiplication, division, addition and subtraction',
      'Use <b>metric prefixes</b> (giga to nano) and convert between them',
      'Solve multi-step conversions with <b>dimensional analysis</b>, including rates and squared or cubed units',
      '<b>Read</b> a ruler, graduated cylinder, buret, thermometer and balance to the correct digit',
      'Explain <b>accuracy</b> vs <b>precision</b>, classify errors and calculate <b>percent error</b>'
    ],
    topics: [T1, T2, T3, T4, T5, T6]
  });
})();
