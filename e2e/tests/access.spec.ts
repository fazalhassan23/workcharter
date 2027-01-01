import { type Browser, expect, test } from '@playwright/test';
import { createProject, post } from './data.js';

/** Creates an account and signs in with it for the first time, choosing a password. */
async function newGuest(browser: Browser, email: string) {
  const admin = await browser.newPage({ storageState: 'admin-session.json' });
  const { user, temporaryPassword } = await post<{
    user: { id: string };
    temporaryPassword: string;
  }>(admin.request, '/users', { name: 'Gus', email, role: 'GUEST' });
  await admin.close();

  const page = await browser.newPage({ storageState: { cookies: [], origins: [] } });
  await page.goto('/');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(temporaryPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Temporary password').fill(temporaryPassword);
  await page.getByLabel('New password').fill('another long password');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Welcome/ })).toBeVisible();
  return { page, id: user.id };
}

test('hides private projects and gives guests nothing to change', async ({ browser, page }) => {
  await createProject(page.request, { key: 'SECRET', name: 'Secret', visibility: 'PRIVATE' });
  await post(page.request, '/projects/WEB/items', { title: 'Visible to all' });
  const { page: guest, id } = await newGuest(browser, 'gus@example.com');

  await expect(guest.getByRole('link', { name: 'Secret' })).toHaveCount(0);
  await expect(guest.getByRole('link', { name: 'People' })).toHaveCount(0);
  expect((await guest.request.get('/api/v1/projects/SECRET')).status()).toBe(404);
  expect((await guest.request.get('/api/v1/users')).status()).toBe(404);

  // a guest sees nothing until added to a project, and then can only look
  expect((await guest.request.get('/api/v1/projects/WEB')).status()).toBe(404);
  const added = await page.request.put(`/api/v1/projects/WEB/members/${id}`, {
    data: { role: 'MEMBER' },
  });
  expect(added.ok()).toBe(true);
  await guest.goto('/projects/WEB');
  await expect(guest.getByRole('link', { name: 'Visible to all' })).toBeVisible();
  await expect(guest.getByRole('textbox', { name: 'New item title' })).toHaveCount(0);
  await expect(guest.getByRole('button', { name: /^Rename/ })).toHaveCount(0);
  await guest.close();
});

test('lets an admin download all data', async ({ page }) => {
  await page.goto('/people');

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download all data' }).click();

  expect((await download).suggestedFilename()).toBe('workcharter.json');
});
