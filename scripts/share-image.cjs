const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function main() {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.addStyleTag({ content: `
      .section, .site-footer, .theme, .contact-links, nav { display:none }
      .bar::after { content:"lsh33lxm.github.io"; font: 20px Georgia; }
      .about { height: 510px; }
      .biography { font-size:18px; }
    ` });
    await page.screenshot({ path: path.join(root,'assets/share.png') });
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
