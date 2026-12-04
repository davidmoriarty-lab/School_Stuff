import fs from 'node:fs';
import { launch, check, summary, drawStroke, SHOTS, URL } from './helpers.mjs';
const { browser, ctx, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);

// ---- PDF import (text PDF + the image PDF we exported earlier) ----
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('text=Import PDF as notes…')]);
await fc.setFiles(SHOTS + '/molarity.pdf'); await page.waitForFunction(() => document.body.dataset.view === 'editor', null, { timeout: 30000 }); await page.waitForTimeout(800);
const imp = await page.evaluate(() => ({ title: __notes.S.note.title, pages: __notes.S.note.pages.length, bg: __notes.S.note.pages[0].bg.type, w: __notes.S.note.pages[0].w, h: __notes.S.note.pages[0].h, search: __notes.S.lib.notes[0].search }));
check('PDF imported as a page you can write on (letter size)', imp.pages === 1 && imp.bg === 'image' && imp.w === 816 && imp.h === 1056, JSON.stringify({ ...imp, search: undefined }));
check('PDF text was extracted for library search', /Molarity equals moles/.test(imp.search), imp.search);
await drawStroke(page, [[100, 200], [400, 230], [650, 200]]);
await page.screenshot({ path: SHOTS + '/07-pdf-import.png' });
await page.waitForTimeout(1300);
await page.click('text=⌂ Library'); await page.waitForTimeout(500);
await page.fill('.search', 'solute'); await page.waitForTimeout(200);
check('search finds a note by text inside the PDF', await page.locator('.card').count() === 1);
await page.fill('.search', 'zzzzqq'); await page.waitForTimeout(200);
check('search with no match shows none', await page.locator('.card').count() === 0);
await page.fill('.search', '');

// ---- append another PDF's pages into existing notes (Edit mode) ----
await page.click('.card'); await page.waitForTimeout(900);
await page.click('text=✎ Edit notes'); await page.click('[title="Add page after this one"]');
const [fc2] = await Promise.all([page.waitForEvent('filechooser'), page.click('text=Import PDF or pictures as pages...')]);
await fc2.setFiles(SHOTS + '/annotated.pdf'); await page.waitForFunction(() => __notes.S.note.pages.length === 3, null, { timeout: 30000 });
check('PDF pages appended into existing notes', true);
await page.click('text=✍ Annotate');

// ---- version history ----
await page.waitForTimeout(1500);
await page.click('#topbar [title="More"]'); await page.click('text=Version history / restore…'); await page.waitForTimeout(500);
check('version history lists snapshots', await page.locator('.modal .row').count() >= 1, (await page.locator('.modal .row').count()) + ' entries');
await page.click('.modal .btn:has-text("Close")');

// ---- backup zip, then restore into a brand-new browser profile ----
await page.click('text=⌂ Library'); await page.click('text=Settings & backup');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Back up everything (.zip)')]);
await dl.saveAs(SHOTS + '/backup.zip'); await page.click('.modal .btn:has-text("Done")');
fs.writeFileSync(SHOTS + '/backup-listing.txt', '');
const b2 = await launch(); await b2.page.goto(URL); await b2.page.waitForTimeout(500);
await b2.page.click('text=Settings & backup'); const [fc3] = await Promise.all([b2.page.waitForEvent('filechooser'), b2.page.click('text=Restore from backup…')]);
await fc3.setFiles(SHOTS + '/backup.zip'); await b2.page.waitForTimeout(1200); await b2.page.click('.modal .btn:has-text("Done")');
check('backup restores notes into a fresh browser', await b2.page.locator('.card').count() === 1);
await b2.page.click('.card'); await b2.page.waitForTimeout(1000);
check('restored notes keep pages and your writing', await b2.page.evaluate(() => { const S = __notes.S; return S.note.pages.length === 3 && Object.values(S.ink.pages).some(p => p.strokes.length === 1); }));
await b2.browser.close();

// ---- the "real folder" code path, using the browser's private file system (same API as a chosen folder) ----
// (that sandbox is only offered on http://localhost, not file://, so serve the built page briefly)
import http from 'node:http';
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync('index.html')); }).listen(8765);
const pg2 = await ctx.newPage(); await pg2.goto('http://localhost:8765/'); await pg2.waitForTimeout(600);
const r = await pg2.evaluate(async () => {
  const root = await navigator.storage.getDirectory(); const dir = await root.getDirectoryHandle('notes-test', { create: true });
  __notes.storage.useHandle(dir);
  await __notes.storage.writeJSON('library.json', { version: 1, classes: [{ id: 'c1', name: 'A' }], notes: [] });
  await __notes.storage.writeJSON('notes/x.json', { hello: 'world' });
  await __notes.storage.writeBlob('assets/pic.png', new Blob([new Uint8Array([1, 2, 3])]));
  await __notes.storage.remove('notes/x.json'); await __notes.storage.writeJSON('notes/y.json', { n: 1 });
  return { kind: __notes.storage.backend.kind, list: (await __notes.storage.listAll()).sort(), blob: (await (await __notes.storage.readBlob('assets/pic.png')).arrayBuffer()).byteLength, missing: await __notes.storage.readBlob('nope/none.json'), removed: await __notes.storage.readBlob('notes/x.json') };
});
check('folder backend: write / read / list / remove / nested dirs', r.kind === 'folder' && r.list.join() === 'assets/pic.png,library.json,notes/y.json' && r.blob === 3 && r.missing === undefined && r.removed === undefined, JSON.stringify(r.list));
srv.close();
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
