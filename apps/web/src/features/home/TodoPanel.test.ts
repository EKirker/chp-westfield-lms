import type { TodoItem } from '@lms/shared';
import { expect, it } from 'vitest';
import { sortTodos } from './TodoPanel';

const t = (id: string, dueAt: string | null, done = false): TodoItem => ({
  id,
  title: id,
  crn: null,
  courseLabel: null,
  dueAt,
  done,
});

it('sorts open items by due date, undated after dated, finished last', () => {
  const sorted = sortTodos([
    t('done', '2026-12-01T00:00:00Z', true),
    t('undated', null),
    t('later', '2026-12-09T00:00:00Z'),
    t('sooner', '2026-12-05T00:00:00Z'),
  ]);
  expect(sorted.map((x) => x.id)).toEqual(['sooner', 'later', 'undated', 'done']);
});
