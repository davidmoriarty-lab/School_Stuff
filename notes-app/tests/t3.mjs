import fs from 'node:fs';
import { launch, check, summary, drawStroke, SHOTS, URL } from './helpers.mjs';
const { browser, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);
await page.click('text=＋ New notes'); await page.fill('.modal input[type=text]', 'Unit 5: The Mole'); await page.click('.modal .btn.primary'); await page.waitForTimeout(700);
// build a realistic page directly in the data, then let the app render it
await page.evaluate(() => {
  const S = __notes.S, p = S.note.pages[0];
  p.objects.push(
    { id: 'o1', type: 'text', x: 50, y: 30, w: 700, fs: 40, color: '#111827', html: '<b>Unit 5:</b> The Mole' },
    { id: 'o2', type: 'text', x: 50, y: 100, w: 520, fs: 26, color: '#111827', html: 'Avogadro\'s number is 6.02 × 10<sup>23</sup> particles. Water is H<sub>2</sub>O and carbon dioxide is CO<sub>2</sub> →' },
    { id: 'o3', type: 'math', x: 50, y: 250, fs: 36, color: '#111827', tex: '\\ce{2H2 + O2 -> 2H2O}', display: false },
    { id: 'o4', type: 'reveal', x: 50, y: 340, w: 360, h: 70, style: 'box', label: 'How many moles in 36 g of H2O?', answer: '2.0 mol', fs: 24 },
    { id: 'o5', type: 'reveal', x: 50, y: 440, w: 300, h: 44, style: 'blank', label: '', answer: '18.02 g/mol', fs: 26 },
    { id: 'o6', type: 'sim', x: 610, y: 50, w: 620, h: 340, kind: 'builtin', simId: 'gas-laws', title: '', shareUrl: '' },
    { id: 'o7', type: 'sim', x: 610, y: 410, w: 620, h: 270, kind: 'repo', folder: 'titration-lab', title: '', shareUrl: '' });
  __notes.stage.sync(false);
});
await page.waitForTimeout(800);
await drawStroke(page, [[60, 560], [250, 520], [380, 580]]);
await page.click('[title^="Highlighter"]'); await drawStroke(page, [[50, 128], [560, 128]]);
await page.evaluate(() => { const S = __notes.S; const ip = S.ink.pages[S.note.pages[0].id]; ip.reveals['o4'] = true; });
// add a 2nd page so we test multi-page export
await page.click('text=✎ Edit notes'); await page.click('[title="Add page after this one"]'); await page.click('.bg-chip:has-text("Lined")'); await page.waitForTimeout(300);
await page.click('[title^="Previous page"]'); await page.waitForTimeout(300);
await page.click('text=✍ Annotate');
await page.screenshot({ path: SHOTS + '/06-before-export.png' });

async function doExport(kindLabel, fmt, range, file) {
  await page.click('text=⤓ Export'); await page.waitForSelector('.modal select');
  const sels = page.locator('.modal select');
  await sels.nth(0).selectOption({ label: kindLabel }); await sels.nth(1).selectOption(fmt); await sels.nth(2).selectOption(range);
  const t0 = Date.now();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.click('.modal .btn.primary')]);
  await dl.saveAs(file); console.log(`   ${dl.suggestedFilename()}  (${((Date.now() - t0) / 1000).toFixed(1)}s, ${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
  await page.waitForTimeout(300);
}
const ann = SHOTS + '/annotated.pdf', clean = SHOTS + '/clean.pdf', key = SHOTS + '/key.pdf';
await doExport('Annotated: my writing for Class 1', 'pdf', 'all', ann);
await doExport('Student copy: shared notes only, answers hidden', 'pdf', 'all', clean);
await doExport('Answer key: shared notes only, answers shown', 'pdf', 'all', key);
for (const f of [ann, clean, key]) check('valid PDF header: ' + f.split('/').pop(), fs.readFileSync(f).subarray(0, 5).toString() === '%PDF-');
await doExport('Annotated: my writing for Class 1', 'png', 'cur', SHOTS + '/page.png');
check('PNG export is a PNG', fs.readFileSync(SHOTS + '/page.png').subarray(1, 4).toString() === 'PNG');
await doExport('Annotated: my writing for Class 1', 'png', 'all', SHOTS + '/pages.zip');
check('multi-page PNG export is a zip', fs.readFileSync(SHOTS + '/pages.zip').subarray(0, 2).toString() === 'PK');
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
