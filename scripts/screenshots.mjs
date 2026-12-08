// Desktop + phone screenshots of the running site.
// Usage: npm run preview (in another terminal), then: npm run screenshots
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.URL ?? 'http://localhost:4173/';
const OUT = 'screenshots';
const ALL_IN = '?P=3000&n=1&g=1&q=4&f=5&w=20&dw=1&h=8&s=60&i=0&d0=1&c=3';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function shot(name, url, context, fn) {
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  if (fn) await fn(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  const pct = await page.locator('.big-pct').textContent();
  console.log(`${name}: ${pct}`);
  await page.close();
}

// Drag a few sliders with the keyboard, pausing so each change is recorded on the chart.
async function moveSliders(page) {
  const steps = [
    ['Price per client', 'ArrowRight', 4],
    ['Infra and tinkering hours per week', 'ArrowLeft', 6],
    ['Warm leads and referrals', 'ArrowRight', 5],
    ['Share of hours on selling', 'ArrowRight', 3],
  ];
  for (const [label, key, n] of steps) {
    const slider = page.getByLabel(label, { exact: true });
    await slider.focus();
    for (let i = 0; i < n; i++) {
      await page.keyboard.press(key);
      await page.waitForTimeout(450);
    }
  }
  await page.getByRole('switch', { name: 'Sending domains already warmed' }).click();
  await page.waitForTimeout(450);
  await page.locator('.rules summary').click();
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const phone = await browser.newContext({ ...devices['iPhone 14'] });

await shot('desktop-defaults', BASE, desktop);
await shot('desktop-moved', BASE, desktop, moveSliders);
await shot('desktop-all-in', BASE + ALL_IN, desktop);
await shot('mobile-defaults', BASE, phone);
await shot('mobile-all-in', BASE + ALL_IN, phone);

await browser.close();
if (errors.length) {
  console.error('Console errors:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('No console errors.');
