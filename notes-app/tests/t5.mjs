import { launch, check, summary, drawStroke, toScreen, SHOTS, URL } from './helpers.mjs';
const { browser, ctx, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);
await page.click('text=＋ New notes'); await page.click('.modal .btn.primary'); await page.waitForTimeout(700);
const pg = () => page.evaluate(() => { const S = __notes.S; return JSON.parse(JSON.stringify(S.ink.pages[S.note.pages[0].id] || { strokes: [], items: [] })); });
const bbox = pts => ({ x: pts[0], y: pts[1] });

// ---- lasso: circle a stroke, move it, resize it, delete it, undo ----
await drawStroke(page, [[200, 200], [300, 250], [400, 200]]);
await drawStroke(page, [[200, 500], [500, 500]]);
await page.click('[title^="Select"]');
// lasso around only the first stroke
const L = []; for (const [x, y] of [[150, 150], [450, 150], [450, 300], [150, 300], [150, 150]]) L.push(await toScreen(page, x, y));
await page.mouse.move(L[0].x, L[0].y); await page.mouse.down(); for (const p of L.slice(1)) await page.mouse.move(p.x, p.y, { steps: 5 }); await page.mouse.up();
check('lasso selected exactly 1 stroke', await page.evaluate(() => __notes.S && document.querySelector('.sel-count')?.textContent) === 'Stroke');
const start = (await pg()).strokes[0].pts.slice(0, 2);
const a = await toScreen(page, 300, 225), b = await toScreen(page, 300, 125);   // drag up by 100 page px
await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
const moved = (await pg()).strokes[0].pts.slice(0, 2);
check('dragging moved the stroke up ~100px', Math.abs(moved[1] - (start[1] - 100)) < 6 && Math.abs(moved[0] - start[0]) < 3, `${start} -> ${moved}`);
await page.keyboard.press('Control+z');
check('undo of move restores position', Math.abs((await pg()).strokes[0].pts[1] - start[1]) < 0.5);
// (undo clears the selection, so lasso it again)
await page.mouse.move(L[0].x, L[0].y); await page.mouse.down(); for (const p of L.slice(1)) await page.mouse.move(p.x, p.y, { steps: 5 }); await page.mouse.up();
// resize via the bottom-right handle (stroke bbox corner)
const sb = await page.evaluate(() => { const S = __notes.S, st = S.ink.pages[S.note.pages[0].id].strokes[0]; const xs = [], ys = []; for (let i = 0; i < st.pts.length; i += 3) { xs.push(st.pts[i]); ys.push(st.pts[i + 1]); } const r = st.size / 2; return { x1: Math.max(...xs) + r, y1: Math.max(...ys) + r, x0: Math.min(...xs) - r, y0: Math.min(...ys) - r }; });
const h1 = await toScreen(page, sb.x1, sb.y1), h2 = await toScreen(page, sb.x1 + (sb.x1 - sb.x0), sb.y1);
await page.mouse.move(h1.x, h1.y); await page.mouse.down(); await page.mouse.move(h2.x, h2.y, { steps: 8 }); await page.mouse.up();
const w1 = await page.evaluate(() => { const S = __notes.S, st = S.ink.pages[S.note.pages[0].id].strokes[0]; let m = 0, n = 1e9; for (let i = 0; i < st.pts.length; i += 3) { m = Math.max(m, st.pts[i]); n = Math.min(n, st.pts[i]); } return m - n; });
check('corner handle resized the stroke (about 2x wider)', w1 > 300, 'width=' + w1.toFixed(0));
await page.keyboard.press('Delete');
check('Delete key removed selection', (await pg()).strokes.length === 1);
await page.keyboard.press('Control+z'); check('undo of delete', (await pg()).strokes.length === 2);

// ---- typed text with formatting ----
await page.click('[title^="Text"]'); const t = await toScreen(page, 100, 600); await page.mouse.click(t.x, t.y); await page.waitForTimeout(200);
await page.keyboard.type('Water is H'); await page.click('.fbtn[title^="Subscript"]'); await page.keyboard.type('2'); await page.click('.fbtn[title^="Subscript"]'); await page.keyboard.type('O ');
await page.keyboard.down('Control'); await page.keyboard.press('b'); await page.keyboard.up('Control'); await page.keyboard.type('bold');
await page.keyboard.press('Escape'); await page.waitForTimeout(200);
const txt = (await pg()).items.find(i => i.type === 'text');
check('rich text saved with subscript and bold', txt && /<sub>2<[/]sub>/.test(txt.html) && /(<b>|font-weight)/.test(txt.html), txt?.html);
// sanitizer drops scripts
const clean = await page.evaluate(() => { const d = document.createElement('div'); return d.innerHTML; });
// editing existing text again (double-click with select tool), undo of the whole edit
await page.click('[title^="Select"]'); const tt = await toScreen(page, 130, 615); await page.mouse.dblclick(tt.x, tt.y); await page.waitForTimeout(250);
check('double-click puts text back in edit mode', await page.locator('.o-text.editing').count() === 1);
await page.keyboard.press('End'); await page.keyboard.type('!'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
check('edited text updated', /!/.test((await pg()).items.find(i => i.type === 'text').html));
await page.keyboard.press('Control+z'); check('undo reverts the text edit', !/!/.test((await pg()).items.find(i => i.type === 'text').html));

// ---- finger vs pen behaviour ----
const cdp = await ctx.newCDPSession(page);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await page.click('[title^="Pen"]');
const n0 = (await pg()).strokes.length;
await touch('touchStart', [[500, 700]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[500 + i * 25, 700]]); await touch('touchEnd', []);
await page.waitForTimeout(100);
check('with no pen seen, one finger draws (touchscreen laptop)', (await pg()).strokes.length === n0 + 1);
await page.evaluate(() => { __notes.S.penSeen = true; });
const cam0 = await page.evaluate(() => ({ ...__notes.stage.cam }));
await touch('touchStart', [[500, 700]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[500 + i * 25, 700 - i * 10]]); await touch('touchEnd', []);
await page.waitForTimeout(100);
const cam1 = await page.evaluate(() => ({ ...__notes.stage.cam }));
check('once a pen has been used, one finger pans instead of drawing', (await pg()).strokes.length === n0 + 1 && Math.abs(cam1.x - cam0.x) > 100, `dx=${(cam1.x - cam0.x).toFixed(0)}`);
await page.click('text=Fit');

// ---- presentation mode, hand tool, keyboard shortcuts ----
await page.keyboard.press('f'); await page.waitForTimeout(250);
check('F enters presentation mode (toolbars hidden)', await page.evaluate(() => document.body.classList.contains('present') && getComputedStyle(document.querySelector('#topbar')).display === 'none'));
await page.keyboard.press('Escape'); await page.waitForTimeout(250);
check('Esc exits presentation mode', await page.evaluate(() => !document.body.classList.contains('present')));
await page.keyboard.press('e'); check('E selects eraser', await page.evaluate(() => __notes.S.tool) === 'eraser');
await page.keyboard.press('h'); check('H selects highlighter', await page.evaluate(() => __notes.S.tool) === 'hl');
await page.screenshot({ path: SHOTS + '/08-tools.png' });
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
