import { launch, check, summary, drawStroke, toScreen, SHOTS, URL } from './helpers.mjs';
const { browser, ctx, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);
await page.click('text=＋ New notes'); await page.fill('.modal input[type=text]', 'Unit 5 Test'); await page.click('.modal .btn.primary'); await page.waitForTimeout(700);
const strokes = () => page.evaluate(() => { const S = __notes.S; return S.ink.pages[S.note.pages[0].id]?.strokes.length || 0; });

// --- drawing ---
await drawStroke(page, [[100, 100], [300, 140], [500, 100], [700, 160]]);
check('pen stroke saved as data', (await strokes()) === 1);
await page.click('[title^="Highlighter"]'); await drawStroke(page, [[100, 300], [600, 300]]);
check('highlighter stroke added', (await strokes()) === 2);
await page.keyboard.press('Control+z'); check('undo removes last stroke', (await strokes()) === 1);
await page.keyboard.press('Control+y'); check('redo restores it', (await strokes()) === 2);
await page.click('[title^="Eraser"]'); await drawStroke(page, [[300, 120], [320, 150]]);
check('eraser removes touched stroke', (await strokes()) === 1, 'left=' + (await strokes()));
await page.keyboard.press('Control+z'); check('undo of erase brings it back', (await strokes()) === 2);

// --- zoom: ctrl+wheel and real two-finger pinch ---
const s0 = await page.evaluate(() => __notes.stage.cam.s);
await page.mouse.move(700, 450); await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.keyboard.up('Control'); await page.waitForTimeout(100);
const s1 = await page.evaluate(() => __notes.stage.cam.s); check('ctrl+wheel zooms in', s1 > s0 * 1.2, `${s0.toFixed(2)} -> ${s1.toFixed(2)}`);
await page.click('text=Fit'); await page.waitForTimeout(100);
const cdp = await ctx.newCDPSession(page);
const before = await page.evaluate(() => ({ ...__notes.stage.cam }));
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await touch('touchStart', [[600, 400], [800, 400]]);
for (let i = 1; i <= 10; i++) await touch('touchMove', [[600 - i * 20, 400], [800 + i * 20, 400]]);
await touch('touchEnd', []); await page.waitForTimeout(150);
const after = await page.evaluate(() => ({ ...__notes.stage.cam }));
check('two-finger pinch zooms (and fingers drew nothing)', after.s > before.s * 1.6 && (await strokes()) === 2, `${before.s.toFixed(2)} -> ${after.s.toFixed(2)}, strokes=${await strokes()}`);
// the ink must stay glued to the page: same page point under same screen point (anchor)
await page.click('text=Fit');

// --- zoom keeps ink in page coordinates ---
const pts = await page.evaluate(() => { const S = __notes.S; return S.ink.pages[S.note.pages[0].id].strokes[0].pts.slice(0, 3); });
check('stroke coordinates are page coordinates (~100,100)', Math.abs(pts[0] - 100) < 3 && Math.abs(pts[1] - 100) < 3, pts.join(','));

// --- text + shape annotation ---
await page.click('[title^="Shapes"]'); await drawStroke(page, [[800, 400], [1000, 500]]);
await page.click('[title^="Text"]'); const tp = await toScreen(page, 150, 450); await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(150);
await page.keyboard.type('H2O is polar'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
const items = await page.evaluate(() => { const S = __notes.S; return S.ink.pages[S.note.pages[0].id].items.map(i => i.type); });
check('typed text + shape saved as class items', items.includes('text') && items.includes('shape'), items.join(','));
await page.screenshot({ path: SHOTS + '/03-annotated.png' });
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
