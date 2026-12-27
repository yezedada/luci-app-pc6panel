const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: process.env.BROWSER_BIN || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 960}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => {if (/^https?:/.test(req.url())) errors.push(req.url());});
    await page.goto(pathToFileURL(path.resolve(__dirname, '../dist/pc6panel-demo.html')).href);
    const field = id => page.locator('[data-p="' + id + '"]');
    page.setDefaultTimeout(5000);
    await field('save').waitFor();
    for (const width of [1280, 1024, 800, 760, 420, 390, 320]) {
      await page.setViewportSize({width, height: 960});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
      if (width === 1280 && process.argv.includes('--capture')) {
        await page.screenshot({path: path.resolve(__dirname, '../docs/panel.png'), fullPage: true});
      }
    }
    await page.setViewportSize({width: 1280, height: 960});
    await require('./interactions.cjs')(page, field);
    assert.deepStrictEqual(errors, []);
    console.log('Offline preview and layout OK');
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e); process.exitCode = 1;});
