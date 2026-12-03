import { beforeEach, describe, expect, it } from "vitest";

const { createTestDb, addTask } = require("./db-setup");

describe("tasks:add", () => {
  let db;

  beforeEach(() => {
    db = createTestDb(); // fresh in-memory database before every test
  });

  // Happy path: adding valid tasks
  it("adds a valid task and returns the new row", () => {
    const result = addTask(db, {
      title: "Buy groceries",
      status: "To Do",
      priority: "Low",
    });

    expect(result).not.toBeNull();
    expect(result.title).toBe("Buy groceries");
    expect(result.status).toBe("To Do");
    expect(result.priority).toBe("Low");
  });

  it("auto-assigns an integer id", () => {
    const result = addTask(db, {
      title: "First task",
      status: "To Do",
      priority: "Medium",
    });

    expect(typeof result.id).toBe("number");
    expect(result.id).toBeGreaterThan(0);
  });

  it("stores notes when provided", () => {
    const result = addTask(db, {
      title: "With notes",
      status: "To Do",
      priority: "High",
      notes: "Remember to do this carefully",
    });

    expect(result.notes).toBe("Remember to do this carefully");
  });

  it("defaults notes to empty string when omitted", () => {
    const result = addTask(db, {
      title: "No notes",
      status: "In Progress",
      priority: "Medium",
    });

    expect(result.notes).toBe("");
  });

  it("sets createdAt and updatedAt to a recent timestamp", () => {
    const before = Date.now();
    const result = addTask(db, {
      title: "Time check",
      status: "To Do",
      priority: "Low",
    });
    const after = Date.now();

    expect(result.createdAt).toBeGreaterThanOrEqual(before);
    expect(result.createdAt).toBeLessThanOrEqual(after);
    expect(result.updatedAt).toBe(result.createdAt);
  });

  it("stores two tasks with different auto-incremented ids", () => {
    const a = addTask(db, {
      title: "First",
      status: "To Do",
      priority: "Low",
    });
    const b = addTask(db, {
      title: "Second",
      status: "To Do",
      priority: "Low",
    });

    expect(a.id).not.toBe(b.id);
    expect(b.id).toBe(a.id + 1);
  });

  // Validation failures: adding invalid tasks
  it("returns null when task is null", () => {
    expect(addTask(db, null)).toBeNull();
  });

  it("returns null for an empty title", () => {
    expect(
      addTask(db, { title: "", status: "To Do", priority: "Medium" }),
    ).toBeNull();
  });

  it("returns null for a whitespace-only title", () => {
    expect(
      addTask(db, { title: " ", status: "To Do", priority: "Medium" }),
    ).toBeNull();
  });

  it("returns null for a title over 120 characters", () => {
    expect(
      addTask(db, {
        title: "x".repeat(121),
        status: "To Do",
        priority: "Medium",
      }),
    ).toBeNull();
  });

  it("returns null for an invalid priority", () => {
    expect(
      addTask(db, { title: "Test", status: "To Do", priority: "Urgent" }),
    ).toBeNull();
  });

  it("returns null for an invalid status", () => {
    expect(
      addTask(db, { title: "Test", status: "Pending", priority: "Medium" }),
    ).toBeNull();
  });

  it("returns null for notes over 500 characters", () => {
    expect(
      addTask(db, {
        title: "Test",
        status: "To Do",
        priority: "Medium",
        notes: "n".repeat(501),
      }),
    ).toBeNull();
  });
});
