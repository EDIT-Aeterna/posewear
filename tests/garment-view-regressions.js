// Multiple views of one garment should retain their roles as the input order changes.
const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium} = require('playwright');
const {origin, serveSite} = require('./fixtures/site');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const page = await browser.newPage({serviceWorkers:'block'});
    await page.route('**/*', serveSite());
    await page.goto(origin + '/#studio');
    const photo = name => path.join(__dirname, 'fixtures', name + '.png');
    const prompt = page.locator('#wbPrompt');
    await page.setInputFiles('#wbFile', photo('person'));
    await page.setInputFiles('#wbGFile', [photo('mk1'), photo('mk2')]);
    await page.locator('[data-garment-view="1"]').waitFor();
    await page.click('[data-pl="zh"]');
    assert.match(await prompt.inputValue(), /上装与下装/);
    await page.selectOption('[data-garment-view="0"]', 'front');
    await page.selectOption('[data-garment-view="1"]', 'fabric');
    assert.match(await prompt.inputValue(), /第 2 张为正面，第 3 张为面料特写/);
    assert.doesNotMatch(await prompt.inputValue(), /上装与下装/);
    await page.click('[data-pl="en"]');
    assert.match(await prompt.inputValue(), /image 2 — front view; image 3 — fabric detail/);
    await page.click('[data-rmp="0"]');
    assert.match(await prompt.inputValue(), /image 1 — front view; image 2 — fabric detail/);
    await page.click('#wbG [data-rm][data-i="0"]');
    assert.match(await prompt.inputValue(), /image 1 — fabric detail/);
    await page.fill('#wbPrompt', 'My custom brief');
    await page.selectOption('[data-garment-view="0"]', 'back');
    assert.equal(await prompt.inputValue(), 'My custom brief');
    console.log('Garment view labels, prompt language, renumbering and custom edits passed');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

