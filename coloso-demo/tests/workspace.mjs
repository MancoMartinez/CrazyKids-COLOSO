import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
await mkdir('.impeccable/review', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const offline = process.argv.includes('--offline');
const base = offline ? pathToFileURL(`${process.cwd()}/dist-single/index.html`).href : 'http://127.0.0.1:5274/';
const requests = [];
if (offline) {
  await page.context().setOffline(true);
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
}
try {
  await page.goto(`${base}#/demo/inbox`);
  await expect(page.locator('.chat')).toBeVisible();
  await expect(page.locator('.demo-content')).toHaveCSS('opacity', '1');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '.impeccable/review/hero-repro.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: '.impeccable/review/desktop.png', fullPage: true });
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  await page.goto(`${base}#/demo/flow`);
  await expect(page.locator('.demo-content')).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Etapa siguiente', exact: true }).click();
  await expect(page.locator('.flow-chapters button.active')).toContainText('Catálogo');
  await page.getByRole('button', { name: 'Reproducir explicación', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pausar explicación', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Pausar explicación', exact: true }).click();
  await page.getByRole('button', { name: 'Reiniciar explicación', exact: true }).click();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(stored);
  await page.screenshot({ path: '.impeccable/review/flow-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '.impeccable/review/flow-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto(`${base}#/demo/inbox`);
  await expect(page.locator('.chat')).toBeVisible();
  await expect(page.locator('.demo-content')).toHaveCSS('opacity', '1');
  await page.waitForTimeout(600);
  await page.screenshot({ path: '.impeccable/review/mobile.png', fullPage: true });
  await page.getByRole('button', { name: /Ficha del cliente/ }).click();
  await expect(page.getByRole('button', { name: 'Completar perfil', exact: true })).toBeVisible();
  await page.screenshot({ path: '.impeccable/review/mobile-profile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
  console.log('PASS: desktop/mobile, motion controls, state isolation and zero browser errors.');
} finally {
  await browser.close();
}
