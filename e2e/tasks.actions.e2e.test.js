import { test, expect, addTaskViaUI } from './helpers.js';
// ── Cycle status ──────────────────────────────────────────
test('cycle-status button advances task to next status', async ({ electronApp, mainPage }) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: 'Cycle me',
    status: 'To Do',
    priority: 'Low',
  });
  const card = mainPage.locator('li.task-card', { hasText: 'Cycle me' });
  const cycleBtn = card.locator('button[data-action="cycle"]');
  await card.hover();
  await expect(cycleBtn).toBeVisible();
  await cycleBtn.click();
  await expect(card.locator('.badge').last()).toContainText('In Progress');
});
test('cycle-status wraps from Done back to To Do', async ({ electronApp, mainPage }) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: 'Wrap cycle',
    status: 'Done',
    priority: 'Low',
  });
  const card = mainPage.locator('li.task-card', { hasText: 'Wrap cycle' });
  const cycleBtn = card.locator('button[data-action="cycle"]');
  await card.hover();
  await expect(cycleBtn).toBeVisible();
  await cycleBtn.click();
  await expect(card.locator('.badge').last()).toContainText('To Do');
});
// ── Delete ────────────────────────────────────────────────
test('delete button removes the task (dialog auto-confirmed)', async ({
  electronApp,
  mainPage,
}) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: 'Delete me',
    status: 'To Do',
    priority: 'Medium',
  });
  await electronApp.evaluate(({ dialog }) => {
    const original = dialog.showMessageBox;
    dialog.showMessageBox = async () => {
      dialog.showMessageBox = original;
      return { response: 0 };
    };
  });
  const card = mainPage.locator('li.task-card', { hasText: 'Delete me' });
  const deleteBtn = card.locator('button[data-action="delete"]');
  await card.hover();
  await expect(deleteBtn).toBeVisible();
  await deleteBtn.click();
  await expect(card).not.toBeVisible({ timeout: 5000 });
});
test('task list is empty when all tasks are deleted', async ({ electronApp, mainPage }) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: 'Only task',
    status: 'To Do',
    priority: 'Low',
  });
  await electronApp.evaluate(({ dialog }) => {
    const original = dialog.showMessageBox;
    dialog.showMessageBox = async () => {
      dialog.showMessageBox = original;
      return { response: 0 };
    };
  });
  const card = mainPage.locator('li.task-card', { hasText: 'Only task' });
  const deleteBtn = card.locator('button[data-action="delete"]');
  await card.hover();
  await expect(deleteBtn).toBeVisible();
  await deleteBtn.click();
  await expect(mainPage.locator('li.task-card')).toHaveCount(0, { timeout: 5000 });
});
