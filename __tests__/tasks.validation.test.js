import { beforeEach, describe, expect, it } from "vitest";

const {
  createTestDb,
  addTask,
  VALID_STATUS,
  VALID_PRIORITY,
  STATUS_ORDER,
} = require("./db-setup");

describe("Input validation: boundary cases", () => {
  let db;

  beforeEach(() => {
    db = createTestDb();
  });

  // Title boundaries: minimum and maximum lengths
  it("accepts a title of exactly 1 character", () =>
    expect(
      addTask(db, { title: "A", status: "To Do", priority: "Low" }),
    ).not.toBeNull());

  it("accepts a title of exactly 120 characters", () =>
    expect(
      addTask(db, {
        title: "B".repeat(120),
        status: "To Do",
        priority: "Low",
      }),
    ).not.toBeNull());

  it("preserves the full title at the 120-character limit", () => {
    const title = "B".repeat(120);
    const result = addTask(db, {
      title,
      status: "To Do",
      priority: "Low",
    });

    expect(result.title).toBe(title);
  });

  it("rejects a title of exactly 121 characters", () =>
    expect(
      addTask(db, {
        title: "C".repeat(121),
        status: "To Do",
        priority: "Low",
      }),
    ).toBeNull());

  it("rejects a title containing only tabs and line breaks", () =>
    expect(
      addTask(db, {
        title: "\t\n  \r",
        status: "To Do",
        priority: "Low",
      }),
    ).toBeNull());

  // Notes boundaries: maximum length
  it("accepts notes of exactly 500 characters", () =>
    expect(
      addTask(db, {
        title: "T",
        status: "To Do",
        priority: "Low",
        notes: "n".repeat(500),
      }),
    ).not.toBeNull());

  it("rejects notes of exactly 501 characters", () =>
    expect(
      addTask(db, {
        title: "T",
        status: "To Do",
        priority: "Low",
        notes: "n".repeat(501),
      }),
    ).toBeNull());

  // Valid constants: expected values for status, priority, and order
  it("VALID_STATUS contains exactly the three expected values", () => {
    expect(VALID_STATUS).toEqual(["To Do", "In Progress", "Done"]);
  });

  it("VALID_PRIORITY contains exactly the three expected values", () => {
    expect(VALID_PRIORITY).toEqual(["Low", "Medium", "High"]);
  });

  it("STATUS_ORDER matches VALID_STATUS", () => {
    expect(STATUS_ORDER).toEqual(VALID_STATUS);
  });

  // Each valid value is accepted (it.each): status and priority
  it.each(VALID_STATUS)('accepts status "%s"', (status) => {
    const result = addTask(db, {
      title: "Test",
      status,
      priority: "Medium",
    });

    expect(result).not.toBeNull();
    expect(result.status).toBe(status);
  });

  it.each(VALID_PRIORITY)('accepts priority "%s"', (priority) => {
    const result = addTask(db, {
      title: "Test",
      status: "To Do",
      priority,
    });

    expect(result).not.toBeNull();
    expect(result.priority).toBe(priority);
  });

  // Type coercion guard: ensure incorrect types are rejected
  it("returns null when title is a number", () => {
    expect(
      addTask(db, { title: 42, status: "To Do", priority: "Medium" }),
    ).toBeNull();
  });

  it("returns null when notes is a number", () => {
    expect(
      addTask(db, { title: "T", status: "To Do", priority: "Low", notes: 123 }),
    ).toBeNull();
  });
});
