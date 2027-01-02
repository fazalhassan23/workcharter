import { expect, test } from '@playwright/test';
import { createProject, post } from './data.js';

test.use({ viewport: { width: 375, height: 740 } });

test('never makes a phone scroll sideways', async ({ page }) => {
  const item = await post<{ key: string }>(page.request, '/projects/WEB/items', {
    title: 'A_title_with_no_spaces_that_goes_on_and_on_and_on_to_see_what_a_narrow_screen_does',
  });
  const changed = await page.request.patch(`/api/v1/items/${item.key}`, {
    data: { description: `\`\`\`\n${'code '.repeat(60)}\n\`\`\``, descriptionVersion: 1 },
  });
  expect(changed.ok()).toBe(true);

  for (const path of [
    '/',
    '/projects/WEB',
    '/projects/WEB?layout=board',
    '/projects/WEB/sprints',
    '/projects/WEB/reports',
    '/projects/WEB/settings',
    '/people',
    '/notifications',
    `/items/${item.key}`,
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Loading…')).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(overflow, path).toBe(0);
  }
});

test('fits a sprint with a long name on a phone', async ({ page }) => {
  await createProject(page.request, { key: 'PHN', name: 'Phone', visibility: 'ORGANISATION' });
  await post(page.request, '/projects/PHN/items', { title: 'Something to plan' });
  await post(page.request, '/projects/PHN/sprints', { name: 'Abcdefghij'.repeat(5) });

  await page.goto('/projects/PHN/sprints');
  await expect(page.getByRole('combobox', { name: 'Sprint of PHN-1' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
