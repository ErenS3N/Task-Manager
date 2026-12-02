import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const { createTestDatabase, validTask } = require('./db-setup');

describe('tasks:update', () => {
  let db;
  let store;
  let task;

  beforeEach(() => {
    ({ db, store } = createTestDatabase());
    task = store.add(validTask());
  });

  afterEach(() => db.close());

  it('updates a task and keeps its notes', () => {
    store.updateNotes(task.id, 'Keep these notes');

    const updated = store.update({
      id: task.id,
      title: 'Updated title',
      status: 'Done',
      priority: 'Low',
    });

    expect(updated).toMatchObject({
      id: task.id,
      title: 'Updated title',
      status: 'Done',
      priority: 'Low',
      notes: 'Keep these notes',
    });
    expect(updated.updatedAt).toBeGreaterThanOrEqual(task.updatedAt);
  });

  it('updates one field while preserving the other fields', () => {
    const original = store.add(validTask({ priority: 'High', status: 'In Progress' }));
    store.updateNotes(original.id, 'Keep these notes');

    const updated = store.update({ id: original.id, title: 'Only title changed' });

    expect(updated).toMatchObject({
      title: 'Only title changed',
      priority: 'High',
      status: 'In Progress',
      notes: 'Keep these notes',
    });
  });

  it.each([
    [{ priority: 'Low' }, 'priority', 'Low'],
    [{ status: 'Done' }, 'status', 'Done'],
  ])('supports a partial update of %s', (changes, field, value) => {
    const original = store.add(validTask({ priority: 'High', status: 'In Progress' }));
    const updated = store.update({ id: original.id, ...changes });

    expect(updated[field]).toBe(value);
    expect(updated.title).toBe(original.title);
    expect(updated[field === 'priority' ? 'status' : 'priority']).toBe(
      original[field === 'priority' ? 'status' : 'priority']
    );
  });

  it('does not update notes through the general task update', () => {
    const updated = store.update({
      id: task.id,
      title: 'Updated title',
      notes: 'Use the dedicated notes method',
    });

    expect(updated.notes).toBe('');
  });

  it('updates notes and rejects notes over the limit', () => {
    const updated = store.updateNotes(task.id, 'Task details');

    expect(updated.notes).toBe('Task details');
    expect(store.updateNotes(task.id, 'x'.repeat(500)).notes).toHaveLength(500);
    expect(store.updateNotes(task.id, 'x'.repeat(501))).toBeNull();
    expect(store.getById(task.id).notes).toBe('x'.repeat(500));
  });

  it('returns null when the task does not exist', () => {
    expect(store.update({ ...validTask(), id: 999 })).toBeNull();
    expect(store.updateNotes(999, 'No task')).toBeNull();
  });

  it.each([
    { title: '' },
    { title: '   ' },
    { title: 'x'.repeat(121) },
    { priority: 'Critical' },
    { status: 'Blocked' },
  ])('rejects invalid updates without changing the existing task: %o', (changes) => {
    expect(store.update({ id: task.id, ...changes })).toBeNull();
    expect(store.getById(task.id)).toEqual(task);
  });
});
