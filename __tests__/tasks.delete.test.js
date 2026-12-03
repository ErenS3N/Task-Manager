import { beforeEach, describe, expect, it } from "vitest";

const { createTestDb, addTask, deleteTask } = require("./db-setup");

describe("tasks:delete", () => {
  let db;
  let task;

  beforeEach(() => {
    db = createTestDb();
    task = addTask(db, {
      title: "To be deleted",
      status: "To Do",
      priority: "Medium",
    });
  });

  it("returns the deleted task id on success", () => {
    expect(deleteTask(db, task.id)).toBe(task.id);
  });

  it("removes the row from the database", () => {
    deleteTask(db, task.id);

    const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(task.id);

    expect(row).toBeUndefined();
  });

  it("returns null for a non-existent task id", () => {
    expect(deleteTask(db, 9999)).toBeNull();
  });

  it("does not affect other tasks in the database", () => {
    const other = addTask(db, {
      title: "Keep me",
      status: "To Do",
      priority: "High",
    });

    deleteTask(db, task.id);

    const remaining = db.prepare("SELECT * FROM tasks").all();

    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(other.id);
  });

  it("cannot delete the same task twice", () => {
    deleteTask(db, task.id);

    expect(deleteTask(db, task.id)).toBeNull();
  });
});
