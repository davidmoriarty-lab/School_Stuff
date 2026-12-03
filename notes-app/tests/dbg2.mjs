import { launch, SHOTS, URL } from './helpers.mjs';
const { browser, page, errors } = await launch();
page.on('console', m => console.log('console.' + m.type() + ':', m.text().slice(0, 300)));
await page.goto(URL); await page.waitForTimeout(500);
const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('text=Import PDF as notes…')]);
await fc.setFiles(SHOTS + '/molarity.pdf'); await page.waitForTimeout(6000);
console.log('view:', await page.evaluate(() => document.body.dataset.view), 'toasts:', await page.locator('.toast').allTextContents());
await browser.close();
