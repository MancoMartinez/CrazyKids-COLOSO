import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:5274/#/propuesta/inicio');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
  await expect(page.locator('.cinema-route')).toHaveCSS('opacity', '1');
  await page.waitForTimeout(2200);
  await expect(page.locator('.stellar-scene canvas')).toBeVisible();
  expect(await page.locator('.scene-fallback').count()).toBe(0);
  const a = await page.locator('.stellar-scene canvas').screenshot();
  await page.mouse.move(1100, 200);
  await page.waitForTimeout(500);
  const b = await page.locator('.stellar-scene canvas').screenshot();
  expect(a.equals(b)).toBe(false);
  await page.screenshot({ path: 'test-results/experience-cover.png', fullPage: true });
  await page.getByRole('button', { name: 'Buscar capas y módulos' }).click();
  await page.getByLabel('Buscar capa o módulo').fill('Del contacto');
  await page.keyboard.press('Enter');
  await expect(page.locator('.stellar-scene')).toHaveAttribute('data-shape', 'embudo');
  await expect(page.locator('.cinema-route')).toHaveCSS('opacity', '1');
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: 'Paso siguiente', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Retoma la compra' })).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/experience-circuit.png', fullPage: true });
  await page.getByRole('button', { name: 'Cambiar tema' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await page.getByRole('button', { name: 'Cambiar tema' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/experience-light.png', fullPage: true });
  await page.getByRole('button', { name: 'El sistema' }).click();
  await expect(page.locator('.demo-content')).toHaveCSS('opacity', '1');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/experience-demo.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:5274/#/propuesta/circuito');
  await expect(page.locator('.cinema-route')).toHaveCSS('opacity', '1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: 'test-results/mobile-circuit.png', fullPage: true });
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('crazykids-experience-v2'));
    saved.version = 0;
    saved.state.tema = 'oscuro';
    saved.state.demo.owner = 'Responsable conservado';
    localStorage.setItem('crazykids-experience-v2', JSON.stringify(saved));
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('crazykids-experience-v2')).state.demo.owner)).toBe(
    'Responsable conservado',
  );
  expect(errors).toEqual([]);
  console.log(
    'PASS: animated WebGL, pointer response, command palette, nine circuit steps, theme, mode continuity, mobile circuit, zero page errors.',
  );
} finally {
  await browser.close();
}
