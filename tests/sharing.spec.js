const { readFileSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const site = path.resolve(__dirname, '../site');
const canonical = 'https://dom-golf.sirre.al/';

test.use({ javaScriptEnabled: false });

test('provides search and sharing metadata without JavaScript', async ({ page, request }) => {
  await page.goto(process.env.DOM_GOLF_URL || pathToFileURL(path.join(site, 'index.html')).href);
  const meta = await page.locator('head meta[content]').evaluateAll(tags =>
    Object.fromEntries(tags.map(tag => [tag.name || tag.getAttribute('property'), tag.content])));
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
  expect(meta['og:url']).toBe(canonical);
  expect(meta['og:title']).toBe(await page.title());
  expect(meta.description).toContain('HTML');
  expect(meta['og:description']).toBe(meta.description);
  expect(meta['og:image']).toBe(canonical + 'dom-golf.png');
  expect(meta['og:image:alt']).toContain('DOM Golf');
  const slogan = await page.locator('#brief p').textContent();
  expect(meta['og:image:alt']).toContain(slogan);
  expect(meta['og:description']).toContain(slogan);
  expect(meta['og:video']).toBe(canonical + 'dom-golf.mp4');
  expect(meta['og:video:type']).toBe('video/mp4');
  expect(meta['og:video:width']).toBe(meta['og:image:width']);
  expect(meta['og:video:height']).toBe(meta['og:image:height']);
  expect(meta['twitter:card']).toBe('summary_large_image');
  const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(schema).toMatchObject({ '@type': 'WebSite', name: 'DOM Golf', url: canonical });

  async function asset(file) {
    if (!process.env.DOM_GOLF_URL) return readFileSync(path.join(site, file));
    const response = await request.get(new URL(file, page.url()).href);
    expect(response.ok()).toBe(true);
    return response.body();
  }
  function checkPNG(png, width, height) {
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  }
  checkPNG(await asset('dom-golf.png'), Number(meta['og:image:width']), Number(meta['og:image:height']));
  const video = await asset('dom-golf.mp4');
  expect(video.toString('ascii', 4, 8)).toBe('ftyp');
  expect(video.indexOf('moov')).toBeGreaterThan(0);
  expect(video.indexOf('mdat')).toBeGreaterThan(video.indexOf('moov'));
  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute('sizes', '96x96');
  await expect(icon).toHaveAttribute('href', 'favicon.ico');
  const ico = await asset('favicon.ico');
  expect(ico.readUInt16LE(2)).toBe(1);
  checkPNG(ico.subarray(ico.readUInt32LE(18)), 96, 96);
});
