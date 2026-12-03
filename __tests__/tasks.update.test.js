import { beforeEach, describe, expect, it } from "vitest";

const { createTestDb, addTask, updateTask } = require("./db-setup");

describe("tasks:update", () => {
  let db;
  let task;

  beforeEach(() => {
    db = createTestDb();
    task = addTask(db, {
      title: "Original title",
      status: "To Do",
      priority: "Low",
    });
  });

  it("updates the title", () => {
    expect(updateTask(db, task.id, { title: "New title" }).title).toBe(
      "New title",
    );
  });

  it("updates the priority", () => {
    expect(updateTask(db, task.id, { priority: "High" }).priority).toBe("High");
  });

  it("updates the status", () => {
    expect(updateTask(db, task.id, { status: "In Progress" }).status).toBe(
      "In Progress",
    );
  });

  it("keeps unchanged fields when only one field is updated", () => {
    const updated = updateTask(db, task.id, { title: "Changed only title" });

    expect(updated.priority).toBe("Low"); // unchanged
    expect(updated.status).toBe("To Do"); // unchanged
    expect(updated.notes).toBe(""); // unchanged
  });

  it("does NOT update notes (notes require tasks:updateNotes)", () => {
    const updated = updateTask(db, task.id, {
      title: "Updated",
      notes: "Should be ignored",
    });

    expect(updated.notes).toBe(""); // notes stay as inserted
  });

  it("returns null for a non-existent task id", () => {
    expect(updateTask(db, 9999, { title: "Ghost" })).toBeNull();
  });

  it("returns null when new title is empty", () => {
    expect(updateTask(db, task.id, { title: "" })).toBeNull();
  });

  it("returns null when new title > 120 chars", () => {
    expect(updateTask(db, task.id, { title: "a".repeat(121) })).toBeNull();
  });

  it("returns null for an invalid new priority", () => {
    expect(updateTask(db, task.id, { priority: "Critical" })).toBeNull();
  });

  it("returns null for an invalid new status", () => {
    expect(updateTask(db, task.id, { status: "Blocked" })).toBeNull();
  });
});
