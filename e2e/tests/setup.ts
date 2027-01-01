import { readFileSync } from 'node:fs';
import { expect, test as setup } from '@playwright/test';
import { admin, createProject } from './data.js';

setup('sets up the installation and a first project', async ({ page }) => {
  const log = readFileSync(new URL('../server.log', import.meta.url), 'utf8');
  const code = /Setup code: (\w+)/.exec(log)?.[1] ?? '';

  await page.goto('/');
  await page.getByLabel('Setup code').fill(code);
  await page.getByLabel('Organisation name').fill('Acme');
  await page.getByLabel('Your name').fill(admin.name);
  await page.getByLabel('Email address').fill(admin.email);
  await page.getByLabel('Password').fill(admin.password);
  await page.getByRole('button', { name: 'Finish setup' }).click();
  await expect(page.getByRole('heading', { name: `Welcome, ${admin.name}` })).toBeVisible();

  await createProject(page.request, { key: 'WEB', name: 'Website', visibility: 'ORGANISATION' });
  await page.context().storageState({ path: 'admin-session.json' });
});
