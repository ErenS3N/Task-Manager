import { addTaskViaUI, expect, test } from "./helpers.js";

test.beforeEach(async ({ electronApp, mainPage }) => {
  await addTaskViaUI(electronApp, mainPage, {
    title: "Task A",
    status: "To Do",
    priority: "Low",
  });

  await addTaskViaUI(electronApp, mainPage, {
    title: "Task B",
    status: "In Progress",
    priority: "Medium",
  });

  await addTaskViaUI(electronApp, mainPage, {
    title: "Task C",
    status: "Done",
    priority: "High",
  });
});

test("All filter shows all three tasks", async ({ mainPage }) => {
  await mainPage.locator('button.filter-btn[data-filter="all"]').click();

  await expect(mainPage.locator("li.task-card .task-title")).toHaveText([
    "Task C",
    "Task B",
    "Task A",
  ]);
});

test("To Do filter shows only To Do tasks", async ({ mainPage }) => {
  await mainPage.locator('button.filter-btn[data-filter="To Do"]').click();

  await expect(mainPage.locator("li.task-card .task-title")).toHaveText([
    "Task A",
  ]);
});

test("In Progress filter shows only In Progress tasks", async ({
  mainPage,
}) => {
  await mainPage
    .locator('button.filter-btn[data-filter="In Progress"]')
    .click();

  await expect(mainPage.locator("li.task-card .task-title")).toHaveText([
    "Task B",
  ]);
});

test("Done filter shows only Done tasks", async ({ mainPage }) => {
  await mainPage.locator('button.filter-btn[data-filter="Done"]').click();

  await expect(mainPage.locator("li.task-card .task-title")).toHaveText([
    "Task C",
  ]);
});

test("active filter button gets the active CSS class", async ({ mainPage }) => {
  const inProgressBtn = mainPage.locator(
    'button.filter-btn[data-filter="In Progress"]',
  );

  await inProgressBtn.click();

  await expect(inProgressBtn).toHaveClass(/active/);
});

test("switching filters removes the active class from the previous filter", async ({
  mainPage,
}) => {
  const toDoBtn = mainPage.locator('button.filter-btn[data-filter="To Do"]');
  const inProgressBtn = mainPage.locator(
    'button.filter-btn[data-filter="In Progress"]',
  );

  await toDoBtn.click();
  await inProgressBtn.click();

  await expect(toDoBtn).not.toHaveClass(/active/);
  await expect(inProgressBtn).toHaveClass(/active/);
});
