import { beforeEach, describe, expect, it } from "vitest";

const { createTestDb, addTask, cycleStatus } = require("./db-setup");

describe("tasks:cycleStatus", () => {
  let db;

  beforeEach(() => {
    db = createTestDb();
  });

  it("cycles 'To Do' → 'In Progress'", () => {
    const task = addTask(db, {
      title: "Test",
      status: "To Do",
      priority: "Low",
    });

    expect(cycleStatus(db, task.id).status).toBe("In Progress");
  });

  it("cycles 'In Progress' → 'Done'", () => {
    const task = addTask(db, {
      title: "Test",
      status: "In Progress",
      priority: "Low",
    });

    expect(cycleStatus(db, task.id).status).toBe("Done");
  });

  it("wraps 'Done' → 'To Do'", () => {
    const task = addTask(db, {
      title: "Test",
      status: "Done",
      priority: "Low",
    });

    expect(cycleStatus(db, task.id).status).toBe("To Do");
  });

  it("completes a full three-step cycle", () => {
    const task = addTask(db, {
      title: "Full cycle",
      status: "To Do",
      priority: "Medium",
    });

    expect(cycleStatus(db, task.id).status).toBe("In Progress");
    expect(cycleStatus(db, task.id).status).toBe("Done");
    expect(cycleStatus(db, task.id).status).toBe("To Do"); // back to start
  });

  it("returns null for a non-existent task id", () => {
    expect(cycleStatus(db, 9999)).toBeNull();
  });

  it("only changes the cycled task, not others", () => {
    const a = addTask(db, {
      title: "Task A",
      status: "To Do",
      priority: "Low",
    });
    const b = addTask(db, {
      title: "Task B",
      status: "In Progress",
      priority: "Low",
    });

    cycleStatus(db, a.id);

    const bAfter = db.prepare("SELECT * FROM tasks WHERE id = ?").get(b.id);

    expect(bAfter.status).toBe("In Progress"); // unchanged
  });
});
