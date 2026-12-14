// Run against a production preview. See README for the isolated browser dependencies.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const BASE = process.env.URL ?? 'http://127.0.0.1:4173/';
const OUT = 'screenshots';
const MID = '?P=2500&n=1&g=1&q=4&f=4&w=10&dw=1&h=6.5&s=55&i=2&d0=2&c=1';
const ALL_IN = '?P=3000&n=1&g=1&q=4&f=5&w=20&dw=1&h=8&s=60&i=0&d0=1&c=3';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const errors = [];

async function shot(name, query, options, interact) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(7000);
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(BASE + query, { waitUntil: 'networkidle' });
  await page.waitForSelector('.big-pct');
  assert.equal(await page.locator('.wordmark').innerText(), 'Goalshi');
  assert.ok(await page.getByText('Practice only. No real money.').isVisible());
  assert.doesNotMatch(await page.locator('body').innerText(), /\b(bet|pays?|payouts?)\b|¢/i);
  if (interact) await interact(page);
  await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('.area-panel').scrollTop = 0; });
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' overflows');
  const pct = await page.locator('.big-pct').textContent();
  if (!query && !interact) assert.equal(pct, '<1%');
  if (query === ALL_IN) assert.match(pct, /^(14|15|16)%$/);
  const capture = { animations: 'disabled', scale: 'css' };
  await page.screenshot({ ...capture, path: `${OUT}/${name}-viewport.png` });
  // A short desktop viewport scrolls inside the plan panel. Give it room in full-page captures.
  const viewport = page.viewportSize();
  if (viewport.width > 900) {
    const height = await page.locator('.panel').evaluate((el) => el.scrollHeight + 160);
    await page.setViewportSize({ ...viewport, height: Math.max(height, viewport.height) });
  }
  await page.screenshot({ ...capture, path: `${OUT}/${name}.png`, fullPage: true });
  await page.setViewportSize(viewport);
  await page.addScriptTag({ path: axe });
  const violations = await page.evaluate(async () => (await window.axe.run()).violations.map((v) =>
    [v.id, v.nodes.map((n) => n.target.join(' '))]));
  if (violations.length) errors.push(`${name}: ${JSON.stringify(violations)}`);
  console.log(`${name}: ${pct}, ${violations.length} accessibility violations`);
  await page.close();
}

async function moveSliders(page) {
  const price = page.getByRole('slider', { name: 'Price per client' });
  await price.press('ArrowRight');
  await page.waitForURL('**/?P=1750');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy link' }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), page.url());
  await page.reload();
  assert.equal(await price.inputValue(), '1750');
  const why = page.getByRole('button', { name: 'Why price per client matters' });
  await why.press('Enter');
  assert.equal(await why.getAttribute('aria-expanded'), 'true');
  await why.press('Escape');
  assert.equal(await why.getAttribute('aria-expanded'), 'false');
  await page.getByRole('button', { name: /^No / }).click();
  assert.match(await page.locator('.big-label').innerText(), /missing/);
  await page.getByRole('button', { name: 'Reset to defaults' }).click();
  await page.waitForURL(BASE);
  assert.equal(await price.inputValue(), '1500');
  assert.match(await page.locator('.big-label').innerText(), /hitting/);

  const steps = [
    ['Price per client', 'ArrowRight', 4, 'P=2500'],
    ['Infra and tinkering hours per week', 'ArrowLeft', 6, 'i=2'],
    ['Warm leads and referrals', 'ArrowRight', 5, 'w=10'],
    ['Share of hours on selling', 'ArrowRight', 3, 's=55'],
  ];
  for (const [name, key, n, change] of steps) {
    const slider = page.getByRole('slider', { name });
    for (let i = 0; i < n; i++) await slider.press(key);
    await page.waitForURL((url) => url.search.includes(change));
  }
  await page.getByRole('switch', { name: 'Sending domains already warmed' }).click();
  await page.waitForURL((url) => url.searchParams.get('dw') === '1');
  assert.match(await page.locator('.chart-note').innerText(), /estimates/);
  await page.locator('.rules summary').click();
}

async function touchPlan(page) {
  const guarantee = page.getByRole('switch', { name: 'Risk-reversal guarantee' });
  await guarantee.tap();
  assert.equal(await guarantee.getAttribute('aria-checked'), 'true');
  await page.waitForURL('**/?g=1');
  await page.getByRole('link', { name: 'Revenue targets' }).tap();
  await page.waitForURL('**/?g=1#targets');
  await page.getByRole('link', { name: 'Ways to improve' }).tap();
  await page.waitForURL('**/?g=1#improve');
  await page.getByRole('button', { name: 'One step' }).tap();
  assert.match(await page.locator('.lever-label').first().innerText(), /1,750/);
  await page.getByRole('button', { name: 'Full range' }).tap();
  assert.match(await page.locator('.lever-label').first().innerText(), /5,000/);
  await page.getByRole('button', { name: /^Show all / }).tap();
  assert.ok(await page.locator('.lever').count() > 3);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Show top 3' }).tap();
  await page.getByRole('button', { name: /^Apply / }).first().tap();
  await page.waitForURL((url) => url.searchParams.size > 1);
  assert.equal(await page.getByRole('slider', { name: 'Price per client' }).inputValue(), '5000');
  await page.getByRole('button', { name: 'Undo' }).tap();
  await page.waitForURL('**/?g=1');
  assert.equal(await page.getByRole('slider', { name: 'Price per client' }).inputValue(), '1500');
  assert.equal(await guarantee.getAttribute('aria-checked'), 'true');
}

async function compareChanges(page) {
  const panel = page.locator('#improve');
  const first = panel.locator('.lever').first();
  const price = page.getByRole('slider', { name: 'Price per client' });
  assert.match(await panel.innerText(), /2\.59%/);
  assert.match(await first.innerText(), /\$2,755 to \$2,570/);
  assert.match(await first.innerText(), /9\.45%/);
  assert.match(await first.innerText(), /\+6\.86 pts/);
  await first.getByRole('button').press('Enter');
  await page.waitForURL((url) => url.searchParams.get('P') === '5000');
  assert.equal(await price.inputValue(), '5000');
  assert.equal(await page.locator('.forecast-detail dd').first().textContent(), '2');
  assert.match(await panel.locator('.card-sub strong').innerText(), /9\.45%/);
  await panel.getByRole('button', { name: 'Undo' }).press('Enter');
  await page.waitForURL((url) => url.searchParams.get('P') === '2500');
  assert.equal(await price.inputValue(), '2500');
  await page.getByRole('slider', { name: 'Share of hours on selling' }).press('End');
  assert.ok(await panel.locator('.audit-warning').isVisible());
  await page.waitForURL((url) => url.searchParams.get('s') === '90');
}

const desktop = { viewport: { width: 1440, height: 900 }, colorScheme: 'light' };
const phone = { ...devices['iPhone 14'], colorScheme: 'light' };
try {
  await shot('desktop-defaults', '', desktop);
  await shot('desktop-moved', '', desktop, moveSliders);
  await shot('desktop-all-in', ALL_IN, desktop);
  await shot('desktop-mid-dark', MID, { ...desktop, colorScheme: 'dark' });
  await shot('desktop-audit', MID, desktop, compareChanges);
  await shot('mobile-defaults', '', phone);
  await shot('mobile-all-in', ALL_IN, phone);
  await shot('mobile-dark', MID, { ...phone, colorScheme: 'dark' });
  await shot('mobile-small', '', { ...phone, viewport: { width: 320, height: 740 } }, touchPlan);
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
console.log('Keyboard, touch, share URL and reset checks passed. No console errors.');
