import { useId, useState, type FormEvent } from 'react';
import { useTodos } from '../api/hooks';
import type { TodoItem } from '../api/types';
import { formatDue } from '../lib/format';
import { readStorage, writeStorage } from '../lib/storage';
import { CloseIcon, PlusIcon } from './Icons';

const KEY = 'lms.todos';

function sortTodos(items: TodoItem[]): TodoItem[] {
  return [...items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
    return a.dueAt ? -1 : b.dueAt ? 1 : 0;
  });
}

export function TodoPanel() {
  const query = useTodos();
  // Local edits win over the server seed (demo only; real version would PATCH the API).
  const [local, setLocal] = useState<TodoItem[] | null>(() => readStorage<TodoItem[] | null>(KEY, null));
  const [draft, setDraft] = useState('');
  const inputId = useId();
  const items = local ?? query.data ?? [];

  const save = (next: TodoItem[]) => {
    setLocal(next);
    writeStorage(KEY, next);
  };
  const toggle = (id: string) => save(items.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id: string) => save(items.filter((t) => t.id !== id));
  const add = (e: FormEvent) => {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    save([...items, { id: `local-${Date.now()}`, title, crn: null, courseLabel: null, dueAt: null, done: false }]);
    setDraft('');
  };

  const open = items.filter((t) => !t.done).length;

  return (
    <section className="panel" aria-labelledby="todo-title">
      <div className="panel__head">
        <h2 id="todo-title" className="panel__title">To-Do</h2>
        {items.length > 0 && <span className="panel__meta">{open} open</span>}
      </div>

      {query.isPending && !local ? (
        <ul className="todo-list" aria-hidden="true">
          {[0, 1, 2].map((i) => <li key={i} className="skeleton skeleton--line todo-skel" />)}
        </ul>
      ) : items.length === 0 ? (
        <p className="empty-note">Nothing to do. Nice.</p>
      ) : (
        <ul className="todo-list">
          {sortTodos(items).map((t) => {
            const due = formatDue(t.dueAt);
            return (
              <li key={t.id} className="todo" data-done={t.done}>
                <input
                  type="checkbox"
                  id={`todo-${t.id}`}
                  checked={t.done}
                  onChange={() => toggle(t.id)}
                />
                <label htmlFor={`todo-${t.id}`} className="todo__text">
                  <span className="todo__title">{t.title}</span>
                  {(t.courseLabel || due) && (
                    <span className="todo__meta">
                      {t.courseLabel}
                      {t.courseLabel && due && ' · '}
                      {due && <span className={due.overdue ? 'is-overdue' : undefined}>{due.text}</span>}
                    </span>
                  )}
                </label>
                <button type="button" className="icon-btn icon-btn--sm todo__remove"
                  onClick={() => remove(t.id)} aria-label={`Remove “${t.title}”`} title="Remove">
                  <CloseIcon width={16} height={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form className="todo-add" onSubmit={add}>
        <label htmlFor={inputId} className="sr-only">New to-do</label>
        <input id={inputId} value={draft} onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task" maxLength={200} autoComplete="off" />
        <button type="submit" className="icon-btn icon-btn--sm" aria-label="Add task" disabled={!draft.trim()}>
          <PlusIcon width={18} height={18} />
        </button>
      </form>
    </section>
  );
}
