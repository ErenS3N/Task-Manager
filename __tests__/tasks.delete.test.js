import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const { createTestDatabase, validTask } = require('./db-setup');

describe('tasks:delete', () => {
  let db;
  let store;
  let task;

  beforeEach(() => {
    ({ db, store } = createTestDatabase());
    task = store.add(validTask());
  });

  afterEach(() => db.close());

  it('deletes an existing task', () => {
    expect(store.delete(task.id)).toBe(task.id);
    expect(store.getById(task.id)).toBeNull();
    expect(store.getAll()).toEqual([]);
  });

  it('returns null for invalid or missing task IDs', () => {
    expect(store.delete(999)).toBeNull();
    expect(store.delete(0)).toBeNull();
    expect(store.delete('1')).toBeNull();
    expect(store.getAll()).toEqual([task]);
  });

  it('leaves other tasks untouched and cannot delete the same task twice', () => {
    const other = store.add(validTask({ title: 'Keep this task' }));

    expect(store.delete(task.id)).toBe(task.id);
    expect(store.delete(task.id)).toBeNull();
    expect(store.getAll()).toEqual([other]);
  });
});
