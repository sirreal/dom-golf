const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { expect, test } = require('@playwright/test');

const url = process.env.DOM_GOLF_URL || pathToFileURL(path.join(__dirname, '../site/index.html')).href;
const names = [
  'Island Nine', 'The Back Nine', 'Foster Island', 'The Adoption Agency',
  'Foreign Territory', 'Character Country', 'The Quirks Course', 'The Nineteenth Hole'
];

async function choose(page, name) {
  await page.locator('#courses').click();
  await page.locator('.destination').filter({ hasText: name }).click();
  await expect(page.locator('#courseName')).toHaveText(name);
}

for (const name of names.slice(1)) {
  test(name + ' plays through to its own scorecard', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await choose(page, name);
    const holes = name === 'The Nineteenth Hole' ? 1 : 9;
    await expect(page.locator('#nav')).toBeVisible({ visible: holes > 1 });
    const titles = new Set();
    for (let i = 1; i <= holes; i++) {
      await expect(page.locator('#hole')).toHaveText('HOLE 0' + i + ' / 0' + holes);
      titles.add(await page.locator('#name').innerText());
      const editor = page.locator('#html');
      const start = await editor.inputValue();
      await expect(page.locator('#match')).toHaveText('Matches');
      await page.locator('#hint').click();
      await expect(page.locator('#tip')).not.toBeEmpty();
      await page.locator('#reveal').click();
      const shot = await page.locator('#solution').textContent();
      expect(Buffer.byteLength(shot)).toBeLessThan(Buffer.byteLength(start));
      await editor.fill(shot);
      await expect(page.locator('#par')).toHaveText('PAR ' + Buffer.byteLength(shot) + ' B');
      await expect(page.locator('#match')).toHaveText('Matches');
      await page.locator('#swing').click();
      await expect(page.locator('#title')).toHaveText(i === holes ? 'Course complete!' : 'On par!');
      if (i < holes) await page.getByRole('button', { name: 'Next hole →' }).click();
    }
    expect(titles.size).toBe(holes);
    await page.getByRole('button', { name: 'View scorecard' }).click();
    await expect(page.locator('#content .eyebrow')).toContainText(name + ' complete!');
    await expect(page.locator('.winner')).toHaveCount(holes);
    await expect(page.getByRole('button', { name: 'Copy score' })).toBeVisible();
    await page.getByRole('button', { name: 'Share scorecard' }).click();
    await expect(page.getByRole('button', { name: 'Save PNG' })).toBeEnabled();
    await expect(page.locator('#card')).toHaveAccessibleName(new RegExp(name + ' · ' + holes + ' of ' + holes + ' complete'));
    await page.getByRole('button', { name: 'Back to scorecard' }).click();
    await page.getByRole('button', { name: 'Choose course', exact: true }).click();
    await expect(page.locator('.catalog button')).toHaveCount(8);
    await expect(page.locator('#content .eyebrow')).toHaveText(holes + ' of 64 holes complete');
    await page.locator('.destination').first().click();
    await expect(page.locator('#progress')).toHaveText('0/9');
    if (await page.evaluate(() => saved)) {
      await page.reload();
      await choose(page, name);
      await expect(page.locator('#progress')).toHaveText(holes + '/' + holes);
      await expect(page.locator('#delta')).toHaveText('At par');
    }
    expect(errors).toEqual([]);
  });
}

test('hole indicators open unfinished and completed holes with their drafts', async ({ page }) => {
  await page.goto(url);
  const holes = page.locator('#progress').getByRole('button');
  await expect(holes).toHaveCount(9);
  const editor = page.locator('#html');
  await editor.fill('<ul><li>A<li>B');
  await page.locator('#swing').click();
  await page.locator('#close').click();
  await expect(holes.first()).toHaveAccessibleName(/Hole 1.*complete/);
  await holes.nth(6).click();
  await expect(page.locator('#hole')).toHaveText('HOLE 07 / 09');
  await expect(holes.nth(6)).toHaveAttribute('aria-current', 'true');
  await editor.fill('unfinished');
  await page.setViewportSize({ width: 320, height: 640 });
  await holes.first().click();
  await expect(editor).toHaveValue('<ul><li>A<li>B');
  await holes.nth(6).click();
  await expect(editor).toHaveValue('unfinished');
  await expect(page.locator('#progress')).toHaveText('1/9');
});

test('Enter advances after a keyboard swing and opens the final scorecard', async ({ page }) => {
  await page.goto(url);
  const editor = page.locator('#html');
  await editor.fill('<ul><li>A<li>B');
  await editor.press('Meta+Enter');
  await expect(page.locator('#title')).toHaveText('On par!');
  await page.keyboard.press('Enter');
  await expect(page.locator('#hole')).toHaveText('HOLE 02 / 09');
  await choose(page, 'The Nineteenth Hole');
  await page.locator('#hint').click();
  await page.locator('#reveal').click();
  await editor.fill(await page.locator('#solution').textContent());
  await editor.press('Control+Enter');
  await expect(page.locator('#title')).toHaveText('Course complete!');
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveText('Scorecard');
});

