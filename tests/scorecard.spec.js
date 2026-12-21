const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const url = process.env.DOM_GOLF_URL || pathToFileURL(path.join(__dirname, '../site/index.html')).href;
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function downloadCard(page) {
  const promise = page.waitForEvent('download');
  await button(page, 'Save PNG').click();
  const download = await promise;
  expect(download.suggestedFilename()).toBe('dom-golf-island.png');
  const parts = [];
  for await (const chunk of await download.createReadStream()) parts.push(chunk);
  const png = Buffer.concat(parts);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 900]);
  return png;
}

test('downloads a named or anonymous scorecard of best shots on a narrow screen', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    if (request.url() !== url && /^https?:/.test(request.url())) requests.push(request.url());
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  await page.goto(url);
  await button(page, 'Scorecard').click();
  await expect(button(page, 'Share scorecard')).toHaveCount(0);
  await page.locator('.score').nth(4).click();
  await page.locator('#html').fill('<svg><g/><g><p>🏝');
  await page.locator('#swing').click();
  await button(page, 'Keep trimming').click();
  await page.locator('#html').fill('unfinished');
  await page.reload();
  await button(page, 'Scorecard').click();
  await button(page, 'Share scorecard').click();
  await expect(page.locator('#card')).toHaveAccessibleName('Island Nine · 1 of 9 complete · 19 bytes, par 20');
  const anonymous = await downloadCard(page);
  await expect(button(page, 'Share')).toBeHidden();
  await page.getByLabel('Player name').fill('Ada Lovelace');
  const named = await downloadCard(page);
  expect(named.equals(anonymous)).toBe(false);
  expect(await page.evaluate(() => [...document.fonts].some(f => f.family === 'Caveat' && f.status === 'loaded'))).toBe(true);
  expect(await page.locator('#modal').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('dom-golf-courses-v1'))).not.toContain('Ada Lovelace');
  expect(requests).toEqual([]);
});

test('shares only the PNG and still allows download when file sharing fails', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }) => files.length === 1 && files[0].type === 'image/png' },
      share: { value: async data => {
        window.shared = { keys: Object.keys(data), names: data.files.map(file => file.name), size: data.files[0].size };
        throw new DOMException('Denied', 'NotAllowedError');
      } }
    });
  });
  await page.goto(url);
  await page.locator('#html').fill('<ul><li>A<li>B');
  await page.locator('#swing').click();
  await button(page, 'Keep trimming').click();
  await button(page, 'Scorecard').click();
  await button(page, 'Share scorecard').click();
  await page.getByLabel('Player name').fill('Édith');
  await button(page, 'Share').click();
  await expect(page.locator('#content [role="status"]')).toContainText('Save the PNG');
  const png = await downloadCard(page);
  expect(await page.evaluate(() => window.shared)).toEqual({
    keys: ['files'], names: ['dom-golf-island.png'], size: png.length
  });
});
