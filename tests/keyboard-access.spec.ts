import { expect, test } from './helpers/fixtures';
import {
  addTextQuestion,
  questionnaireRow,
  saveProject,
  startQuestionnaire,
} from './helpers/form-builder';

test('the dashboard layout toggle responds to Enter and Space', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('.toolbar').getByRole('button');

  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('app-card-view')).toHaveCount(2);
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('app-list-view')).toHaveCount(2);
});

test('opens a project, submits the form, and returns home using only the keyboard', async ({
  page,
}) => {
  const title = 'Keyboard project';
  await startQuestionnaire(page, title);
  await addTextQuestion(page, 'Keyboard question');
  await saveProject(page);

  await questionnaireRow(page, title).getByRole('button', { name: 'edit', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveValue(title);
  await page.locator('#title').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sectionDropList input[name="inputQuestion"]')).toHaveValue(
    'Keyboard question',
  );

  await page.getByRole('button', { name: 'home', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/\/(dashboard)?$/);
  await expect(questionnaireRow(page, title)).toBeVisible();
});

for (const key of ['Enter', 'Space']) {
  test(`a project can be deleted with ${key}`, async ({ page }) => {
    const title = `Keyboard delete with ${key}`;
    await startQuestionnaire(page, title);
    await addTextQuestion(page, 'Keyboard question');
    await saveProject(page);

    const row = questionnaireRow(page, title);
    await row.getByRole('button', { name: 'Delete project', exact: true }).focus();
    await page.keyboard.press(key);
    await expect(page.getByText('Delete this project?')).toBeVisible({ timeout: 2000 });
    await page.getByRole('button', { name: 'OK', exact: true }).focus();
    await page.keyboard.press(key);
    await expect(row).toHaveCount(0);
  });
}

test('the language menu can be opened with the keyboard', async ({ page }) => {
  await page.goto('/');
  const language = page.locator('.language-selector-button');
  await language.focus();
  await expect(language).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('menuitem', { name: 'Hungarian', exact: true })).toBeVisible({
    timeout: 2000,
  });
  await expect(page.getByRole('menuitem', { name: 'English', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Hungarian', exact: true })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.getByRole('menuitem', { name: 'English', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Hungarian', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(language).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'English', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Űrlapkészítő', exact: true })).toBeVisible();
  await expect(language).toHaveText('Magyar');
  await expect(language).toBeFocused();
});
