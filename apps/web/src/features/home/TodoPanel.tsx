import type { TodoItem } from '@lms/shared';
import { type FormEvent, useId, useState } from 'react';
import { useTodos } from '@/shared/api/hooks';
import { formatDue } from '@/shared/lib/format';
import { readStorage, writeStorage } from '@/shared/lib/storage';
import { STORAGE_KEYS } from '@/shared/lib/storageKeys';
import { IconButton } from '@/shared/ui/IconButton';
import { CloseIcon, PlusIcon } from '@/shared/ui/icons';
import { Skeleton } from '@/shared/ui/Skeleton';
import p from './Panel.module.css';
import s from './TodoPanel.module.css';

export function sortTodos(items: TodoItem[]): TodoItem[] {
  return [...items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
    return a.dueAt ? -1 : b.dueAt ? 1 : 0;
  });
}

export function TodoPanel() {
  const query = useTodos();
  // Local edits win over the server's list (demo only; the real version will save to the API).
  const [local, setLocal] = useState<TodoItem[] | null>(() => readStorage<TodoItem[] | null>(STORAGE_KEYS.todos, null));
  const [draft, setDraft] = useState('');
  const inputId = useId();
  const items = local ?? query.data ?? [];

  const save = (next: TodoItem[]) => {
    setLocal(next);
    writeStorage(STORAGE_KEYS.todos, next);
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
    <section className={p.panel} aria-labelledby="todo-title">
      <div className={p.head}>
        <h2 id="todo-title" className={p.title}>
          To-Do
        </h2>
        {items.length > 0 && <span className={p.meta}>{open} open</span>}
      </div>

      {query.isPending && !local ? (
        <ul className={s.list} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} as="li" variant="line" className={s.skeleton} />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className={p.note}>Nothing to do. Nice.</p>
      ) : (
        <ul className={s.list}>
          {sortTodos(items).map((t) => {
            const due = formatDue(t.dueAt);
            return (
              <li key={t.id} className={s.item} data-done={t.done}>
                <input
                  type="checkbox"
                  id={`todo-${t.id}`}
                  className={s.checkbox}
                  checked={t.done}
                  onChange={() => toggle(t.id)}
                />
                <label htmlFor={`todo-${t.id}`} className={s.text}>
                  <span className={s.title}>{t.title}</span>
                  {(t.courseLabel || due) && (
                    <span className={s.meta}>
                      {t.courseLabel}
                      {t.courseLabel && due && ' · '}
                      {due && <span className={due.overdue ? s.overdue : undefined}>{due.text}</span>}
                    </span>
                  )}
                </label>
                <IconButton
                  size="sm"
                  variant="ghost"
                  danger
                  onClick={() => remove(t.id)}
                  aria-label={`Remove “${t.title}”`}
                  title="Remove"
                >
                  <CloseIcon width={16} height={16} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}

      <form className={s.add} onSubmit={add}>
        <label htmlFor={inputId} className="sr-only">
          New to-do
        </label>
        <input
          id={inputId}
          className={s.addInput}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task"
          maxLength={200}
          autoComplete="off"
        />
        <IconButton type="submit" size="sm" aria-label="Add task" disabled={!draft.trim()}>
          <PlusIcon width={18} height={18} />
        </IconButton>
      </form>
    </section>
  );
}
