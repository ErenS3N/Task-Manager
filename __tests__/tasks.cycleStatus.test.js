import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const { createTestDatabase, validTask } = require('./db-setup');

describe('tasks:cycleStatus', () => {
  let db;
  let store;
  let task;

  beforeEach(() => {
    ({ db, store } = createTestDatabase());
    task = store.add(validTask());
  });

  afterEach(() => db.close());

  it('cycles through each status and wraps back to the beginning', () => {
    expect(store.cycleStatus(task.id).status).toBe('In Progress');
    expect(store.cycleStatus(task.id).status).toBe('Done');
    expect(store.cycleStatus(task.id).status).toBe('To Do');
  });

  it('returns null for invalid or missing task IDs', () => {
    expect(store.cycleStatus(999)).toBeNull();
    expect(store.cycleStatus(-1)).toBeNull();
    expect(store.cycleStatus('1')).toBeNull();
  });

  it('changes only the selected task', () => {
    const other = store.add(validTask({ title: 'Other task', status: 'Done' }));

    store.cycleStatus(task.id);

    expect(store.getById(task.id).status).toBe('In Progress');
    expect(store.getById(other.id).status).toBe('Done');
  });
});
