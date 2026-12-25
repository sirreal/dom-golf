const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

test('plays all nine holes and verifies replay, scoring, and layout', async ({ page }) => {
  page.setDefaultTimeout(4000);
  const errors = [];
  const requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.url() !== process.env.DOM_GOLF_URL && !r.url().startsWith('file:')) requests.push(r.url());
  });
  await page.goto(process.env.DOM_GOLF_URL || pathToFileURL(path.join(__dirname, '../site/index.html')).href);
  await expect(page).toHaveTitle(await page.locator('meta[property="og:title"]').getAttribute('content'));
  const footer = page.locator('footer');
  await expect(footer.getByRole('link', { name: 'sirre.al' })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'sirre.al' })).toHaveAttribute('href', 'https://sirre.al/');
  const github = footer.getByRole('link', { name: 'GitHub', exact: true });
  await expect(github).toBeVisible();
  await expect(github).toHaveAttribute('href', 'https://github.com/sirreal/dom-golf');
  await expect(github.locator('svg[aria-hidden=true]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Made with Spacefast' })).toHaveAttribute('href', 'https://spacefast.com/');
  const read = id => page.locator('#' + id).innerText();
  const click = id => page.locator('#' + id).click();
  const button = name => page.getByRole('button', { name, exact:true }).click();
  const enter = value => page.locator('#html').fill(value);
  assert.equal(await read('bytes'), '29 bytes');
  await click('swing');
  assert.match(await read('feedback'), /Short by 15/);
  await enter('<ul><li>AB');
  assert.equal(await read('match'), 'Differs');
  assert.equal(await read('bytes'), '10 bytes');
  assert.equal(await read('delta'), 'DOM differs');
  await expect(page.locator('#delta')).not.toContainClass('good');
  assert.equal(await page.locator('.tree').count(), 2);
  await click('swing');
  assert.match(await read('feedback'), /water/);
  await enter('⛳');
  assert.equal(await read('bytes'), '3 bytes');
  await enter('<img src="https://example.invalid/pixel"><script>window.executed=true</script>');
  assert.equal(await page.evaluate(() => window.executed), undefined);
  assert.equal(await page.locator('main img').count(), 0);
  await click('reset');
  assert.equal(await read('match'), 'Matches');
  await enter('<UL><li>A<LI>B');
  await click('next');
  await click('prev');
  assert.equal(await page.inputValue('#html'), '<UL><li>A<LI>B');
  await page.locator('#html').press('Control+Enter');
  assert.equal(await read('title'), 'On par!');
  await click('close');
  for (let i = 1; i <= 9; i++) {
    assert.equal(await read('hole'), 'HOLE ' + String(i).padStart(2, '0') + ' / 09');
    await click('hint');
    await click('reveal');
    const shot = await read('solution');
    await enter(shot);
    assert.equal(await read('match'), 'Matches', 'DOM on hole ' + i);
    assert.equal(await read('delta'), 'At par');
    assert.equal(await read('bytes'), Buffer.byteLength(shot) + ' bytes');
    if (i === 5) {
      await enter('<svg><g/><g><p>🏝');
      assert.equal(await read('match'), 'Matches');
      assert.equal(await read('delta'), '1 under par');
      await expect(page.locator('#delta')).toContainClass('good');
    }
    await click('swing');
    assert.equal(await read('title'), i === 9 ? 'Course complete!' : i === 5 ? 'Under par!' : 'On par!');
    if (i === 8) {
      await button('Replay this shot');
      await button('Previous fragment');
      await button('Previous fragment');
      const before = await read('frames');
      await button('Next fragment');
      assert.notEqual(await read('frames'), before);
      await button('Back to result');
    }
    if (i < 9) await button('Next hole →');
  }
  await button('View scorecard');
  assert.equal(await page.locator('.winner').count(), 9);
  if (await page.evaluate(() => saved)) {
    await page.reload();
    assert.equal(await read('progress'), '9/9');
  } else await click('close');
  await click('scores');
  await page.locator('.score').first().click();
  for (const width of [320,390,760,768,1280]) {
    await page.setViewportSize({ width, height: 812 });
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), 'width ' + width);
    assert.ok(await page.evaluate(() => ['editor','play','brief'].every(id => {
      const el = document.getElementById(id);
      return el.scrollWidth <= el.clientWidth;
    })), 'controls at ' + width);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await click('sound');
  await enter('<ul><li>A<li>B');
  await click('swing');
  await page.locator('dialog[open]').waitFor();
  assert.equal(await read('title'), 'Course complete!');
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
});
