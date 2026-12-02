import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const { createTestDatabase, validTask } = require('./db-setup');

describe('tasks:add', () => {
  let db;
  let store;

  beforeEach(() => {
    ({ db, store } = createTestDatabase());
  });

  afterEach(() => db.close());

  it('adds a valid task and returns its database record', () => {
    const startedAt = Date.now();
    const task = store.add(validTask({ priority: 'High', status: 'In Progress' }));

    expect(task).toMatchObject({
      id: 1,
      title: 'Review unit testing guide',
      priority: 'High',
      status: 'In Progress',
      notes: '',
    });
    expect(Number.isSafeInteger(task.id)).toBe(true);
    expect(task.id).toBeGreaterThan(0);
    expect(task.createdAt).toBeGreaterThanOrEqual(startedAt);
    expect(task.updatedAt).toBe(task.createdAt);
    expect(store.getAll()).toEqual([task]);
  });

  it('stores notes when provided', () => {
    const task = store.add(validTask({ notes: 'Details added with the task' }));

    expect(task.notes).toBe('Details added with the task');
  });

  it('assigns a new ID to each added task', () => {
    const first = store.add(validTask());
    const second = store.add(validTask({ title: 'Second task' }));

    expect(second.id).toBeGreaterThan(first.id);
  });
});
