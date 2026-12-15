// The public demo (spec 0001): it says it is a prototype and stays out of search results.
// These run locally, in CI and against the live link (PLAYWRIGHT_BASE_URL), so they check what the
// server really sends: headers and status codes through the request fixture, the page through a browser.
import { expect, test } from '@playwright/test';

const TITLE = 'Pike Quote Builder (prototype)';
const NOINDEX = 'noindex, nofollow';

test('the sidebar says this is a prototype (AC-5)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('prototype-notice')).toHaveText(
    'Prototype for a university brief. Rates are estimates, and your changes stay in this browser.',
  );
});

test('the home page asks not to be indexed and is titled as a prototype (AC-14)', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(TITLE);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', NOINDEX);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', TITLE);
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', TITLE);
});

// Playwright reports header names in lowercase, whatever case the server sent.
for (const [kind, path, status] of [
  ['the home page', '/', 200],
  ['a quote page', '/quotes/q-2027-0001-r1', 200],
  ['a page that does not exist', '/no-such-page-in-the-demo', 404],
] as const) {
  test(`${kind} is served with the noindex header (AC-14)`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(status);
    expect(response.headers()['x-robots-tag']).toBe(NOINDEX);
  });
}

test('there is no robots.txt, so crawlers can read the noindex (AC-14)', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200); // broken on purpose by /check verify (throwaway branch)
});
