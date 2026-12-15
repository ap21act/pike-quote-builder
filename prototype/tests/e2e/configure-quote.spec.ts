// The Configure quote screen, driven in a real browser. Numbers are from docs/pricing-model.md.
import { expect, test, type Page } from '@playwright/test';

const QUOTE_URL = '/quotes/q-2027-0001-r1';

async function openWorkedExample(page: Page) {
  await page.goto(QUOTE_URL);
  await expect(page.getByRole('heading', { name: 'PQ-2027-0001 · Rev 1' })).toBeVisible();
}

test('opens from the quotes list and shows the worked example: £10,712.69', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'PQ-2027-0001' }).click();
  await expect(page).toHaveURL(new RegExp(`${QUOTE_URL}$`));

  await expect(page.getByTestId('total')).toHaveText('£10,712.69');
  await expect(page.getByTestId('per-book')).toHaveText('£10.71 per book');
  await expect(page.getByTestId('value-setup')).toHaveText('£52.50');
  await expect(page.getByTestId('value-labour')).toHaveText('£2,050.00');
  await expect(page.getByTestId('value-machine')).toHaveText('£388.89');
  await expect(page.getByTestId('value-lead')).toHaveText('£699.14');
  await expect(page.getByTestId('value-markup')).toHaveText('£2,307.16');
  await expect(page.getByTestId('value-shipping')).toHaveText('£715.00');
  await expect(page.getByTestId('lead-time-help')).toHaveText(
    '12 working days from 14 Dec 2026, skipping weekends and the non-working days on 25 Dec, 28 Dec and 1 Jan → Priority band, +10%',
  );
  await expect(page.getByTestId('fit-label')).toHaveText('14 of 24 fit');
  await expect(page.getByTestId('allocated')).toHaveText('1,000 of 1,000 books allocated');
  await expect(page.locator('[data-testid^="rule-"][data-applies="true"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Send quote' })).toBeEnabled();
});

test('a small order: the SMALL_ORDER rule from the price list adds 10%', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByLabel('Quantity').fill('40');
  await expect(page.getByTestId('rule-DELIVERY_SPLIT')).toHaveAttribute('data-applies', 'true');
  await expect(page.getByRole('button', { name: 'Send quote' })).toBeDisabled();

  await page.getByLabel('Books to Leeds showroom').fill('40');
  for (const site of ['Glasgow', 'Manchester', 'Bristol', 'Inverness']) {
    await page.getByLabel(`Books to ${site} showroom`).fill('0');
  }
  await expect(page.getByTestId('allocated')).toHaveText('40 of 40 books allocated');
  await expect(page.getByTestId('rule-SMALL_ORDER')).toHaveAttribute('data-applies', 'true');
  await expect(page.getByTestId('rule-SMALL_ORDER')).toContainText('Fewer than 50 books: 10% small-order charge added.');
  await expect(page.getByTestId('line-rules')).toContainText('Rule adjustments +10%');
  await expect(page.getByRole('button', { name: 'Send quote' })).toBeEnabled();
});

test('a date under 3 working days away cannot be quoted', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByLabel('Date required').fill('2026-12-16');
  await expect(page.getByTestId('lead-time-help')).toContainText('2 working days');
  await expect(page.getByTestId('blocker')).toContainText('only 2 working days away');
  await expect(page.getByRole('button', { name: 'Send quote' })).toBeDisabled();

  await page.getByLabel('Date required').fill('2027-01-29');
  await expect(page.getByTestId('line-lead')).toContainText('Standard');
  await expect(page.getByTestId('value-lead')).toHaveText('£0.00');
});

test('swatches that do not fit block the quote', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByLabel('Width').fill('200');
  await page.getByLabel('Height').fill('200');
  await expect(page.getByTestId('fit-label')).toHaveText('14 of 0 fit');
  await expect(page.getByTestId('rule-MAX_SWATCHES')).toHaveAttribute('data-applies', 'true');
  await expect(page.getByTestId('rule-SWATCH_TOO_BIG')).toHaveAttribute('data-applies', 'true');
  await expect(page.getByRole('button', { name: 'Send quote' })).toBeDisabled();
});

test('a fabric Pike supplies is charged per metre (line 8)', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByRole('button', { name: /Natural ML-01/ }).click();
  // 150 cm roll, 150 mm swatches: 100 rows × 0.15 m + 12% waste = 16.8 m at £12.00.
  await expect(page.getByTestId('value-fabric')).toHaveText('£201.60');
  await expect(page.getByTestId('swatch-count')).toHaveText('15 distinct swatches in each book');
});

test('a price changed by hand is marked, logged and can be undone', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByRole('button', { name: 'Change 1. Setup by hand' }).click();
  await page.getByLabel('New value for 1. Setup').fill('60');
  await page.getByLabel('New value for 1. Setup').press('Enter');

  await expect(page.getByTestId('value-setup')).toHaveText('£60.00');
  await expect(page.getByTestId('line-setup')).toHaveAttribute('data-overridden', 'true');
  await expect(page.getByTestId('line-setup')).toContainText('engine says £52.50');
  await expect(page.getByTestId('total')).not.toHaveText('£10,712.69');

  await page.getByRole('button', { name: /Show changes made by hand/ }).click();
  await expect(page.getByTestId('override-log')).toContainText('Jane Smith');
  await expect(page.getByTestId('override-log')).toContainText('1. Setup £52.50 → £60.00');

  await page.getByRole('button', { name: 'Undo all changes' }).click();
  await expect(page.getByTestId('total')).toHaveText('£10,712.69');
  await expect(page.getByTestId('override-log')).toContainText('1. Setup £60.00 → the engine figure');
});

test('sending locks the quote and its price', async ({ page }) => {
  await openWorkedExample(page);
  await page.getByRole('button', { name: 'Send quote' }).click();
  await expect(page.getByText('This quote is sent and locked')).toBeVisible();
  await expect(page.getByLabel('Quantity')).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Price (as sent)' })).toBeVisible();

  await page.getByRole('link', { name: 'Preview quote' }).click();
  await expect(page.getByTestId('document-total')).toHaveText('£10,712.69');
  await expect(page.getByTestId('quote-document')).toContainText('Valid until');
  await expect(page.getByTestId('quote-document')).toContainText('13 Jan 2027');

  await page.goto('/');
  const row = page.getByRole('row', { name: /PQ-2027-0001/ });
  await expect(row).toContainText('Sent');
  await expect(row).toContainText('£10,712.69');
});

test('the public demo says it is a prototype and stays out of search (spec 0001)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('prototype-notice')).toHaveText(
    'Prototype for a university brief. Rates are estimates, and your changes stay in this browser.',
  );
  await expect(page).toHaveTitle('Pike Quote Builder (prototype)');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});
