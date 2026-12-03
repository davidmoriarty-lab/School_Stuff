import { launch, check, summary, drawStroke, SHOTS, URL } from './helpers.mjs';
const { browser, page, errors } = await launch();
await page.goto(URL); await page.waitForTimeout(500);
console.log('secure context:', await page.evaluate(() => [isSecureContext, typeof window.showDirectoryPicker]));
await page.click('text=＋ New notes'); await page.fill('.modal input[type=text]', 'Titration notes'); await page.click('.modal .btn.primary'); await page.waitForTimeout(700);
await page.click('text=✎ Edit notes');
await page.click('[title="Simulation"]'); await page.waitForSelector('.pick-row'); await page.click('.pick-row:has-text("Titration Lab")'); await page.click('.modal .btn.primary'); await page.waitForTimeout(2500);
const fr = page.frames().find(f => f.url().includes('titration-lab'));
check('your Titration Lab loads inside the notes page (relative path)', !!fr && (await fr.title()).includes('Titration'), fr?.url().split('/').slice(-3).join('/'));
await page.screenshot({ path: SHOTS + '/09-repo-sim.png' });
// dark theme
await page.click('#topbar [title="More"]'); await page.click('text=Settings…'); await page.selectOption('.modal select >> nth=0', 'dark'); await page.click('.modal .btn.primary'); await page.waitForTimeout(300);
await page.click('text=⌂ Library'); await page.waitForTimeout(300);
await page.screenshot({ path: SHOTS + '/10-home-dark.png' });
console.log('errors:', errors); await browser.close(); process.exit(summary() ? 1 : 0);
