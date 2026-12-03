import { _electron as electron } from "playwright";
import { test as base, expect } from "@playwright/test";
import { findLatestBuild, parseElectronApp } from "electron-playwright-helpers";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

export { expect };

export const test = base.extend({
  electronApp: async ({}, use) => {
    const appInfo = parseElectronApp(findLatestBuild());
    const testProfilePath = await mkdtemp(
      path.join(tmpdir(), "task-manager-e2e-"),
    );
    let electronApp;

    try {
      electronApp = await electron.launch({
        args: [appInfo.main, `--user-data-dir=${testProfilePath}`],
        executablePath: appInfo.executable,
        timeout: 15_000,
      });

      await use(electronApp);
    } finally {
      try {
        if (electronApp) await electronApp.close();
      } finally {
        await rm(testProfilePath, {
          recursive: true,
          force: true,
          maxRetries: 3,
        });
      }
    }
  },

  mainPage: async ({ electronApp }, use) => {
    const mainPage = await electronApp.firstWindow();

    await expect(mainPage.locator("#task-list")).toBeAttached();
    await expect(mainPage.locator("#task-count")).toHaveText("0 tasks");
    await mainPage.locator('button.filter-btn[data-filter="all"]').click();

    await use(mainPage);
  },
});

export async function addTaskViaUI(
  electronApp,
  mainPage,
  { title, priority = "Medium", status = "To Do", notes = "" },
) {
  const windowPromise = electronApp.waitForEvent("window");

  await mainPage.locator("#btn-add").click();

  const addPage = await windowPromise;

  await addPage.locator("#task-title").fill(title);
  await addPage.locator("#task-priority").selectOption(priority);
  await addPage.locator("#task-status").selectOption(status);
  await addPage.locator("#task-notes").fill(notes);

  const closePromise = addPage.waitForEvent("close");

  await addPage.locator("#btn-save").click();
  await closePromise;

  await expect(mainPage.locator("li.task-card .task-title")).toContainText([
    title,
  ]);
}

export async function getTaskTitles(page) {
  return page.locator("li.task-card .task-title").allTextContents();
}

export async function getTaskCount(page) {
  return page.locator("#task-count").textContent();
}
