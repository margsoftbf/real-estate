import { randomUUID } from 'node:crypto';
import { expect, Page, test } from '@playwright/test';

const PASSWORD = 'Password123!';
const CITY = {
  display_name: 'Krakow, Lesser Poland Voivodeship, Poland',
  lat: '50.0614',
  lon: '19.9366',
  place_id: 1,
  type: 'city',
  importance: 0.8,
};

const signUp = async (page: Page, role: string) => {
  const email = `${randomUUID()}@example.com`;

  await page.goto('/register');
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm Password/).fill(PASSWORD);
  await page.getByLabel(role).check();
  await page.getByLabel(/^I agree to the Terms/).check();
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.waitForURL('**/login**');

  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL('**/dashboard');
};

const publishListing = async (page: Page, title: string) => {
  await page.route('https://nominatim.openstreetmap.org/**', (route) =>
    route.fulfill({ json: [CITY] })
  );
  await page.goto('/landlord/add-listing');
  await page.getByLabel(/^Title/).fill(title);
  await page.getByLabel(/^Price/).fill('1500');
  await page.getByPlaceholder('Search for a city...').fill('Krakow');
  await page.getByText(CITY.display_name).click();
  await page.getByLabel(/^Country/).fill('Poland');
  await page.getByRole('button', { name: 'Create Listing' }).click();
  await page.waitForURL('**/landlord/my-listings');
  await expect(page.getByText(title)).toBeVisible();
};

test('a tenant rents a home published by a landlord', async ({ browser }) => {
  const title = `Loft ${randomUUID().slice(0, 8)}`;
  const [landlord, tenant] = await Promise.all([
    browser.newPage(),
    browser.newPage(),
  ]);
  await Promise.all([
    signUp(landlord, 'List properties'),
    signUp(tenant, 'Rent or buy'),
  ]);

  await publishListing(landlord, title);

  await tenant.goto('/rent');
  await tenant.getByRole('link', { name: title }).click();
  await tenant.waitForURL('**/properties/**');
  await expect(tenant.getByRole('heading', { name: title })).toBeVisible();
  const listingUrl = tenant.url();
  await tenant
    .getByLabel('Message (optional)')
    .fill('I would like to move in next month.');
  await tenant.getByRole('button', { name: 'Send application' }).click();
  await expect(tenant.getByText('Application sent')).toBeVisible();

  await landlord.goto('/landlord/applications');
  await landlord.getByRole('button', { name: 'Accept', exact: true }).click();
  await landlord
    .getByRole('dialog')
    .getByRole('button', { name: 'Accept' })
    .click();
  await expect(landlord.getByText('Application accepted')).toBeVisible();

  await tenant.goto('/dashboard');
  await expect(tenant.getByText(title)).toBeVisible();
  await expect(tenant.getByText('accepted', { exact: true })).toBeVisible();

  const response = await tenant.goto(listingUrl);
  expect(response?.status()).toBe(404);

  await landlord.getByRole('button', { name: 'End rental' }).click();
  await landlord
    .getByRole('dialog')
    .getByRole('button', { name: 'End rental' })
    .click();
  await expect(landlord.getByText(/^Rental ended/)).toBeVisible();
  await expect(
    landlord.getByRole('button', { name: 'End rental' })
  ).toBeHidden();
});
