import { expect, test } from '@playwright/test';

test.use({ locale: 'zh-CN' });

test('defaults to English regardless of browser language and remembers explicit language choice', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('domain-selector-btn')).toContainText('Remote Sensing Image Segmentation');
  await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: '简体中文', exact: true }).click();
  await expect(page.getByTestId('domain-selector-btn')).toContainText('遥感影像分割');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

  await page.reload();
  await expect(page.getByTestId('domain-selector-btn')).toContainText('遥感影像分割');
  await expect(page.getByRole('button', { name: '简体中文', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'English', exact: true }).click();
  await page.reload();
  await expect(page.getByTestId('domain-selector-btn')).toContainText('Remote Sensing Image Segmentation');
  await expect(page.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
