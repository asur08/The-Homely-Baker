// Takes the real app screenshots used on the landing page (public/landing/*.png), at 3x so they
// stay sharp on phones; next/image serves them as WebP at the right size.
// Run against a local server in demo mode: PORT=3100 npm start, then npx tsx scripts/landing-shots.ts
import { createRequire } from 'node:module';
import { toIstDateString } from '@/lib/lead-time';
import { sampleWeekOrders } from './sample-week';

// Playwright comes from the machine (global install), not the app's dependencies.
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const OUT = new URL('../public/landing/', import.meta.url).pathname;

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  await ctx.grantPermissions(['notifications'], { origin: BASE });
  // A busy eight weeks in the sample kitchen (only the first time a page loads).
  const orders = sampleWeekOrders(toIstDateString(new Date()));
  await ctx.addInitScript((seed: string) => {
    if (!localStorage.getItem('sample-week')) {
      localStorage.setItem('orders:candy-demo', seed);
      localStorage.setItem('sample-week', '1');
    }
  }, JSON.stringify(orders));
  const page = await ctx.newPage();
  // Toasts off; the "(Demo)" markers are left out of these marketing pictures.
  const tidy = async () => {
    await page.addStyleTag({ content: 'div.fixed[aria-live="polite"]{display:none!important}' });
    await page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) n.textContent = n.textContent!.replace(/\s*\(Demo\)/g, '');
    });
  };

  // Customer: the celebration cake, straight from the sample link.
  await page.goto(`${BASE}/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await tidy();
  await page.screenshot({ path: `${OUT}/order-options.png` });
  await page.keyboard.press('Escape');

  // Customer: checkout dates, through the basket review.
  await page.getByRole('button', { name: 'All', exact: true }).tap();
  await page.getByRole('button', { name: /^Add$/ }).first().tap();
  await page.waitForTimeout(800);
  await page.getByTestId('mobile-tray-bar').getByRole('button', { name: 'Check out' }).tap();
  await page.getByRole('dialog', { name: 'Your basket' }).getByRole('button', { name: 'Continue' }).tap();
  await page.waitForTimeout(1200);
  await tidy();
  await page.screenshot({ path: `${OUT}/order-dates.png` });

  // Customer: the same page in Malayalam.
  await ctx.addCookies([{ name: 'lang', value: 'ml', url: BASE }]);
  await page.evaluate(() => localStorage.removeItem('tray:eroor-demo'));
  await page.goto(`${BASE}/s/eroor-demo/menu?category=cakes`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await tidy();
  await page.screenshot({ path: `${OUT}/order-malayalam.png` });
  await ctx.clearCookies();

  // Baker: the board, then insights.
  await page.goto(`${BASE}/s/candy-demo/kitchen`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await tidy();
  const firstCard = page.getByText(/^CD-/).first();
  await firstCard.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/kitchen-board.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Insights' }).tap();
  await page.waitForTimeout(1000);
  await tidy();
  await page
    .getByText('Only you see this page')
    .evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 24));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/kitchen-insights.png` });

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