test('preserves legacy shots, rejects incorrect ones and keeps separate drafts', async ({ page }) => {
  await page.goto(url);
  await page.evaluate(() => {
    localStorage.removeItem('dom-golf-courses-v1');
    localStorage.setItem('dom-golf-island-nine-v1', JSON.stringify({
      best: ['<UL><li>A<LI>B', 'wrong'], index: 1, sound: true
    }));
  });
  await page.reload();
  await expect(page.locator('#hole')).toHaveText('HOLE 02 / 09');
  await expect(page.locator('#progress')).toHaveText('1/9');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#prev').click();
  await expect(page.locator('#html')).toHaveValue('<UL><li>A<LI>B');
  await page.locator('#html').fill('island draft');
  await choose(page, 'Foster Island');
  await page.locator('#next').click();
  await page.locator('#html').fill('foster draft');
  await choose(page, 'Island Nine');
  await expect(page.locator('#html')).toHaveValue('island draft');
  await choose(page, 'Foster Island');
  await expect(page.locator('#html')).toHaveValue('foster draft');
  await page.reload();
  await expect(page.locator('#courseName')).toHaveText('Foster Island');
  await expect(page.locator('#hole')).toHaveText('HOLE 02 / 09');
  await expect(page.locator('#html')).toHaveValue('foster draft');
  await choose(page, 'Island Nine');
  await expect(page.locator('#html')).toHaveValue('island draft');
  await expect(page.locator('#progress')).toHaveText('1/9');
  await page.getByRole('button', { name: 'Restore best shot' }).click();
  await expect(page.locator('#html')).toHaveValue('<UL><li>A<LI>B');
  await page.reload();
  await expect(page.locator('#html')).toHaveValue('<UL><li>A<LI>B');
});

test('reopens the active hole with blank, unfinished and reset drafts intact', async ({ page, context }) => {
  await page.goto(url);
  const start = await page.locator('#html').inputValue();
  await page.locator('#html').fill('');
  await page.locator('#next').click();
  const draft = '<p>🏝\nunfinished';
  await page.locator('#html').fill(draft);
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(url);
  await expect(reopened.locator('#hole')).toHaveText('HOLE 02 / 09');
  await expect(reopened.locator('#html')).toHaveValue(draft);
  await expect(reopened.locator('#progress')).toHaveText('0/9');
  await reopened.locator('#prev').click();
  await expect(reopened.locator('#html')).toHaveValue('');
  await reopened.locator('#reset').click();
  await reopened.reload();
  await expect(reopened.locator('#html')).toHaveValue(start);
});

test('a later sibling does not change earlier rows in the diagram or replay', async ({ page }) => {
  await page.goto(url);
  await choose(page, 'Foster Island');
  await page.locator('#next').click();
  await page.locator('#next').click();
  await expect(page.locator('#name')).toHaveText('Two Guests');
  const editor = page.locator('#html');
  const start = await editor.inputValue();
  await editor.fill(start.replace('</div>', ''));
  await expect(page.locator('#match')).toHaveText('Differs');
  const diagrams = page.locator('#diagram .tree');
  await expect(diagrams).toHaveCount(2);
  for (const diagram of await diagrams.all()) {
    await expect(diagram.locator('.branch:not(.bad) :is(b,em)')).toHaveText(['div', '"A"']);
  }

  await editor.fill(start.replace('</div>', '<br></div>'));
  await expect(page.locator('#diagram .bad b')).toHaveText(['br']);
  await expect(page.locator('#diagram .bad')).toHaveCount(1);

  await editor.fill('<div>A</div><q>');
  await page.locator('#replay').click();
  await expect(page.locator('#frames .bad b')).toHaveText(['q']);
  await expect(page.locator('#frames .bad')).toHaveCount(1);
});

test('replay uses the selected document mode', async ({ page }) => {
  await page.goto(url);
  for (const name of ['The Quirks Course', 'The Back Nine']) {
    await choose(page, name);
    await page.locator('#html').fill('<p>A<table><td>B');
    await page.locator('#replay').click();
    const table = page.locator('#frames .branch').filter({ hasText: 'table' });
    expect(await table.locator('i').textContent()).toBe(name === 'The Quirks Course' ? '  └─' : '└─');
    await page.locator('#close').click();
  }
});

test('course menu fits narrow screens and works without saved scores', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(url);
  for (const name of names) {
    await page.locator('#courses').click();
    expect(await page.locator('#modal').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.locator('.destination').filter({ hasText: name }).click();
    const fits = await page.evaluate(() => {
      const nodes = document.querySelectorAll('#courseBar, #courses, #editor .bar');
      return document.body.scrollWidth <= innerWidth && [...nodes].every(n => n.scrollWidth <= n.clientWidth);
    });
    expect(fits, name).toBe(true);
  }
  await page.locator('#scores').click();
  await expect(page.locator('#content')).toContainText('Scores will reset');
});
