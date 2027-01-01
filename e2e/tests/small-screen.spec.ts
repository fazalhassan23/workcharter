import { expect, test } from '@playwright/test';
import { post } from './data.js';

test.use({ viewport: { width: 375, height: 740 } });

test('never makes a phone scroll sideways', async ({ page }) => {
  await post(page.request, '/projects/WEB/items', {
    title: 'A_title_with_no_spaces_that_goes_on_and_on_and_on_to_see_what_a_narrow_screen_does',
  });

  for (const path of [
    '/',
    '/projects/WEB',
    '/projects/WEB?layout=board',
    '/projects/WEB/sprints',
    '/projects/WEB/reports',
    '/projects/WEB/settings',
    '/people',
    '/notifications',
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
