const { chromium } = require('@playwright/test');
const { writeFileSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const site = path.resolve(__dirname, '../site');

async function render() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pathToFileURL(path.join(site, 'index.html')).href);
    const [card, icon] = await page.evaluate(() => {
      const card = document.createElement('canvas');
      card.width = 1200;
      card.height = 630;
      const c = card.getContext('2d');
      c.imageSmoothingEnabled = false;
      rect(c, 0, 0, 1200, 630, '#71cef6');
      W = screenCanvas.width = 400;
      ({ tee, cup } = paintLandscape(still, W, 'island', 0));
      draw(0);
      c.drawImage(screenCanvas, 0, 282, 1200, 348);

      const logo = $('logo');
      c.save();
      c.translate(111, 57);
      c.scale(6, 6);
      for (let i = 0; i < 5; i++) {
        for (const y of [9 - i * 2, 9 + i * 2]) {
          rect(c, i * 2, y, 5, 4, ink);
          rect(c, 63 - i * 2, y, 5, 4, ink);
        }
        rect(c, 42 + i, 17 - i * 4, 4, 4, ink);
      }
      c.drawImage(logo, 0, 0, 23, 22, 16, 0, 23, 22);
      c.drawImage(logo, 27, 0, 89, 22, 74, 0, 89, 22);
      c.restore();
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = 'bold 36px Menlo, monospace';
      c.fillText(document.querySelector('#brief p').textContent, 600, 255);

      const icon = document.createElement('canvas');
      icon.width = icon.height = 96;
      const f = icon.getContext('2d');
      f.imageSmoothingEnabled = false;
      f.drawImage(logo, 0, 0, 23, 22, 2, 4, 92, 88);
      return [card, icon].map(canvas => canvas.toDataURL().split(',')[1]);
    });
    writeFileSync(path.join(site, 'dom-golf.png'), Buffer.from(card, 'base64'));

    // An ICO directory with a single 96 × 96 PNG.
    const png = Buffer.from(icon, 'base64');
    const header = Buffer.alloc(22);
    header.set([0, 0, 1, 0, 1, 0, 96, 96, 0, 0, 1, 0, 32, 0]);
    header.writeUInt32LE(png.length, 14);
    header.writeUInt32LE(header.length, 18);
    writeFileSync(path.join(site, 'favicon.ico'), Buffer.concat([header, png]));
  } finally {
    await browser.close();
  }
}

render();
