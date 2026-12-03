import { addTaskViaUI, expect, test } from "./helpers.js";

test("notes are displayed in the task card", async ({
  electronApp,
  mainPage,
}) => {
  const title = "Task with notes";
  const notes = "Remember to bring the project materials.";

  await addTaskViaUI(electronApp, mainPage, { title });

  const card = mainPage.locator("li.task-card", { hasText: title });
  const detailWindowPromise = electronApp.waitForEvent("window");

  await card.hover();
  await card.locator('button[data-action="detail"]').click();

  const detailPage = await detailWindowPromise;

  await detailPage.locator("#btn-edit-notes").click();
  await detailPage.locator("#notes-input").fill(notes);
  await detailPage.locator("#btn-save-notes").click();

  await expect(detailPage.locator("#detail-notes")).toHaveText(notes);
  await expect(card).toContainText(notes);

  const closePromise = detailPage.waitForEvent("close");

  await detailPage.locator("#btn-close-detail").click();
  await closePromise;
});

test("edit flow updates the task title", async ({ electronApp, mainPage }) => {
  const oldTitle = "Original E2E title";
  const newTitle = "Updated E2E title";

  await addTaskViaUI(electronApp, mainPage, { title: oldTitle });

  const card = mainPage.locator("li.task-card", { hasText: oldTitle });
  const editWindowPromise = electronApp.waitForEvent("window");

  await card.hover();
  await card.locator('button[data-action="edit"]').click();

  const editPage = await editWindowPromise;
  const titleInput = editPage.locator("#task-title");

  await expect(titleInput).toHaveValue(oldTitle);
  await titleInput.fill(newTitle);

  const closePromise = editPage.waitForEvent("close");

  await editPage.locator("#btn-save").click();
  await closePromise;

  const taskTitles = mainPage.locator("li.task-card .task-title");

  await expect(taskTitles).toContainText(newTitle);
  await expect(taskTitles).not.toContainText(oldTitle);
});

test("task count is zero after deleting all tasks", async ({
  electronApp,
  mainPage,
}) => {
  const title = "Task to delete";

  await addTaskViaUI(electronApp, mainPage, { title });

  const taskCount = mainPage.locator("#task-count");

  await expect(taskCount).toHaveText("1 task");

  await electronApp.evaluate(({ dialog }) => {
    const original = dialog.showMessageBox;

    dialog.showMessageBox = async () => {
      dialog.showMessageBox = original;

      return { response: 0 };
    };
  });

  const card = mainPage.locator("li.task-card", { hasText: title });

  await card.hover();
  await card.locator('button[data-action="delete"]').click();

  await expect(taskCount).toHaveText("0 tasks");
});
