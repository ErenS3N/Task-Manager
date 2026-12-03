import { addTaskViaUI, expect, getTaskTitles, test } from "./helpers.js";

test("adds a task and shows it in the task list", async ({
  electronApp,
  mainPage,
}) => {
  await addTaskViaUI(electronApp, mainPage, { title: "Buy groceries" });

  const titles = await getTaskTitles(mainPage);

  expect(titles).toContain("Buy groceries");
});

test("new task shows the correct priority badge", async ({
  electronApp,
  mainPage,
}) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: "High priority task",
    priority: "High",
  });

  const card = mainPage.locator("li.task-card", {
    hasText: "High priority task",
  });

  await expect(card.locator(".badge").first()).toContainText("High");
});

test("new task shows the correct status badge", async ({
  electronApp,
  mainPage,
}) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: "In progress task",
    status: "In Progress",
  });

  const card = mainPage.locator("li.task-card", {
    hasText: "In progress task",
  });
  const badges = card.locator(".badge");

  await expect(badges.last()).toContainText("In Progress");
});

test("task count increments after adding a task", async ({
  electronApp,
  mainPage,
}) => {
  const before = await mainPage.locator("li.task-card").count();

  await addTaskViaUI(electronApp, mainPage, { title: "Count check task" });

  const count = before + 1;

  await expect(mainPage.locator("#task-count")).toHaveText(
    `${count} task${count === 1 ? "" : "s"}`,
  );
});

test("add window cancel button closes without adding a task", async ({
  electronApp,
  mainPage,
}) => {
  const titlesBefore = await getTaskTitles(mainPage);
  const windowPromise = electronApp.waitForEvent("window");

  await mainPage.locator("#btn-add").click();

  const addPage = await windowPromise;

  await addPage.waitForSelector("#add-form");

  const closePromise = addPage.waitForEvent("close");

  await addPage.locator("#btn-cancel").click();
  await closePromise;

  await expect(mainPage.locator("li.task-card .task-title")).toHaveText(
    titlesBefore,
  );
});
