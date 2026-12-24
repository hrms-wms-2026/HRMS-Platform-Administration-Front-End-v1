import { test, expect } from '@playwright/test';
import { installSystemConfigAdminMocks } from '../fixtures/mock-admin-api';

/**
 * PA-12 (DEC-060, security finding F-03): the support bell polls every 60 s. Its poll is marked as a background
 * request so the API does not extend the admin session, and when the session ends the app goes to login once and
 * the bell stops polling. The clock is faked so minutes pass instantly.
 */
test('the bell poll is a background request and an ended session goes to login once', async ({ page }) => {
  const summaryHeaders: (string | undefined)[] = [];
  const otherAdminCallsWithHeader: string[] = [];
  let sessionEnded = false;

  await installSystemConfigAdminMocks(page);
  // Registered later, so these win over the shared mocks.
  await page.route('**/admin/v1/auth/me', (route) =>
    route.fulfill({
      status: sessionEnded ? 401 : 200,
      contentType: 'application/json',
      body: JSON.stringify({
        platform_user_id: 'e2e-admin-user',
        email: 'admin@example.com',
        platform_role: 'Platform Super Admin',
        expires_at: '2099-01-01T00:00:00Z',
        mfa_required: false,
        permissions: ['platform.system_config.read', 'platform.support.read'],
      }),
    }),
  );
  await page.route('**/admin/v1/support/summary', (route) => {
    summaryHeaders.push(route.request().headers()['x-background-request']);
    return route.fulfill({
      status: sessionEnded ? 401 : 200,
      contentType: 'application/json',
      body: JSON.stringify(
        sessionEnded
          ? { status: 401, title: 'Unauthorized' }
          : { awaiting_support: 3, awaiting_support_assigned_to_me: 1, open_unassigned: 2 },
      ),
    });
  });
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('/admin/v1/') && !url.includes('/support/summary') && request.headers()['x-background-request']) {
      otherAdminCallsWithHeader.push(url);
    }
  });

  await page.clock.install();
  await page.goto('/system-config/providers');
  await expect(page.getByRole('heading', { name: 'Providers Overview' })).toBeVisible();

  // First poll at start, then one per minute. One minute at a time: the bell drops a poll that is still running
  // when the next one is due, so two minutes at once can cancel the first before it is sent.
  await expect.poll(() => summaryHeaders.length).toBe(1);
  await page.clock.runFor(60_000);
  await expect.poll(() => summaryHeaders.length).toBe(2);
  await page.clock.runFor(60_000);
  await expect.poll(() => summaryHeaders.length).toBe(3);
  expect(summaryHeaders.every((value) => value === '1')).toBe(true);
  expect(otherAdminCallsWithHeader).toEqual([]);

  // The idle timeout passes on the server: the next poll gets 401.
  sessionEnded = true;
  const pollsBeforeEnd = summaryHeaders.length;
  await page.clock.runFor(60_000);

  await expect(page).toHaveURL(/\/auth\/login/);
  await expect.poll(() => summaryHeaders.length).toBe(pollsBeforeEnd + 1);

  // No loop: more time passes, the bell stays stopped and the app stays on login.
  await page.clock.runFor(5 * 60_000);
  expect(summaryHeaders.length).toBe(pollsBeforeEnd + 1);
  await expect(page).toHaveURL(/\/auth\/login/);
});
