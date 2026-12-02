import { afterEach, beforeEach, describe, expect, it } from 'vitest';
const { createTestDatabase, validTask } = require('./db-setup');

describe('tasks:validation', () => {
  let db;
  let store;

  beforeEach(() => {
    ({ db, store } = createTestDatabase());
  });

  afterEach(() => db.close());

  it.each([
    null,
    [],
    { ...validTask(), title: '' },
    { ...validTask(), title: '   ' },
    { ...validTask(), title: 'x'.repeat(121) },
    { ...validTask(), title: 42 },
    { ...validTask(), notes: 42 },
    { ...validTask(), notes: 'x'.repeat(501) },
    { ...validTask(), priority: 'Urgent' },
    { ...validTask(), status: 'Blocked' },
  ])('does not insert an invalid task: %o', (input) => {
    expect(store.add(input)).toBeNull();
    expect(store.getAll()).toEqual([]);
  });

  it.each([{ title: 'x' }, { title: 'x'.repeat(120) }, { notes: 'x'.repeat(500) }])(
    'accepts valid boundary values: %o',
    (overrides) => {
      expect(store.add(validTask(overrides))).not.toBeNull();
    }
  );

  it.each(['To Do', 'In Progress', 'Done'])('accepts the %s status', (status) => {
    expect(store.add(validTask({ status })).status).toBe(status);
  });

  it.each(['Low', 'Medium', 'High'])('accepts the %s priority', (priority) => {
    expect(store.add(validTask({ priority })).priority).toBe(priority);
  });
});
