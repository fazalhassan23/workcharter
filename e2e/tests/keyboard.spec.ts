import { expect, test } from '@playwright/test';
import { createProject, post } from './data.js';

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage({ storageState: 'admin-session.json' });
  await createProject(page.request, { key: 'KEY', name: 'Keys', visibility: 'ORGANISATION' });
  for (const title of ['First', 'Second', 'Third']) {
    await post(page.request, '/projects/KEY/items', { title });
  }
  await page.close();
});

test('names the browser tab after the page', async ({ page }) => {
  await page.goto('/projects/KEY/reports');
  await expect(page).toHaveTitle('Reports · Keys · WorkCharter');

  await page.goto('/projects/KEY');
  await expect(page).toHaveTitle('Keys · WorkCharter');
  await page.getByRole('link', { name: 'First' }).click();
  await expect(page).toHaveTitle('KEY-1 First · WorkCharter');
  await page.keyboard.press('Escape');
  await expect(page).toHaveTitle('Keys · WorkCharter');
});

test('can skip past the menu', async ({ page }) => {
  await page.goto('/projects/KEY');
  await expect(page.getByRole('link', { name: 'First' })).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('keeps the focus in place after renaming in a list', async ({ page }) => {
  await page.goto('/projects/KEY');
  const rename = page.getByRole('button', { name: 'Rename KEY-1' });

  for (const key of ['Escape', 'Enter']) {
    await rename.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press(key);
    await expect(rename).toBeFocused();
  }
});

test('keeps the focus on a card that is moved on the board', async ({ page }) => {
  await page.goto('/projects/KEY?layout=board');
  const up = page.getByRole('button', { name: 'Move KEY-3 up' });
  const down = page.getByRole('button', { name: 'Move KEY-3 down' });

  await up.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Move KEY-3 down' })).toBeEnabled();
  await expect(up).toBeFocused();
  // at the top there is no further up, so the focus goes to the other direction
  await page.keyboard.press('Enter');
  await expect(down).toBeFocused();

  const status = page.getByRole('combobox', { name: 'Status of KEY-3' });
  await status.focus();
  await status.selectOption({ label: 'In progress' });
  await expect(page.getByRole('region', { name: 'In progress' }).getByText('Third')).toBeVisible();
  await expect(status).toBeFocused();
});
