/* core.js: the shared machinery of the Mid-Term Study Guide.
 * Unit files call MG.registerUnit({...}) with plain data (see CONTENT-GUIDE.md); this file turns the data into pages.
 * It also provides the small helper functions the unit files use to write chemistry text (MG.fm, MG.g, MG.frac ...). */
(function (root) {
  'use strict';
  const MG = root.MG = { units: [], byId: {} };
  const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => Array.from((e || document).querySelectorAll(s));

  /* ================= small DOM helper ================= */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'html') el.innerHTML = v; else if (k === 'text') el.textContent = v; else if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c === null || c === undefined || c === false) continue; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
    return el;
  }
  MG.h = h; MG.$ = $; MG.$$ = $$;

  /* ================= text helpers for writing chemistry ================= */
  const minus = (s) => String(s).replace(/-/g, '−');
  /* formula with subscripts and charges:  MG.fm('Al2(SO4)3')  MG.fm('SO4^2-')  MG.fm('Ca^2+')  MG.fm('CuSO4·5H2O') */
  MG.fm = (s) => String(s).replace(/\^(\{[^}]*\}|\d*[+\-−]|[+\-−])/g, (m, a) => '<sup>' + minus(a.replace(/[{}]/g, '')) + '</sup>')
    .replace(/([A-Za-z\)\]])(\d+)/g, (m, a, d) => a + '<sub>' + d + '</sub>');
  /* scientific notation:  MG.sci(6.022, 23) -> 6.022 × 10²³ */
  MG.sci = (m, e) => m + ' × 10<sup>' + minus(e) + '</sup>';
  /* the four color roles. Each has its own underline style too, so color is never the only signal. */
  MG.g = (s) => '<span class="r g">' + s + '</span>';   // given (a number from the problem)
  MG.f = (s) => '<span class="r f">' + s + '</span>';   // find (what is asked) / final answer
  MG.k = (s) => '<span class="r k">' + s + '</span>';   // looked up (molar mass, constant, conversion factor)
  MG.n = (s) => '<span class="r n">' + s + '</span>';   // count / key idea
  MG.cx = (s) => '<span class="cx">' + s + '</span>';   // a unit that cancels (struck through)
  MG.frac = (top, bot) => '<span class="frac"><span class="top">' + top + '</span><span class="bot">' + bot + '</span></span>';
  MG.eq = (s) => '<span class="eqn">' + s + '</span>';  // an equation on its own centered line
  MG.arrow = '→'; MG.eqarrow = '⇌';

  /* number helpers (from the shared chemistry engine) */
  const C = root.MolesChem;
  MG.chem = C;
  MG.sigFigs = (x) => C.sigFigs(String(x));
  /* format a number to n significant figures, switching to scientific notation when it should: returns html */
  MG.fmt = (x, n) => C.fmtVal(x, n || 3).html;
  MG.fmtText = (x, n) => C.fmtVal(x, n || 3).text;
  MG.round = (x, n) => C.roundSig(x, n || 3);
  MG.molarMass = (f) => { const p = C.parseFormula(f); if (!p.ok) throw new Error('bad formula ' + f); return C.molarMass(f); };

  /* ================= random numbers for the practice generators ================= */
  MG.rand = {
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    /* a random number with exactly n sig figs between lo and hi, e.g. rand.num(1, 9, 3) -> 4.27 */
    num: (lo, hi, n) => { const x = lo + Math.random() * (hi - lo); return C.roundSig(x, n || 3); },
    shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    pickN: (arr, n) => MG.rand.shuffle(arr).slice(0, n)
  };

  /* a unit file can add its own CSS (once):  MG.addStyle('.my-class { ... }') */
  MG.addStyle = (css) => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); };

  /* ================= progress ================= */
  const KEY = 'honors-midterm-guide-v1';
  let mem = { checks: {}, examples: {}, visited: {}, settings: {} };
  try { const raw = localStorage.getItem(KEY); if (raw) mem = Object.assign(mem, JSON.parse(raw)); } catch (e) { /* private mode */ }
  const Store = MG.store = {
    save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* ignore */ } },
    check(id, ok) { if (mem.checks[id] === undefined) { mem.checks[id] = ok ? 1 : 0; this.save(); } },
    checked(id) { return mem.checks[id]; },
    example(id) { if (!mem.examples[id]) { mem.examples[id] = 1; this.save(); } },
    visit(id) { if (!mem.visited[id]) { mem.visited[id] = 1; this.save(); } },
    setting(k, v) { if (v === undefined) return mem.settings[k]; mem.settings[k] = v; this.save(); },
    reset() { mem = { checks: {}, examples: {}, visited: {}, settings: mem.settings }; this.save(); }
  };

  /* ================= registering content ================= */
  MG.registerUnit = function (u) {
    u.topics.forEach((t) => {
      if (!t.sections) t.sections = [{ id: 'learn', title: 'Learn it', blocks: t.blocks || [] }];
      t.sections.forEach((s) => { s.id = s.id || s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'); });
      t.unit = u;
    });
    const i = MG.units.findIndex((x) => x.id === u.id);
    if (i >= 0) MG.units[i] = u; else MG.units.push(u);
    MG.byId[u.id] = u;
  };
  const ordered = () => MG.units.slice().sort((a, b) => (a.id === 'ref') - (b.id === 'ref') || (a.num - b.num));

  /* ================= block renderers ================= */
  const R = {};
  let widgetSeq = 0;
  function renderBlocks(blocks, into, ctx) { (blocks || []).forEach((b, i) => { const n = renderBlock(b, Object.assign({}, ctx, { idx: (ctx.idx ? ctx.idx + '.' : '') + i })); if (n) into.appendChild(n); }); return into; }
  function renderBlock(b, ctx) {
    if (typeof b === 'string') return h('p', { html: b });
    const f = R[b.t]; if (!f) return h('p', { class: 'bad', text: 'Unknown block type: ' + b.t });
    try { return f(b, ctx); } catch (e) { console.error('Block failed', b.t, e); return h('p', { class: 'bad', text: 'This block could not be drawn (' + b.t + ': ' + e.message + ').' }); }
  }
  R.p = (b) => h('p', { html: b.html });
  R.h = (b) => h('h3', { class: 'sub', html: b.html });
  R.html = (b) => h('div', { html: b.html });
  R.key = (b) => h('section', { class: 'box key' }, h('h4', { text: b.title || 'Key ideas' }), h('ul', { html: b.items.map((x) => '<li>' + x + '</li>').join('') }));
  R.rule = (b) => h('section', { class: 'box rule' }, b.title ? h('h4', { text: b.title }) : null, h('div', { html: b.html }));
  R.warn = (b) => h('section', { class: 'box warn' }, h('h4', { text: b.title || 'Watch out' }), b.items ? h('ul', { html: b.items.map((x) => '<li>' + x + '</li>').join('') }) : h('p', { html: b.html }));
  R.tip = (b) => h('section', { class: 'box tip' }, h('h4', { text: b.title || 'Test tip' }), b.items ? h('ul', { html: b.items.map((x) => '<li>' + x + '</li>').join('') }) : h('p', { html: b.html }));
  R.vocab = (b) => h('dl', { class: 'vocab' }, ...b.items.map((v) => h('div', null, h('dt', { html: v.term }), h('dd', { html: v.def }))));
  R.table = (b) => h('div', { class: 'tablewrap' }, h('table', { class: 'dt' }, b.caption ? h('caption', { html: b.caption }) : null,
    h('thead', null, h('tr', { html: b.head.map((x) => '<th scope="col">' + x + '</th>').join('') })),
    h('tbody', { html: b.rows.map((r) => '<tr>' + r.map((x, i) => (i === 0 && b.rowHead ? '<th scope="row">' + x + '</th>' : '<td>' + x + '</td>')).join('') + '</tr>').join('') })),
    b.note ? h('p', { class: 'note', html: b.note }) : null);
  R.cols = (b, ctx) => h('div', { class: 'cols c' + b.cols.length }, ...b.cols.map((c) => renderBlocks(c, h('div', { class: 'col' }), ctx)));
  R.more = (b, ctx) => { const d = h('details', { class: 'more' }, h('summary', { html: b.title })); renderBlocks(b.blocks, d, ctx); return d; };
  R.diagram = (b) => {
    const svg = typeof b.svg === 'function' ? b.svg() : b.svg;
    return h('figure', { class: 'diagram', 'data-diagram': b.id || '' }, h('div', { class: 'dg', html: svg }), b.caption ? h('figcaption', { html: b.caption }) : null);
  };
  R.example = (b, ctx) => {
    const id = ctx.topic + ':ex' + ctx.idx, steps = b.steps; let shown = 1;
    const list = h('ol', { class: 'steps', 'aria-live': 'polite' }), btnNext = h('button', { class: 'btn primary' }), btnAll = h('button', { class: 'btn' , text: 'Show all steps' }), btnReset = h('button', { class: 'btn ghost', text: 'Start over' });
    const answer = h('div', { class: 'ans', hidden: true });
    const draw = () => {
      list.innerHTML = '';
      steps.slice(0, shown).forEach((s, i) => list.appendChild(h('li', { class: 'step' + (i === shown - 1 ? ' latest' : '') }, h('div', { class: 'sn', 'aria-hidden': 'true', text: i + 1 }),
        h('div', { class: 'sb' }, h('h5', { html: s.h }), h('div', { html: s.html }), s.why ? h('p', { class: 'why', html: s.why }) : null))));
      const done = shown >= steps.length;
      answer.hidden = !done; if (done) { answer.innerHTML = '<b>Answer:</b> ' + b.answer; Store.example(id); }
      btnNext.textContent = done ? 'All steps shown' : 'Next step (' + shown + ' of ' + steps.length + ')'; btnNext.disabled = done; btnAll.disabled = done; btnReset.disabled = shown === 1;
    };
    btnNext.onclick = () => { shown = Math.min(steps.length, shown + 1); draw(); };
    btnAll.onclick = () => { shown = steps.length; draw(); };
    btnReset.onclick = () => { shown = 1; draw(); };
    draw();
    return h('section', { class: 'box example', 'data-example': id }, h('h4', { html: '<span class="tagx">Worked example</span> ' + b.title }), h('div', { class: 'prob', html: b.problem }), list, answer, h('div', { class: 'btns' }, btnNext, btnAll, btnReset));
  };
  R.check = (b, ctx) => {
    const id = ctx.topic + ':c' + ctx.idx, wrap = h('section', { class: 'box check', 'data-check': id });
    const opts = h('div', { class: 'choices', role: 'group', 'aria-label': 'Answer choices' }), fb = h('div', { class: 'fb', 'aria-live': 'polite' });
    wrap.appendChild(h('h4', null, h('span', { class: 'tagx', text: 'Quick check' }), ' ', h('span', { html: b.q })));
    b.choices.forEach((c, i) => opts.appendChild(h('button', { class: 'choice', 'data-i': i, onclick: () => pick(i) }, h('span', { class: 'letter', text: 'ABCDEF'[i] }), h('span', { html: c }))));
    const pick = (i) => {
      if (wrap.dataset.done) return;
      const ok = i === b.answer; wrap.dataset.done = '1'; Store.check(id, ok);
      $$('.choice', opts).forEach((el, j) => { el.disabled = true; if (j === b.answer) el.classList.add('right'); else if (j === i) el.classList.add('wrong'); });
      fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.innerHTML = '<b>' + (ok ? 'Correct. ' : 'Not quite. ') + '</b>' + (b.explain && b.explain[i] && !ok ? b.explain[i] + ' ' : '') + b.why;
      fb.appendChild(h('button', { class: 'btn small', text: 'Try again', onclick: () => { delete wrap.dataset.done; fb.innerHTML = ''; fb.className = 'fb'; $$('.choice', opts).forEach((el) => { el.disabled = false; el.classList.remove('right', 'wrong'); }); } }));
    };
    wrap.appendChild(opts); wrap.appendChild(fb); return wrap;
  };
  /* parse what a student typed: 1.5e3, 1.5x10^3, 1.5 × 10³, 0,5 -> number (NaN if it is not one) */
  const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  MG.parseNum = (s) => {
    s = String(s).trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '');
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => 'e' + m.split('').map((c) => c === '⁻' ? '-' : SUPD.indexOf(c)).join(''));
    s = s.replace(/[x×*]10\^?\(?(-?\d+)\)?/i, 'e$1').replace(/^10\^?(-?\d+)$/, '1e$1');
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? parseFloat(s) : NaN;
  };
  const norm = (s) => String(s).toLowerCase().replace(/[\s_·.,]/g, '').replace(/[₀-₉]/g, (c) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPD.indexOf(c)).replace(/[−–]/g, '-').replace(/[()]/g, (c) => c);
  R.drill = (b, ctx) => {
    const id = ctx.topic + ':d' + ctx.idx, wrap = h('section', { class: 'box drill', 'data-drill': id });
    let cur = null;
    const body = h('div', { class: 'dbody' });
    const draw = () => {
      cur = b.make(MG.rand); body.innerHTML = '';
      const fb = h('div', { class: 'fb', 'aria-live': 'polite' }), sol = h('div', { class: 'sol', hidden: true, html: cur.show || '' }), hint = h('div', { class: 'hint', hidden: true, html: cur.hint || '' });
      body.appendChild(h('div', { class: 'q', html: cur.q }));
      let input;
      const grade = (given) => {
        let ok = false;
        if (cur.choices) ok = given === cur.ans;
        else if (typeof cur.ans === 'number') { const v = MG.parseNum(given); ok = isFinite(v) && Math.abs(v - cur.ans) <= Math.abs(cur.ans) * (cur.tol || 0.012) + 1e-12; if (!isFinite(v)) { fb.className = 'fb no'; fb.textContent = 'Type a number (for example 0.428 or 1.2e5).'; return; } }
        else ok = [].concat(cur.ans).some((a) => norm(a) === norm(given));
        Store.check(id + ':' + Date.now(), ok);
        fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.innerHTML = ok ? '<b>Correct.</b> ' + (cur.after || '') : '<b>Not yet.</b> Check your setup and try again, or open the hint.';
        if (ok) sol.hidden = false;
      };
      if (cur.choices) {
        const opts = h('div', { class: 'choices' });
        cur.choices.forEach((c, i) => opts.appendChild(h('button', { class: 'choice', onclick: () => { grade(i); $$('.choice', opts)[i].classList.add(i === cur.ans ? 'right' : 'wrong'); } }, h('span', { class: 'letter', text: 'ABCDEF'[i] }), h('span', { html: c }))));
        body.appendChild(opts);
      } else {
        input = h('input', { type: 'text', class: 'ans-in', 'aria-label': 'Your answer', autocomplete: 'off', inputmode: typeof cur.ans === 'number' ? 'decimal' : 'text', placeholder: typeof cur.ans === 'number' ? 'number' : 'answer' });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') grade(input.value); });
        body.appendChild(h('div', { class: 'ansrow' }, input, cur.unit ? h('span', { class: 'unit', html: cur.unit }) : null, h('button', { class: 'btn primary', text: 'Check', onclick: () => grade(input.value) })));
      }
      body.appendChild(fb);
      body.appendChild(h('div', { class: 'btns' }, cur.hint ? h('button', { class: 'btn small', text: 'Hint', onclick: () => { hint.hidden = !hint.hidden; } }) : null,
        h('button', { class: 'btn small', text: 'Show solution', onclick: () => { sol.hidden = false; } }), h('button', { class: 'btn small ghost', text: 'New numbers', onclick: draw })));
      body.appendChild(hint); body.appendChild(sol);
    };
    draw();
    return wrap.appendChild(h('h4', null, h('span', { class: 'tagx', text: 'Practice' }), ' ', h('span', { html: b.title || 'Try one' }))) && wrap.appendChild(body) && wrap;
  };
  R.widget = (b, ctx) => {
    const box = h('section', { class: 'box widget', 'data-widget': b.id || 'w' + (++widgetSeq) });
    box.appendChild(h('h4', null, h('span', { class: 'tagx', text: 'Explore' }), ' ', h('span', { html: b.title })));
    if (b.desc) box.appendChild(h('p', { class: 'wdesc', html: b.desc }));
    const body = h('div', { class: 'wbody' }); box.appendChild(body);
    b.build(body, MG); box.__states = b.states || [];
    return box;
  };

  /* ================= widget control helpers ================= */
  MG.ctl = {
    slider(label, min, max, step, value, onInput, fmt) {
      const out = h('output', { text: fmt ? fmt(value) : value }), inp = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
      inp.addEventListener('input', () => { const v = +inp.value; out.textContent = fmt ? fmt(v) : v; onInput(v); });
      const el = h('label', { class: 'ctl' }, h('span', { class: 'lab', html: label }), inp, out); el.input = inp; return el;
    },
    select(label, options, value, onChange) {
      const s = h('select', { 'aria-label': label }, ...options.map((o) => h('option', { value: o.v === undefined ? o : o.v, text: o.t === undefined ? o : o.t })));
      s.value = value; s.addEventListener('change', () => onChange(s.value));
      const el = h('label', { class: 'ctl' }, h('span', { class: 'lab', html: label }), s); el.input = s; return el;
    },
    number(label, value, onInput, o) {
      o = o || {}; const i = h('input', { type: 'number', value, step: o.step || 'any', min: o.min, max: o.max, 'aria-label': label, class: 'numin' });
      i.addEventListener('input', () => onInput(parseFloat(i.value)));
      const el = h('label', { class: 'ctl' }, h('span', { class: 'lab', html: label }), i, o.unit ? h('span', { class: 'unit', html: o.unit }) : null); el.input = i; return el;
    },
    button(label, onClick, cls) { return h('button', { class: 'btn ' + (cls || ''), text: label, onclick: onClick }); },
    row(...kids) { return h('div', { class: 'ctlrow' }, ...kids); }
  };

  /* ================= unit quiz ================= */
  function collect(blocks, out) { (blocks || []).forEach((b) => { if (!b || typeof b === 'string') return; if (b.t === 'check') out.push(b); if (b.blocks) collect(b.blocks, out); if (b.cols) b.cols.forEach((c) => collect(c, out)); }); return out; }
  function unitQuiz(u) {
    const qs = [];
    u.topics.forEach((t) => t.sections.forEach((s) => collect(s.blocks, qs)));
    const order = MG.rand.shuffle(qs); let i = 0, score = 0; const missed = [];
    const wrap = h('div', { class: 'quiz' });
    const draw = () => {
      wrap.innerHTML = '';
      if (i >= order.length) {
        wrap.appendChild(h('h3', { text: 'Unit ' + u.num + ' quiz: ' + score + ' of ' + order.length }));
        wrap.appendChild(h('p', { html: missed.length ? 'Review these before moving on:' : 'A perfect run. Try the next unit.' }));
        if (missed.length) wrap.appendChild(h('ul', { html: missed.map((m) => '<li>' + m.q + '<br><small>' + m.choices[m.answer] + '</small></li>').join('') }));
        wrap.appendChild(h('button', { class: 'btn primary', text: 'Take it again', onclick: () => { i = 0; score = 0; missed.length = 0; order.splice(0, order.length, ...MG.rand.shuffle(order)); draw(); } })); return;
      }
      const q = order[i], fb = h('div', { class: 'fb', 'aria-live': 'polite' }), opts = h('div', { class: 'choices' });
      wrap.appendChild(h('p', { class: 'progress', text: 'Question ' + (i + 1) + ' of ' + order.length }));
      wrap.appendChild(h('h4', { html: q.q }));
      q.choices.forEach((c, k) => opts.appendChild(h('button', { class: 'choice', onclick: () => {
        const ok = k === q.answer; if (ok) score++; else missed.push(q);
        $$('.choice', opts).forEach((el, j) => { el.disabled = true; if (j === q.answer) el.classList.add('right'); else if (j === k) el.classList.add('wrong'); });
        fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.innerHTML = '<b>' + (ok ? 'Correct. ' : 'Not quite. ') + '</b>' + q.why;
        fb.appendChild(h('button', { class: 'btn primary small', text: i + 1 >= order.length ? 'See score' : 'Next question', onclick: () => { i++; draw(); } }));
      } }, h('span', { class: 'letter', text: 'ABCDEF'[k] }), h('span', { html: c }))));
      wrap.appendChild(opts); wrap.appendChild(fb);
    };
    draw();
    return h('section', { class: 'box quizbox' }, h('h4', null, h('span', { class: 'tagx', text: 'Unit quiz' }), ' Mixed questions from every topic in this unit (' + qs.length + ')'), wrap);
  }

  /* ================= progress numbers ================= */
  function topicProgress(t) {
    const ids = []; t.sections.forEach((s) => { const cs = []; collect(s.blocks, cs); });
    // checks are keyed topic:c<idx>; count how many of this topic's checks have been answered
    let total = 0, done = 0;
    t.sections.forEach((s) => { const walk = (blocks, pre) => (blocks || []).forEach((b, i) => { if (!b || typeof b === 'string') return; const k = pre + i; if (b.t === 'check') { total++; if (Store.checked(t.id + ':c' + k) !== undefined) done++; } if (b.blocks) walk(b.blocks, k + '.'); if (b.cols) b.cols.forEach((c) => walk(c, k + '.')); }); walk(s.blocks, ''); });
    return { total, done };
  }
  MG.topicProgress = topicProgress;

  /* ================= search ================= */
  const strip = (s) => String(s).replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ');
  function textOf(x, out) { if (typeof x === 'string') out.push(strip(x)); else if (Array.isArray(x)) x.forEach((y) => textOf(y, out)); else if (x && typeof x === 'object') for (const k in x) if (k !== 'svg' && k !== 'build' && k !== 'make' && k !== 'states' && k !== 'id' && k !== 't') textOf(x[k], out); return out; }
  let index = null;
  function buildIndex() {
    index = [];
    ordered().forEach((u) => u.topics.forEach((t) => t.sections.forEach((s) => index.push({ u, t, s, hay: (t.title + ' ' + (t.summary || '') + ' ' + s.title + ' ' + textOf(s.blocks, []).join(' ')).toLowerCase(), title: t.title + ' · ' + s.title }))));
  }
  function search(q) {
    if (!index) buildIndex();
    const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
    return index.map((e) => { let sc = 0; for (const w of words) { const i = e.hay.indexOf(w); if (i < 0) return null; sc += (e.t.title.toLowerCase().indexOf(w) >= 0 ? 10 : 0) + (e.s.title.toLowerCase().indexOf(w) >= 0 ? 4 : 0) + 1; } return { e, sc }; })
      .filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 12).map((r) => r.e);
  }
  MG.search = search;

  /* ================= router and pages ================= */
  const page = () => $('#page');
  const setTitle = (s) => { document.title = s ? s + ' · Mid-Term Study Guide' : 'Honors Chemistry Mid-Term Study Guide'; };
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  MG.go = go;

  function drawTabs(active) {
    const nav = $('#tabs'); nav.innerHTML = '';
    nav.appendChild(h('a', { href: '#/', class: 'tab' + (active === 'home' ? ' on' : ''), 'aria-current': active === 'home' ? 'page' : null }, h('span', { class: 'tn', text: '⌂' }), h('span', { class: 'tt', text: 'Home' })));
    ordered().forEach((u) => {
      const tp = u.topics.reduce((a, t) => { const p = topicProgress(t); return { total: a.total + p.total, done: a.done + p.done }; }, { total: 0, done: 0 });
      nav.appendChild(h('a', { href: '#/' + u.id, class: 'tab' + (active === u.id ? ' on' : ''), 'aria-current': active === u.id ? 'page' : null, 'data-unit': u.id, style: '--uc:' + (u.color || 'var(--accent)') },
        h('span', { class: 'tn', text: u.id === 'ref' ? 'R' : u.num }), h('span', { class: 'tt', text: u.short || u.title }), tp.total ? h('span', { class: 'tp', 'aria-label': tp.done + ' of ' + tp.total + ' quick checks answered', style: '--p:' + Math.round(100 * tp.done / tp.total) + '%' }) : null));
    });
    nav.appendChild(h('a', { href: '#/cheat', class: 'tab' + (active === 'cheat' ? ' on' : ''), 'aria-current': active === 'cheat' ? 'page' : null }, h('span', { class: 'tn', text: '≡' }), h('span', { class: 'tt', text: 'Cheat sheet' })));
  }

  function homePage() {
    setTitle('');
    const el = h('div', { class: 'home' });
    el.appendChild(h('div', { class: 'hero' }, h('h1', { text: 'Honors Chemistry Mid-Term Study Guide' }),
      h('p', { html: 'Everything on the mid-term in one place. Pick a unit tab above, then a topic. Each topic is split into short sections (<b>Learn it</b>, <b>Worked examples</b>, <b>Practice</b>) so you only see one small piece at a time.' })));
    el.appendChild(h('div', { class: 'howto' },
      h('div', null, h('b', { text: '1. Learn it' }), h('p', { text: 'Short explanations, diagrams and tables with the key rules.' })),
      h('div', null, h('b', { text: '2. Watch a worked example' }), h('p', { text: 'Step through each solution one step at a time, with the reason for each step.' })),
      h('div', null, h('b', { text: '3. Check yourself' }), h('p', { text: 'Quick checks and practice problems with new numbers every time. Finish with the unit quiz.' }))));
    const grid = h('div', { class: 'ugrid' });
    ordered().forEach((u) => {
      grid.appendChild(h('a', { class: 'ucard', href: '#/' + u.id, style: '--uc:' + (u.color || 'var(--accent)') }, h('div', { class: 'un', text: u.id === 'ref' ? 'Reference' : 'Unit ' + u.num }), h('h2', { text: u.title }),
        h('p', { class: 'tag', html: u.tagline || '' }), h('ul', { html: u.topics.map((t) => '<li>' + t.title + '</li>').join('') })));
    });
    el.appendChild(grid);
    el.appendChild(h('section', { class: 'box tip' }, h('h4', { text: 'How to study with this guide' }), h('ul', { html:
      '<li>Start with the unit you feel least sure about. The topic list on every unit shows a checkmark when you have answered all of its quick checks.</li>' +
      '<li>Do not just read the worked examples. Cover the next step, predict it, then reveal it.</li>' +
      '<li>Use <b>New numbers</b> on practice problems until you can do them without the hint.</li>' +
      '<li>The mid-term gives you a periodic table, an equation sheet, and the solubility rules and activity series. Learn where things are on them (see the Reference tab), and bring a calculator.</li>' +
      '<li>Use the search box (press <kbd>/</kbd>) to jump to any term. The Cheat sheet tab collects every unit\'s key ideas on one printable page.</li>' })));
    el.appendChild(h('p', { class: 'foot' }, 'Progress is saved on this device only. ', h('button', { class: 'btn small ghost', text: 'Reset my progress', onclick: () => { if (confirm('Clear all saved quick-check progress on this device?')) { Store.reset(); route(); } } })));
    return el;
  }

  function unitPage(u, tid, sid) {
    const t = u.topics.find((x) => x.id === tid) || null, el = h('div', { class: 'unit', style: '--uc:' + (u.color || 'var(--accent)') });
    setTitle((u.id === 'ref' ? '' : 'Unit ' + u.num + ': ') + u.title);
    el.appendChild(h('div', { class: 'uhead' }, h('div', { class: 'ubadge', text: u.id === 'ref' ? 'Ref' : u.num }), h('div', null, h('h1', { text: u.title }), h('p', { class: 'tag', html: u.tagline || '' }))));
    // sub-units: one pill per topic
    const pills = h('nav', { class: 'topics', 'aria-label': 'Topics in this unit' });
    pills.appendChild(h('a', { href: '#/' + u.id, class: 'pill' + (!t ? ' on' : ''), 'aria-current': !t ? 'page' : null, text: 'Overview' }));
    u.topics.forEach((x, i) => { const p = topicProgress(x); pills.appendChild(h('a', { href: '#/' + u.id + '/' + x.id, class: 'pill' + (t === x ? ' on' : ''), 'aria-current': t === x ? 'page' : null }, h('span', { class: 'pn', text: (u.id === 'ref' ? '' : (u.num + '.' + (i + 1))) }), h('span', { text: x.title }), p.total && p.done === p.total ? h('span', { class: 'tick', 'aria-label': 'all quick checks answered', text: '✓' }) : null)); });
    el.appendChild(pills);
    if (!t) {
      const ov = h('div', { class: 'overview' });
      if (u.skills && u.skills.length) ov.appendChild(h('section', { class: 'box key' }, h('h4', { text: 'By the end of this unit you should be able to' }), h('ul', { html: u.skills.map((x) => '<li>' + x + '</li>').join('') })));
      const cards = h('div', { class: 'tcards' });
      u.topics.forEach((x, i) => { const p = topicProgress(x); cards.appendChild(h('a', { class: 'tcard', href: '#/' + u.id + '/' + x.id }, h('div', { class: 'tn', text: u.id === 'ref' ? '' : u.num + '.' + (i + 1) }), h('div', null, h('h3', { text: x.title }), h('p', { html: x.summary || '' }), h('small', { text: x.sections.map((s) => s.title).join(' · ') + (p.total ? ' · ' + p.done + '/' + p.total + ' checks' : '') })))); });
      ov.appendChild(cards);
      if (u.id !== 'ref') ov.appendChild(unitQuiz(u));
      el.appendChild(ov); return el;
    }
    // topic view
    const ti = u.topics.indexOf(t); Store.visit(t.id);
    const s = t.sections.find((x) => x.id === sid) || t.sections[0], si = t.sections.indexOf(s);
    el.appendChild(h('div', { class: 'thead' }, h('h2', { text: (u.id === 'ref' ? '' : u.num + '.' + (ti + 1) + '  ') + t.title }), t.summary ? h('p', { class: 'tsum', html: t.summary }) : null));
    const secs = h('nav', { class: 'sections', 'aria-label': 'Sections of this topic' });
    t.sections.forEach((x) => secs.appendChild(h('a', { href: '#/' + u.id + '/' + t.id + '/' + x.id, class: 'spill' + (x === s ? ' on' : ''), 'aria-current': x === s ? 'page' : null, text: x.title })));
    el.appendChild(secs);
    const body = h('div', { class: 'sbody', 'data-topic': t.id, 'data-section': s.id });
    renderBlocks(s.blocks, body, { topic: t.id });
    el.appendChild(body);
    // previous / next across sections and topics
    const flat = []; u.topics.forEach((tt) => tt.sections.forEach((ss) => flat.push([tt, ss]))); const pos = flat.findIndex((p) => p[0] === t && p[1] === s);
    const lab = (p) => p[0].title + (p[0].sections.length > 1 ? ' · ' + p[1].title : '');
    const link = (p) => '#/' + u.id + '/' + p[0].id + '/' + p[1].id;
    el.appendChild(h('nav', { class: 'pager', 'aria-label': 'Previous and next' },
      pos > 0 ? h('a', { class: 'btn', href: link(flat[pos - 1]), html: '← ' + lab(flat[pos - 1]) }) : h('span'),
      pos < flat.length - 1 ? h('a', { class: 'btn primary', href: link(flat[pos + 1]), html: lab(flat[pos + 1]) + ' →' }) : h('a', { class: 'btn primary', href: '#/' + u.id, text: 'Back to the unit overview' })));
    return el;
  }

  function cheatPage() {
    setTitle('Cheat sheet');
    const el = h('div', { class: 'cheat' });
    el.appendChild(h('div', { class: 'uhead' }, h('div', { class: 'ubadge', text: '≡' }), h('div', null, h('h1', { text: 'Cheat sheet' }), h('p', { class: 'tag', text: 'Every key-ideas box from every unit, on one page. Use Print to make a study sheet.' })), h('button', { class: 'btn noprint', text: 'Print', onclick: () => window.print() })));
    ordered().forEach((u) => {
      const sec = h('section', { class: 'csec', style: '--uc:' + (u.color || 'var(--accent)') }, h('h2', { text: (u.id === 'ref' ? 'Reference' : 'Unit ' + u.num) + ': ' + u.title }));
      let any = false;
      u.topics.forEach((t) => { const keys = []; const walk = (bl) => (bl || []).forEach((b) => { if (b && b.t === 'key') keys.push(b); if (b && b.blocks) walk(b.blocks); if (b && b.cols) b.cols.forEach(walk); }); t.sections.forEach((s) => walk(s.blocks));
        if (keys.length) { any = true; sec.appendChild(h('h3', { text: t.title })); keys.forEach((k) => sec.appendChild(h('ul', { html: k.items.map((x) => '<li>' + x + '</li>').join('') }))); } });
      if (any) el.appendChild(sec);
    });
    return el;
  }

  function route() {
    const hash = location.hash.replace(/^#\/?/, ''), parts = hash.split('/').filter(Boolean);
    let node, active;
    if (!parts.length) { node = homePage(); active = 'home'; }
    else if (parts[0] === 'cheat') { node = cheatPage(); active = 'cheat'; }
    else if (MG.byId[parts[0]]) { node = unitPage(MG.byId[parts[0]], parts[1], parts[2]); active = parts[0]; }
    else { node = homePage(); active = 'home'; }
    drawTabs(active);
    const p = page(); p.innerHTML = ''; p.appendChild(node);
    window.scrollTo(0, 0); $('#main').focus({ preventScroll: true });
  }
  MG.route = route;

  /* ================= start-up ================= */
  MG.start = function () {
    window.addEventListener('hashchange', route);
    const sInput = $('#search'), sOut = $('#searchResults');
    const closeSearch = () => { sOut.hidden = true; sOut.innerHTML = ''; };
    sInput.addEventListener('input', () => {
      const res = search(sInput.value.trim()); sOut.innerHTML = '';
      if (!sInput.value.trim()) return closeSearch();
      if (!res.length) sOut.appendChild(h('div', { class: 'none', text: 'Nothing found. Try a shorter word.' }));
      res.forEach((r) => sOut.appendChild(h('a', { role: 'option', href: '#/' + r.u.id + '/' + r.t.id + '/' + r.s.id, onclick: () => { sInput.value = ''; closeSearch(); } }, h('b', { text: r.title }), h('small', { text: (r.u.id === 'ref' ? 'Reference' : 'Unit ' + r.u.num + ': ' + r.u.title) }))));
      sOut.hidden = false;
    });
    sInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') { sInput.value = ''; closeSearch(); sInput.blur(); } if (e.key === 'Enter') { const a = $('a', sOut); if (a) { location.hash = a.getAttribute('href'); sInput.value = ''; closeSearch(); } } });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) closeSearch(); });
    document.addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); sInput.focus(); } });
    const root_ = document.documentElement, sizes = ['s', 'm', 'l', 'xl'];
    const applySize = (s) => root_.setAttribute('data-size', s), applyTheme = (t) => root_.setAttribute('data-theme', t);
    applySize(Store.setting('size') || 'm');
    applyTheme(Store.setting('theme') || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    $('#btnSize').onclick = () => { const n = sizes[(sizes.indexOf(root_.getAttribute('data-size')) + 1) % sizes.length]; applySize(n); Store.setting('size', n); };
    $('#btnTheme').onclick = () => { const n = root_.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; applyTheme(n); Store.setting('theme', n); };
    route();
  };
})(window);
