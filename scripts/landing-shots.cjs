// Takes the real app screenshots used on the landing page (public/landing/*.png).
// Run against a local server in demo mode: PORT=3100 npm start, then node scripts/landing-shots.cjs
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const OUT = `${__dirname}/../public/landing`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  await ctx.grantPermissions(['notifications'], { origin: BASE });
  const page = await ctx.newPage();
  const quiet = () => page.addStyleTag({ content: 'div.fixed[aria-live="polite"]{display:none!important}' });

  // Customer: cake options sheet.
  await page.goto(`${BASE}/s/eroor-demo/menu`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await quiet();
  const choose = page.getByRole('button', { name: /^Choose$/ }).first();
  await choose.scrollIntoViewIfNeeded();
  await choose.tap();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/order-options.png` });
  await page.keyboard.press('Escape');

  // Customer: checkout dates.
  await page.getByRole('button', { name: /^Add$/ }).first().tap();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /check out/i }).last().tap();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/order-dates.png` });

  // Baker: board with a few sample orders, then insights.
  await page.goto(`${BASE}/s/candy-demo/kitchen`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await quiet();
  for (let i = 0; i < 3; i += 1) {
    await page.getByRole('button', { name: 'Simulate order' }).tap();
    await page.waitForTimeout(500);
  }
  const firstCard = page.getByText(/^CD-/).first();
  await firstCard.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/kitchen-board.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Insights' }).tap();
  await page.waitForTimeout(1000);
  await page.getByText('Only you see this page').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/kitchen-insights.png` });

  await browser.close();
})();
