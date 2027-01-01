import { expect, type Page, test } from '@playwright/test';
import { createProject, post } from './data.js';

async function add(page: Page, title: string) {
  await page.getByRole('textbox', { name: 'New item title' }).fill(title);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
}

const titles = (page: Page) => page.locator('main li a');

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage({ storageState: 'admin-session.json' });
  await createProject(page.request, { key: 'FLOW', name: 'Flow', visibility: 'ORGANISATION' });
  await page.close();
});

test('adds, edits in the panel, comments and finds an item', async ({ page }) => {
  await page.goto('/projects/FLOW');
  await add(page, 'Write the welcome page');

  await page.getByRole('link', { name: 'Write the welcome page', exact: true }).click();
  const panel = page.getByRole('dialog', { name: 'Item' });
  await panel.getByLabel('Description').fill('Keep it short');
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(panel.getByText('Saved.')).toBeVisible();
  await panel.getByLabel('New comment').fill('First draft is ready');
  await panel.getByRole('button', { name: 'Add comment' }).click();
  await expect(
    panel.getByRole('listitem').filter({ hasText: 'First draft is ready' }),
  ).toBeVisible();
  await expect(panel.getByLabel('New comment')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/\/projects\/FLOW$/);

  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox', { name: 'Search' }).fill('welcome');
  await expect(
    page.getByRole('dialog', { name: 'Search items' }).getByRole('link', { name: /welcome/ }),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel.getByLabel('Description')).toHaveValue('Keep it short');

  // a reload keeps the panel; the same address opened afresh is the item's own page
  await page.reload();
  await expect(panel.getByLabel('Description')).toHaveValue('Keep it short');
  await page.goto('/');
  await page.goto('/items/FLOW-1');
  await expect(page.getByRole('heading', { level: 1, name: /Write the welcome/ })).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test('keeps what is changed from the rows', async ({ page }) => {
  await page.goto('/projects/FLOW');
  await add(page, 'Second');
  await add(page, 'Third');

  await page.getByRole('button', { name: /^Rename FLOW-2$/ }).click();
  await page.getByRole('textbox', { name: 'Title of FLOW-2' }).fill('Second, renamed');
  await page.keyboard.press('Enter');
  await page.getByRole('combobox', { name: 'Priority of FLOW-2' }).selectOption('URGENT');

  const rows = page.locator('main li');
  await rows.filter({ hasText: 'Third' }).dragTo(rows.filter({ hasText: 'Write the welcome' }));
  await expect(titles(page)).toHaveText(['Third', 'Write the welcome page', 'Second, renamed']);

  await page.reload();
  await expect(titles(page)).toHaveText(['Third', 'Write the welcome page', 'Second, renamed']);
  await expect(page.getByRole('combobox', { name: 'Priority of FLOW-2' })).toHaveValue('URGENT');
});

test('moves and adds cards on the board', async ({ page }) => {
  await page.goto('/projects/FLOW?layout=board');
  const done = page.getByRole('region', { name: 'Done' });
  const card = page.getByRole('listitem').filter({ hasText: 'Third' });

  await card.dragTo(done);
  await expect(done.getByRole('link', { name: 'Third' })).toBeVisible();

  await done.getByRole('button', { name: 'Add item to Done' }).click();
  await page.keyboard.type('Already finished');
  await page.keyboard.press('Enter');
  await expect(done.getByRole('link', { name: 'Already finished' })).toBeVisible();

  await page.reload();
  await expect(done.getByRole('link')).toHaveCount(2);
});

test('keeps every title when several are added quickly', async ({ page }) => {
  await page.goto('/projects/FLOW?layout=board');
  const review = page.getByRole('region', { name: 'In review' });
  await review.getByRole('button', { name: 'Add item to In review' }).click();
  for (const title of ['One', 'Two', 'Three']) {
    await page.keyboard.type(title);
    await page.keyboard.press('Enter');
  }
  await expect(review.getByRole('link')).toHaveCount(3);
  await page.reload();
  await expect(review.getByRole('link')).toHaveCount(3);
});

test('remembers the chosen theme', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Theme').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByLabel('Theme').selectOption('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('exports the items as CSV', async ({ page }) => {
  const response = await page.request.get('/api/v1/projects/FLOW/export.csv');
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('Write the welcome page');
});

test('asks before search takes you away from an unsaved comment', async ({ page }) => {
  await post(page.request, '/projects/WEB/items', { title: 'Half answered' });
  await post(page.request, '/projects/WEB/items', { title: 'Somewhere else' });
  await page.goto('/projects/WEB');
  await page.getByRole('link', { name: 'Half answered', exact: true }).click();
  const comment = page.getByRole('textbox', { name: 'New comment' });
  await comment.fill('Not finished');

  page.once('dialog', (confirm) => void confirm.dismiss());
  await page.keyboard.press('Control+k');
  const search = page.getByRole('dialog', { name: 'Search items' });
  await search.getByRole('searchbox').fill('Somewhere');
  await search.getByRole('link', { name: /Somewhere else/ }).click();

  await expect(comment).toHaveValue('Not finished');
});

test('offers a type an admin has added', async ({ page }) => {
  await page.goto('/item-types');
  await page.getByLabel('New type').fill('Campaign');
  await page.getByRole('button', { name: 'Add type' }).click();
  await expect(page.getByRole('button', { name: 'Delete Campaign' })).toBeVisible();

  await page.goto('/projects/WEB');
  await page.getByRole('textbox', { name: 'New item title' }).fill('Spring launch');
  await page.getByRole('combobox', { name: 'Type', exact: true }).first().selectOption('Campaign');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('link', { name: 'Spring launch', exact: true }).click();

  await expect(page.getByRole('dialog').getByLabel('Type', { exact: true }).first()).toHaveValue(
    'Campaign',
  );
});

test('changes several ticked items at once', async ({ page }) => {
  await createProject(page.request, { key: 'BULK', name: 'Bulk', visibility: 'ORGANISATION' });
  for (const title of ['One', 'Two', 'Three']) {
    await post(page.request, '/projects/BULK/items', { title });
  }
  await page.goto('/projects/BULK');

  await page.getByRole('checkbox', { name: 'Select BULK-1' }).check();
  await page.getByRole('checkbox', { name: 'Select BULK-2' }).check();
  await page.getByRole('combobox', { name: 'Set priority' }).selectOption('URGENT');

  await expect(page.getByLabel('Priority of BULK-1')).toHaveValue('URGENT');
  await expect(page.getByLabel('Priority of BULK-2')).toHaveValue('URGENT');
  await expect(page.getByLabel('Priority of BULK-3')).toHaveValue('MEDIUM');
});

test('shows on the home page what is assigned to me', async ({ page }) => {
  await post(page.request, '/projects/WEB/items', { title: 'For the home page' });
  await page.goto('/projects/WEB');
  const row = page.getByRole('listitem').filter({ hasText: 'For the home page' });
  await row.getByRole('combobox', { name: /Assignee of/ }).selectOption({ index: 1 });

  await page.goto('/');

  await expect(page.getByRole('link', { name: 'For the home page', exact: true })).toBeVisible();
});
