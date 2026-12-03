import fs from 'node:fs';
import { launch, check, summary, drawStroke, toScreen, SHOTS, URL } from './helpers.mjs';
const { browser, ctx, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);
await page.click('text=＋ New notes'); await page.fill('.modal input[type=text]', 'Gas Laws'); await page.click('.modal .btn.primary'); await page.waitForTimeout(700);
const note = () => page.evaluate(() => JSON.parse(JSON.stringify(__notes.S.note.pages.map(p => ({ id: p.id, types: p.objects.map(o => o.type), bg: p.bg.type })))));

// ---- Edit mode ----
await page.click('text=✎ Edit notes');
await page.click('[title^="Equation"]'); await page.fill('.modal textarea', '\\ce{N2 + 3H2 <=> 2NH3}'); await page.click('.modal .btn.primary'); await page.waitForTimeout(300);
await page.click('[title="Reveal box"]'); await page.fill('.modal textarea', '2 moles'); await page.click('.modal .btn.primary'); await page.waitForTimeout(200);
await page.click('[title="Simulation"]'); await page.waitForSelector('.pick-row'); await page.click('.pick-row:has-text("Gas Laws")'); await page.click('.modal .btn.primary'); await page.waitForTimeout(600);
// image: use a screenshot as the uploaded picture
fs.writeFileSync(SHOTS + '/pic.png', await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 200 } }));
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[title="Image"]')]); await fc.setFiles(SHOTS + '/pic.png'); await page.waitForTimeout(500);
let p0 = (await note())[0];
check('equation, reveal, sim, image all inserted', ['math', 'reveal', 'sim', 'image'].every(t => p0.types.includes(t)), p0.types.join(','));
// move+arrange them so the screenshot is readable
await page.evaluate(() => { const o = __notes.S.note.pages[0].objects; const set = (t, x, y, w, h) => { const ob = o.find(q => q.type === t); Object.assign(ob, { x, y }); if (w) { ob.w = w; ob.h = h; } };
  set('math', 60, 40); set('reveal', 60, 150, 320, 70); set('sim', 420, 40, 800, 520); set('image', 60, 300, 300, 200); __notes.stage.sync(false); });
await page.waitForTimeout(800);
await page.screenshot({ path: SHOTS + '/04-edit.png' });

// add page
await page.click('[title="Add page after this one"]'); await page.click('.bg-chip:has-text("Graph paper")'); await page.waitForTimeout(300);
check('new graph-paper page added and shown', (await note()).length === 2 && (await note())[1].bg === 'grid');
await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
check('undo of add-page works', (await note()).length === 1);
await page.keyboard.press('Control+y'); await page.waitForTimeout(200);
check('redo of add-page works', (await note()).length === 2);
await page.click('[title="Previous page (←)"]'); await page.waitForTimeout(200);

// ---- Annotate for class 1, then interact with reveal ----
await page.click('text=✍ Annotate'); await page.click('[title^="Pen"]');
await drawStroke(page, [[60, 560], [300, 600], [500, 560]]);
await page.click('[title^="Interact"]');
const rv = await page.locator('#world .o-reveal').first().boundingBox(); await page.mouse.click(rv.x + 30, rv.y + 20); await page.waitForTimeout(150);
check('tap reveals the answer (remembered for this class)', await page.evaluate(() => { const S = __notes.S; return Object.values(S.ink.pages[S.note.pages[0].id].reveals).includes(true); }));
// the sim saves its state per class: poke its slider inside the iframe
const fr = page.frameLocator('iframe.sim-frame').first();
await fr.locator('#T').evaluate(el => { el.value = 600; el.dispatchEvent(new Event('input')); }); await page.waitForTimeout(300);
const simState = await page.evaluate(() => { const S = __notes.S; return JSON.stringify(S.ink.pages[S.note.pages[0].id].sims); });
check('simulation state saved for this class', simState.includes('"T":600'), simState);
await page.waitForTimeout(1500);   // autosave

// ---- class switching ----
await page.click('[title="Manage classes"]'); await page.click('text=+ Add a class'); await page.waitForTimeout(400); await page.locator('.modal input[type=text]').last().fill('Period 5'); await page.locator('.modal input[type=text]').last().dispatchEvent('change'); await page.click('.modal .btn.primary'); await page.waitForTimeout(400);
await page.selectOption('#topbar select', { label: 'Period 5' }); await page.waitForTimeout(500);
check('other class starts with NO writing on the same notes', await page.evaluate(() => { const S = __notes.S; return !(S.ink.pages[S.note.pages[0].id]?.strokes.length); }));
check('...and the shared notes are still there', (await note())[0].types.includes('math'));
await page.click('[title^="Pen"]'); await drawStroke(page, [[700, 600], [900, 640]]);
await page.selectOption('#topbar select', { label: 'Class 1' }); await page.waitForTimeout(400);
check('Class 1 writing came back intact', await page.evaluate(() => { const S = __notes.S; return S.ink.pages[S.note.pages[0].id].strokes.length === 1 && S.ink.pages[S.note.pages[0].id].strokes[0].pts[0] < 100; }));

// ---- reload = persistence ----
await page.waitForTimeout(1500);
await page.reload(); await page.waitForTimeout(700);
check('library persists across reload', await page.evaluate(() => __notes.S.lib.notes.length === 1 && __notes.S.lib.classes.length === 2));
await page.click('.card'); await page.waitForTimeout(900);
check('reopened notes keep shared objects + class writing', await page.evaluate(() => { const S = __notes.S; return S.note.pages.length === 2 && S.ink.pages[S.note.pages[0].id].strokes.length === 1; }));
check('revealed answer is still open after reload', await page.locator('#world .o-reveal.open').count() === 1);
check('simulation restored at 600 K for Class 1', (await page.frameLocator('iframe.sim-frame').first().locator('#Tv').textContent({timeout:5000})).includes('600'));
await page.waitForTimeout(500);
await page.screenshot({ path: SHOTS + '/05-reopened.png' });
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
