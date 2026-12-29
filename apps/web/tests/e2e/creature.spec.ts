import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const speech = (page: Page) => page.locator('p[aria-live]');
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

async function hatch(page: Page, place: 'Hatch it with my camera' | 'Try it with toys') {
  await page.goto('/');
  await page.getByLabel('What is its name?').fill('Zuzu');
  await button(page, place).click();
  await expect(button(page, 'What is this?')).toBeEnabled({ timeout: 15_000 });
}

/** Like a person: if it is not sure, turn the toy and show it again. */
async function recognises(page: Page, toy: string, word = toy) {
  await expect(async () => {
    await button(page, toy).click();
    await expect(speech(page)).toHaveText(new RegExp(`^(${word}!|Is that ${word}\\?)$`), {
      timeout: 5000,
    });
  }).toPass({ timeout: 20_000 });
}

async function teach(page: Page, toy: string, word = toy) {
  await button(page, toy).click();
  await button(page, 'What is this?').click();
  // It may already have a guess, and then it has to hear that this is wrong.
  const other = button(page, 'No, it is something else');
  await expect(other.or(page.getByLabel('Its name'))).toBeVisible({ timeout: 10_000 });
  if (await other.isVisible()) await other.click();
  await page.getByLabel('Its name').fill(word);
  await button(page, 'Learn it').click();
  await expect(speech(page)).toHaveText(`${word}. I will remember.`);
}

const noProblems = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test('learns words from one look, in any language, and keeps them', async ({ page }) => {
  await hatch(page, 'Try it with toys');
  await expect(speech(page)).toContainText('I know nothing yet');
  await teach(page, 'Cup');
  await teach(page, 'Duck', 'بطخ');
  await button(page, 'None').click();
  await recognises(page, 'Cup');

  await page.reload();
  await expect(button(page, 'What is this?')).toBeEnabled({ timeout: 15_000 });
  await recognises(page, 'Duck', 'بطخ');
  await button(page, 'Yes, right').click();
  await noProblems(page);

  await page.getByRole('link', { name: 'Look inside its head' }).click();
  await button(page, 'بطخ').click();
  await expect(page.getByText('It remembers 2 looks of it.')).toBeVisible();
  await noProblems(page);
  await button(page, 'Make it forget this').click();
  await expect(button(page, 'بطخ')).toHaveCount(0);
});

test('plays “Show me”', async ({ page }) => {
  await hatch(page, 'Try it with toys');
  for (const toy of ['Cup', 'Duck', 'Sock']) await teach(page, toy);
  await button(page, 'None').click();
  await button(page, /Show me/).click();
  for (let round = 0; round < 3; round++) {
    const target = (await speech(page).innerText()).match(/Show me (\w+)!/)?.[1] as string;
    await expect(async () => {
      await button(page, target).click();
      await expect(speech(page)).not.toContainText(`Show me ${target}!`, { timeout: 4000 });
    }).toPass({ timeout: 20_000 });
  }
  await expect(speech(page)).toHaveText('You brought me 3 of 3!');
});

test('learns a spoken word through the camera and the microphone', async ({ page }) => {
  await hatch(page, 'Hatch it with my camera');
  await button(page, 'What is this?').click();
  await expect(speech(page)).toHaveText('What is that?', { timeout: 10_000 });
  await button(page, 'Say it').click();
  await expect(button(page, 'Say it again')).toBeVisible({ timeout: 8000 });
  await noProblems(page);
  await button(page, 'Learn it').click();
  await expect(speech(page)).toHaveText('your spoken word. I will remember.');
});

test('two creatures teach each other', async ({ page, browser }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: undefined });
  });
  await hatch(page, 'Try it with toys');
  await teach(page, 'Ball');
  await page.getByRole('link', { name: 'Friends' }).click();
  await noProblems(page);
  const download = page.waitForEvent('download');
  await button(page, 'Send what Zuzu knows').click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('Zuzu.raise');

  const other = await (await browser.newContext()).newPage();
  await hatch(other, 'Try it with toys');
  await other.getByRole('link', { name: 'Friends' }).click();
  const field = other.getByLabel('Open a friend’s file');
  await field.setInputFiles({
    name: 'wrong.raise',
    mimeType: 'text/plain',
    buffer: Buffer.from('hello'),
  });
  await expect(other.getByRole('status')).toContainText('not from a creature');
  await field.setInputFiles(await file.path());
  await expect(other.getByRole('status')).toHaveText('Zuzu taught Zuzu 1 new word.');
  await other.getByRole('link', { name: 'Back to Zuzu' }).click();
  await recognises(other, 'Ball');
});

test('helps when the camera is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.goto('/');
  await noProblems(page);
  await button(page, 'Hatch it with my camera').click();
  await expect(page.getByRole('alert')).toContainText('The camera is blocked');
  await button(page, 'Use the toys').click();
  await expect(button(page, 'Cup')).toBeVisible();
});

test('works without the internet, and sends nothing away', async ({ page, context }) => {
  const away: string[] = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== 'localhost') {
      away.push(request.url());
    }
  });
  await hatch(page, 'Try it with toys');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(button(page, 'What is this?')).toBeEnabled({ timeout: 15_000 });
  await context.setOffline(true);
  await page.reload();
  await expect(button(page, 'What is this?')).toBeEnabled({ timeout: 15_000 });
  await teach(page, 'Apple');
  expect(away).toEqual([]);
});
