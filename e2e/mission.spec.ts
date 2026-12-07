import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function openEnglish(page: Page) {
  await page.goto('/');
  await page.locator('#language').selectOption('en');
}

async function targetFromClock(page: Page) {
  const rotation = await page.locator('#hour-hand').getAttribute('transform');
  const angle = Number(rotation?.match(/rotate\(([\d.]+)/)?.[1]);
  expect(Number.isFinite(angle)).toBe(true);
  return Math.round(angle * 2);
}

async function answerCurrentStop(page: Page) {
  if (await page.locator('#choices').isVisible()) {
    const target = await targetFromClock(page);
    await page.locator(`#choices button[data-answer="${target}"]`).click();
  } else {
    await page.locator('[data-step="-60"]').click();
    await page.locator('#check').click();
  }
  await expect(page.locator('#success')).toBeVisible();
  await expect(page.locator('#next')).toHaveText('Continue');
  await page.locator('#next').click();
}

async function completeMission(page: Page) {
  for (let stop = 0; stop < 5; stop++) await answerCurrentStop(page);
  await expect(page.locator('#mission-complete')).toBeVisible();
}

async function point(page: Page, angle: number, radius = 110) {
  const box = await page.locator('#clock').boundingBox();
  if (!box) throw new Error('Clock has no bounds');
  return {
    x: box.x + (160 + Math.sin(angle * Math.PI / 180) * radius) * box.width / 320,
    y: box.y + (160 - Math.cos(angle * Math.PI / 180) * radius) * box.height / 320,
  };
}

test('missions alternate Read and Set; revealed answers are replaced; completing the day unlocks one stage', async ({ page }) => {
  await openEnglish(page);
  await page.locator('[data-mode="missions"]').click();
  await expect(page.locator('#mission-path li')).toHaveCount(5);
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('#readout')).toBeHidden();

  const firstTarget = await targetFromClock(page);
  const firstAnswer = await page.locator(`#choices button[data-answer="${firstTarget}"]`).getAttribute('data-digital');
  expect(firstAnswer).toBe('7:00');
  await page.locator(`#choices button[data-answer]:not([data-answer="${firstTarget}"])`).first().click();
  await expect(page.locator('#success')).toBeHidden();
  await expect(page.locator('#reveal')).toBeVisible();
  await page.locator('#reveal').click();
  await expect(page.locator('#status')).toContainText('The time is 7:00');
  await expect(page.locator('#next')).toHaveText('Try another clock');
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);
  await page.locator('#next').click();

  const replacement = await targetFromClock(page);
  expect(replacement).not.toBe(firstTarget);
  await expect(page.locator('#readout')).toBeHidden();
  await answerCurrentStop(page);
  await expect(page.locator('#check')).toBeVisible();
  for (let stop = 1; stop < 5; stop++) await answerCurrentStop(page);
  await expect(page.locator('#mission-complete-title')).toHaveText("Tock's day is complete!");
  await expect(page.locator('#unlock-note')).toHaveText('The next stage is unlocked.');
  await expect(page.locator('#next-stage')).toHaveText('Next stage: Quarter-hours');
  expect(await page.evaluate(() => sessionStorage.length)).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem('learn-time-kids:unlockedStage'))).toBe('1');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'et');
  await expect(page.locator('#stage')).toHaveValue('1');
  await expect(page.locator('#mission-panel')).toBeHidden();
  await page.locator('[data-mode="missions"]').click();
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('#readout')).toBeHidden();
  await expect(page.locator('#hour-hand')).toHaveAttribute('transform', 'rotate(217.5 160 160)');
});

test('replay varies routine times; leaving or changing stage starts a fresh mission', async ({ page }) => {
  await openEnglish(page);
  await page.locator('[data-mode="missions"]').click();
  const firstTarget = await targetFromClock(page);
  await completeMission(page);
  await page.locator('#replay-day').click();
  expect(await targetFromClock(page)).not.toBe(firstTarget);
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);

  await page.locator('[data-mode="explore"]').click();
  await expect(page.locator('#mission-panel')).toBeHidden();
  await page.locator('[data-mode="missions"]').click();
  expect(await targetFromClock(page)).toBe(firstTarget);

  await page.locator('summary').click();
  await page.locator('#stage').selectOption('3');
  await expect(page.locator('#mission-reset-note')).toContainText('The stage changed');
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('#hour-hand')).toHaveAttribute('transform', 'rotate(213.5 160 160)');
  expect(await page.evaluate(() => sessionStorage.getItem('learn-time-kids:unlockedStage'))).toBe('1');

  await page.locator('#stop-mission').click();
  await expect(page.locator('#mission-panel')).toBeHidden();
  await expect(page.locator('[data-mode="explore"]')).toHaveAttribute('aria-pressed', 'true');
});

test('Explore prompts are optional, dismissible, and explain discoveries from buttons and drag', async ({ page }) => {
  await openEnglish(page);
  await expect(page.locator('#try-this')).toBeVisible();
  await page.locator('#hide-try-this').click();
  await expect(page.locator('#try-this')).toBeHidden();
  await expect(page.locator('#show-try-this')).toBeVisible();
  await page.locator('#show-try-this').click();
  await expect(page.locator('#try-this')).toBeVisible();

  await page.locator('#minute-forward').click();
  await expect(page.locator('#status')).toContainText('long hand is on 12');
  await page.locator('#minute-back').click();
  await expect(page.locator('#status')).toContainText('long hand is on 6');
  await page.locator('[data-step="60"]').click();
  await expect(page.locator('#status')).toContainText('One hour passed');

  await page.locator('[data-mode="set"]').click();
  await page.locator('[data-mode="explore"]').click();
  await page.locator('#clock').scrollIntoViewIfNeeded();
  const rotation = await page.locator('#minute-hand').getAttribute('transform');
  const angle = Number(rotation?.match(/rotate\(([\d.]+)/)?.[1]);
  expect([0, 180]).toContain(angle);
  const start = await point(page, angle);
  const end = await point(page, angle + 180);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('#status')).toContainText(`long hand is on ${angle === 180 ? '12' : '6'}`);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('language changes preserve a mission question; the path remains accessible on a narrow screen', async ({ page }) => {
  await openEnglish(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('[data-mode="missions"]').click();
  const target = await targetFromClock(page);
  const choices = await page.locator('#choices button').evaluateAll(nodes =>
    nodes.map(node => (node as HTMLButtonElement).dataset.answer));
  await page.locator(`#choices button[data-answer="${(target + 60) % 720}"]`).click();
  await expect(page.locator('#status')).toContainText('Look at the short hour hand');
  await page.locator('#reveal').focus();
  await page.locator('#language').evaluate(element => {
    (element as HTMLSelectElement).value = 'et';
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.locator('#reveal')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('lang', 'et');
  await expect(page.locator('#status')).toContainText('Vaata lühikest tunniosutit');
  expect(await targetFromClock(page)).toBe(target);
  expect(await page.locator('#choices button').evaluateAll(nodes =>
    nodes.map(node => (node as HTMLButtonElement).dataset.answer))).toEqual(choices);
  await expect(page.locator('#mission-path li[aria-current="step"]')).toHaveCount(1);

  await page.locator('#contrast').check();
  if (test.info().project.name !== 'firefox') {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations).toEqual([]);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.tock .wing').first().evaluate(element => getComputedStyle(element).transitionDuration)).toBe('0s');
});
