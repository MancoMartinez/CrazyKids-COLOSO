import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => {
  window.audioNotes = 0;
  const original = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function (...args) {
    window.audioNotes++;
    return original.apply(this, args);
  };
});
try {
  await page.goto('http://127.0.0.1:5274/#/demo/overview');
  await expect(page.locator('.demo-content')).toHaveCSS('opacity', '1');
  expect(
    await page.evaluate(async () => {
      const img = new Image();
      img.src = document.querySelector('link[rel="icon"]').href;
      await img.decode();
      return img.naturalWidth;
    }),
  ).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.audioNotes)).toBe(0);
  await page.getByRole('button', { name: 'Reiniciar demo', exact: true }).click();
  expect(await page.evaluate(() => window.audioNotes)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Limpiar demo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Listo para empezar.' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Listo para empezar.' })).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar contacto de ejemplo' }).click();
  await expect(page).toHaveURL(/demo\/inbox/);
  await page.waitForTimeout(1100);
  await page.getByRole('button', { name: 'Silenciar sonidos' }).click();
  const notes = await page.evaluate(() => window.audioNotes);
  await page.getByRole('button', { name: 'Resumen', exact: true }).click();
  await page.waitForTimeout(150);
  await expect(page.locator('.particle-transition')).toHaveAttribute('data-phase', /logo|burst/);
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'test-results/transition-particles.png' });
  expect(await page.evaluate(() => window.audioNotes)).toBe(notes);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Activar sonidos' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await page.getByRole('button', { name: /^Conversaciones/ }).click();
  await expect(page.getByRole('button', { name: 'Abrir navegación' })).toHaveAttribute('aria-expanded', 'false');
  await page.waitForTimeout(1100);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: 'test-results/refined-mobile-inbox.png', fullPage: true });
  await page.getByRole('button', { name: 'Reiniciar demo', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reiniciar demo', exact: true }).click();
  await expect(page).toHaveURL(/demo\/overview/);
  expect(errors).toEqual([]);
  console.log(
    'PASS: favicon, gesture audio, persistent mute, clear/start/reset, particle transition, mobile navigation, zero page errors.',
  );
} finally {
  await browser.close();
}
