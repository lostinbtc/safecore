// Render the static Overview artwork at 3x with the project's offline Chromium.
// Shipping one layer avoids recompositing a stroked SVG and three gradients.
const {chromium} = require('playwright');
const {readFile} = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const source = await readFile(path.join(__dirname, '../docs/wallet-lines.svg'), 'base64');
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 430, height: 210}, deviceScaleFactor: 3, offline: true});
    await page.setContent(`<style>body {
      margin: 0;
      width: 100vw;
      height: 100vh;
      background:
        url(data:image/svg+xml;base64,${source}) center / 100% 100% no-repeat,
        radial-gradient(ellipse 70% 120% at 107% 20%, #2d5796, transparent),
        radial-gradient(ellipse 80% 96% at 0 -20%, #1e5053, transparent),
        linear-gradient(115deg, #10363d, #12293d 57%, #1b3354);
    }</style>`);
    await page.screenshot({path: path.join(__dirname, '../www/assets/wallet-lines.png')});
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
