import { expect, test } from "./helpers.js";

test("app window opens with correct title", async ({ mainPage }) => {
  const title = await mainPage.title();

  expect(title).toBe("Task Manager");
});

test("main window is visible", async ({ mainPage }) => {
  expect(await mainPage.isVisible("body")).toBe(true);
});

test("task list element is present", async ({ mainPage }) => {
  await expect(mainPage.locator("#task-list")).toBeAttached();
});

test("task count footer is present", async ({ mainPage }) => {
  await expect(mainPage.locator("#task-count")).toBeVisible();
});

test("Add Task button is present and enabled", async ({ mainPage }) => {
  const btn = mainPage.locator("#btn-add");

  await expect(btn).toBeVisible();
  await expect(btn).toBeEnabled();
});

test("filter bar has all four buttons", async ({ mainPage }) => {
  const filterBtns = mainPage.locator("button.filter-btn");

  await expect(filterBtns).toHaveCount(4);
});
