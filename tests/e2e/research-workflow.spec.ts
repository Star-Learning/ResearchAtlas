import { expect, test } from '@playwright/test';

test.use({ locale: 'en-US' });

test('Open-source Domain Selector, Knowledge Graph, Zero-Jitter Timeline, Institution Analytics & Catalogs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await test.step('Auth-free entry, monthly update stamp, and domain selector', async () => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/$/);

    await expect(page.getByText(/Updated 202\d-\d{2}-\d{2}/).first()).toBeVisible();
    await expect(page.getByTestId('github-link')).toHaveAttribute(
      'href',
      'https://github.com/Star-Learning/ResearchAtlas',
    );
    await page.getByTestId('domain-selector-btn').click();
    await expect(page.getByRole('listbox', { name: /Select research domain/i })).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-object-detection')).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-change-detection')).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-vlm-foundation-models')).toBeVisible();
    await expect(page.getByTestId('domain-option-hyperspectral-image-analysis')).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-image-restoration-fusion')).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-3d-photogrammetry-lidar')).toBeVisible();
    await expect(page.getByTestId('domain-option-sar-polsar-insar-intelligence')).toBeVisible();
    await expect(page.getByTestId('domain-option-remote-sensing-geolocalization-scene')).toBeVisible();
    await expect(page.getByTestId('domain-option-satellite-image-time-series-agriculture')).toBeVisible();
    await expect(page.getByTestId('domain-option-quantitative-remote-sensing-retrieval')).toBeVisible();
    await expect(page.getByTestId('domain-option-satellite-video-uav-tracking')).toBeVisible();
    await expect(page.getByTestId('domain-option-weather-ocean-disaster-eo')).toBeVisible();
    await expect(page.getByTestId('domain-option-time-series-forecasting')).toBeVisible();

    await page.getByTestId('domain-option-remote-sensing-3d-photogrammetry-lidar').click();
    await expect(page.getByTestId('domain-selector-btn')).toContainText('3D Remote Sensing, Photogrammetry & LiDAR');
    await expect(page.getByText(/Sat-NeRF|CityGaussian|DALES|RandLA-Net/).first()).toBeVisible();

    await page.getByTestId('domain-selector-btn').click();
    await page.getByTestId('domain-option-sar-polsar-insar-intelligence').click();
    await expect(page.getByTestId('domain-selector-btn')).toContainText('SAR, PolSAR & InSAR Intelligence');
    await expect(page.getByText(/A-ConvNets|SARATR-X|PolSAR|PhaseNet/).first()).toBeVisible();

    await page.getByTestId('domain-selector-btn').click();
    await page.getByTestId('domain-option-weather-ocean-disaster-eo').click();
    await expect(page.getByTestId('domain-selector-btn')).toContainText('Weather, Ocean & Disaster EO AI');
    await expect(page.getByText(/Pangu-Weather|GraphCast|Aurora|Sen1Floods11/).first()).toBeVisible();

    await page.getByTestId('domain-selector-btn').click();
    await page.getByTestId('domain-option-time-series-forecasting').click();
    await expect(page.getByTestId('domain-selector-btn')).toContainText('Time Series Forecasting');
    await expect(page.getByText(/PatchTST|Informer|Autoformer/).first()).toBeVisible();
    // Switch back to Remote Sensing Image Segmentation for the remaining workflow checks
    await page.getByTestId('domain-selector-btn').click();
    await page.getByTestId('domain-option-remote-sensing-image-segmentation').click();
    await expect(page.getByTestId('domain-selector-btn')).toContainText('Remote Sensing Image Segmentation');
  });

  await test.step('Unique visitor, total visits (人次), & like counts persist across reloads', async () => {
    const visitorBadge = page.getByTestId('visitor-count');
    const visitBadge = page.getByTestId('visit-count');
    const likeBtn = page.getByTestId('like-button');
    const likeCount = page.getByTestId('like-count');
    await expect(visitorBadge).toBeVisible();
    await expect(visitBadge).toBeVisible();
    await expect(likeBtn).toBeVisible();

    const visitorsBefore = Number((await visitorBadge.locator('b').textContent())?.replace(/,/g, ''));
    const visitsBefore = Number((await visitBadge.locator('b').textContent())?.replace(/,/g, ''));
    expect(visitorsBefore).toBeGreaterThanOrEqual(1);
    expect(visitsBefore).toBeGreaterThanOrEqual(visitorsBefore);

    // Reloading same browser must NOT increment unique visitors, but MUST increment total visits
    await page.reload({ waitUntil: 'networkidle' });
    await expect(visitorBadge).toBeVisible();
    const visitorsAfter = Number((await visitorBadge.locator('b').textContent())?.replace(/,/g, ''));
    const visitsAfter = Number((await visitBadge.locator('b').textContent())?.replace(/,/g, ''));
    expect(visitorsAfter).toBe(visitorsBefore);
    expect(visitsAfter).toBe(visitsBefore + 1);

    // Toggle like on, verify persistence after reload, then toggle off cleanly
    const wasLiked = (await likeBtn.getAttribute('aria-pressed')) === 'true';
    const likesBefore = Number((await likeCount.textContent())?.replace(/,/g, ''));
    await likeBtn.click();
    await expect(likeBtn).toHaveAttribute('aria-pressed', wasLiked ? 'false' : 'true');
    const likesAfterToggle = Number((await likeCount.textContent())?.replace(/,/g, ''));
    expect(likesAfterToggle).toBe(wasLiked ? likesBefore - 1 : likesBefore + 1);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(likeBtn).toHaveAttribute('aria-pressed', wasLiked ? 'false' : 'true');
    await expect(likeCount).toHaveText(String(likesAfterToggle));

    // Restore original like state so test runs remain idempotent
    await likeBtn.click();
    await expect(likeBtn).toHaveAttribute('aria-pressed', wasLiked ? 'true' : 'false');
  });

  await test.step('Knowledge Graph Observatory switches lenses and reshapes timeline', async () => {
    await expect(page.getByTestId('landscape-svg')).toBeVisible();
    await page.getByRole('button', { name: 'Lineage graph', exact: true }).click();
    await expect(page.getByTestId('lineage-graph-svg')).toBeVisible();
    await page.getByRole('button', { name: 'Constellation', exact: true }).click();

    await page.getByTestId('landscape-direction').first().click();
    await expect(page.getByText('DIRECTION BRIEFING')).toBeVisible();
    await page.getByRole('button', { name: /Back to all directions/i }).click();
    await expect(page.getByText('PARADIGM & VENUE INTELLIGENCE')).toBeVisible();
  });

  await test.step('Timeline cards hover with 0px layout shift and open paper lineage drawer', async () => {
    const timeline = page.locator('#timeline-stage');
    await timeline.scrollIntoViewIfNeeded();
    const mark = page.getByTestId('timeline-mark').nth(2);
    await expect(mark).toBeVisible();

    const before = await mark.boundingBox();
    expect(before).not.toBeNull();
    await page.mouse.move(before!.x + before!.width / 2, before!.y + before!.height / 2);
    await page.waitForTimeout(300);
    const after = await mark.boundingBox();
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(0.5);
    await expect(page.locator('.viz-tooltip')).toBeVisible();

    await page.getByRole('button', { name: 'CCF-A & CAS Q1 venues', exact: true }).click();
    await page.getByTestId('timeline-mark').nth(1).click();
    await page.getByRole('button', { name: /Open full paper/i }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Copy BibTeX/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  await test.step('Institutional year-by-year output and quality analytics', async () => {
    const instSec = page.locator('#institutions-section');
    await instSec.scrollIntoViewIfNeeded();
    await expect(instSec.getByText('Wuhan University').first()).toBeVisible();
    await expect(instSec.getByText('Technical University of Munich').first()).toBeVisible();
    await instSec.locator('.inst-inspect-btn').first().click();
    await expect(instSec.locator('.inst-paper-drawer')).toBeVisible();
  });

  await test.step('Papers, Datasets, and Benchmarks tabs work publicly', async () => {
    await page.getByRole('link', { name: /Papers/i }).first().click();
    await expect(page).toHaveURL(/\/papers$/);
    await page.getByRole('button', { name: 'CCF-A', exact: true }).click();
    await page.getByPlaceholder(/Search title/i).fill('SegFormer');
    await expect(page.getByText('SegFormer: Simple and Efficient Design for Semantic Segmentation with Transformers')).toBeVisible();

    await page.getByRole('link', { name: /Datasets/i }).first().click();
    await expect(page).toHaveURL(/\/datasets$/);
    await expect(page.getByText('ISPRS Vaihingen')).toBeVisible();

    await page.getByRole('link', { name: /Benchmarks/i }).first().click();
    await expect(page).toHaveURL(/\/benchmarks$/);
    await expect(page.getByRole('heading', { name: /RRSIS-D/i })).toBeVisible();
  });

  expect(errors).toEqual([]);
});
