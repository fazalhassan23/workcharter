import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { post } from './data.js';

async function violations(page: Page) {
  await expect(page.getByText('Loading…')).toHaveCount(0);
  const found = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return found.violations.map(({ id, nodes }) => ({
    id,
    at: nodes.map(({ target }) => target.join(' ')),
  }));
}

let itemPath = '';

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage({ storageState: 'admin-session.json' });
  const item = await post<{ key: string }>(page.request, '/projects/WEB/items', {
    title: 'Something to look at',
  });
  itemPath = `/items/${item.key}`;
  await page.close();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('has no accessibility violations on the main pages', async ({ page }) => {
      for (const path of [
        '/',
        '/projects/WEB',
        '/projects/WEB?layout=board',
        '/projects/WEB/sprints',
        '/projects/WEB/reports',
        '/projects/WEB/settings',
        '/notifications',
        '/people',
        '/password',
        itemPath,
      ]) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        expect.soft(await violations(page), path).toEqual([]);
      }
    });

    test('has none in the item panel or on the sign-in page', async ({ page }) => {
      await page.goto('/projects/WEB');
      await page.getByRole('link', { name: 'Something to look at' }).first().click();
      await expect(page.getByRole('dialog', { name: 'Item' }).getByLabel('Title')).toBeVisible();
      expect.soft(await violations(page), 'panel').toEqual([]);

      await page.context().clearCookies();
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
      expect.soft(await violations(page), 'sign in').toEqual([]);
    });
  });
}
