import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
export const SHOTS = process.env.SHOTS || '/tmp/claude-0/s/820941413703/scratchpad/shots';
export const URL = 'file://' + process.cwd() + '/index.html';
let pass = 0, fail = 0;
export const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log((ok ? '  PASS ' : '  FAIL ') + name + (extra ? '  -> ' + extra : '')); };
export const summary = () => { console.log(`\n${pass} passed, ${fail} failed`); return fail; };
export async function launch(opts = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 850 }, acceptDownloads: true, hasTouch: true, ...opts });
  const page = await ctx.newPage(); const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  return { browser, ctx, page, errors };
}
// page-space point -> screen point
export const toScreen = (page, x, y) => page.evaluate(([x, y]) => { const r = __notes.stage.el.getBoundingClientRect(), c = __notes.stage.cam; return { x: r.left + c.x + x * c.s, y: r.top + c.y + y * c.s }; }, [x, y]);
export async function drawStroke(page, pts) {
  const sp = []; for (const [x, y] of pts) sp.push(await toScreen(page, x, y));
  await page.mouse.move(sp[0].x, sp[0].y); await page.mouse.down();
  for (const p of sp.slice(1)) await page.mouse.move(p.x, p.y, { steps: 4 });
  await page.mouse.up();
}
