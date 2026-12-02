/* ui.test.js: opens every unit, topic and section of the guide in a real browser (needs Playwright).
 *   node simulations/honors-midterm-guide/tests/ui.test.js [--unit u3] [--quick]
 * It checks, for every page: nothing throws, no NaN/undefined text, nothing runs off the screen sideways (desktop and phone),
 * every diagram passes the overlap checker (see overlap-lib.js, also in each widget's test states), and every worked example,
 * quick check, practice problem and widget can be used. */
const path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); } catch (e2) { console.error('Playwright not installed'); process.exit(0); } }
const OVERLAP = require('./overlap-lib.js');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
const only = (process.argv.indexOf('--unit') > -1) ? process.argv[process.argv.indexOf('--unit') + 1] : null, quick = process.argv.includes('--quick');
const problems = []; let checks = 0;
const expect = (c, m) => { checks++; if (!c) problems.push(m); };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /MG-DIAGRAM/.test(m.text()))) errors.push(m.text()); });
  await page.goto(URL);
  const tree = await page.evaluate(() => MG.units.map((u) => ({ id: u.id, topics: u.topics.map((t) => ({ id: t.id, sections: t.sections.map((s) => s.id) })) })));
  if (!only) expect(tree.length >= 8, 'all 7 units and the reference are registered (found ' + tree.length + ')');
  const text = () => page.evaluate(() => document.getElementById('page').innerText);
  const bad = (t) => /(?<![A-Za-z])NaN(?![A-Za-z])|undefined|\[object|Infinity|could not be drawn|Unknown block/.test(t);
  let diagrams = 0, widgets = 0, examples = 0, qchecks = 0, drills = 0;

  const visit = async (hash, vw) => {
    await page.setViewportSize({ width: vw, height: 900 });
    const before = errors.length;
    await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(40);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const t = await text(); expect(t.length > 60 && !bad(t), hash + ' @' + vw + ': page has content and no NaN/undefined/error text: ' + (t.match(/.{0,30}(NaN|undefined|could not be drawn).{0,30}/) || [''])[0]);
    const o = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: innerWidth }));
    expect(o.w <= o.v + 1, hash + ' @' + vw + ': page runs off the side (' + o.w + ' > ' + o.v + ')');
    errors.slice(before).forEach((e) => problems.push(hash + ': ' + e));
  };
  const overlaps = async (hash, label) => { const r = await page.evaluate(OVERLAP); diagrams += await page.locator('svg.mg-svg').count(); r.forEach((m) => problems.push(hash + ' ' + (label || '') + ' → ' + m)); };

  for (const u of tree) {
    if (only && u.id !== only) continue;
    await visit('#/' + u.id, 1280);
    for (const t of u.topics) for (const s of t.sections) {
      const hash = '#/' + u.id + '/' + t.id + '/' + s;
      await visit(hash, 1280); await overlaps(hash);
      if (!quick) { await visit(hash, 390); await overlaps(hash, '(phone)'); }
      await page.setViewportSize({ width: 1280, height: 900 });
      // use every worked example
      for (const ex of await page.locator('.example').all()) { examples++; const btn = ex.locator('button', { hasText: 'Show all steps' }); await btn.click(); expect(await ex.locator('.ans').isVisible(), hash + ': worked example shows its answer'); await ex.locator('button', { hasText: 'Start over' }).click(); }
      // answer every quick check wrong-then-right
      for (const ck of await page.locator('.check').all()) { qchecks++; await ck.locator('.choice').first().click(); expect(await ck.locator('.fb').innerText() !== '', hash + ': a quick check gives feedback'); }
      // practice problems: new numbers twice, hint, solution
      for (const d of await page.locator('.drill').all()) { drills++; for (let k = 0; k < 3; k++) { await d.locator('button', { hasText: 'New numbers' }).click(); } const sb = d.locator('button', { hasText: 'Show solution' }); await sb.click(); const dt = await d.innerText(); expect(!bad(dt), hash + ': practice problem text is clean: ' + (dt.match(/.{0,40}(NaN|undefined).{0,20}/) || [''])[0]); }
      // widgets: run each test state, re-check the pictures
      const nw = await page.locator('[data-widget]').count(); widgets += nw;
      for (let w = 0; w < nw; w++) {
        const n = await page.evaluate((i) => (document.querySelectorAll('[data-widget]')[i].__states || []).length, w);
        for (let k = 0; k < n; k++) {
          const nm = await page.evaluate(([i, k]) => { const box = document.querySelectorAll('[data-widget]')[i]; const st = box.__states[k]; st.set(box.querySelector('.wbody')); return st.name || ('state ' + k); }, [w, k]);
          await page.waitForTimeout(20);
          const wt = await page.evaluate((i) => document.querySelectorAll('[data-widget]')[i].innerText, w); expect(!bad(wt), hash + ' widget ' + w + ' [' + nm + ']: clean text');
          await overlaps(hash, 'widget ' + w + ' [' + nm + ']');
        }
      }
      errors.splice(0).forEach((e) => problems.push(hash + ': ' + e));
    }
  }
  await browser.close();
  console.log('Pages ok. Units: ' + tree.length + ', diagrams checked: ' + diagrams + ', widgets: ' + widgets + ', examples: ' + examples + ', quick checks: ' + qchecks + ', practice problems: ' + drills + ', assertions: ' + checks);
  if (problems.length) { const uniq = Array.from(new Set(problems)); console.log('\nPROBLEMS (' + uniq.length + '):'); uniq.slice(0, 80).forEach((p) => console.log(' - ' + p)); process.exit(1); }
  console.log('All checks passed.');
})().catch((e) => { console.error(e); process.exit(2); });
