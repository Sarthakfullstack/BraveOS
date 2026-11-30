import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/Button';
import type { TaskItem, WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface TasksWidgetProps {
  tasks: TaskItem[];
  size: WidgetSize;
  onToggleSize: () => void;
  onAdd: (title: string) => Promise<void>;
  onToggle: (taskId: string) => Promise<void>;
  onEdit: (taskId: string, title: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onMove: (taskId: string, direction: 'up' | 'down') => Promise<void>;
  onClearCompleted: () => Promise<void>;
}

export function TasksWidget({
  tasks,
  size,
  onToggleSize,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
  onMove,
  onClearCompleted,
}: TasksWidgetProps) {
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    await onAdd(draft);
    setDraft('');
  };

  const commitEdit = async (taskId: string) => {
    if (editValue.trim()) {
      await onEdit(taskId, editValue);
    }
    setEditingId(null);
  };

  const remaining = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.length - remaining;

  return (
    <WidgetCard
      title="Daily Tasks"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
      headerAction={
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {completedCount > 0 && (
            <button
              type="button"
              className={styles.pillBtn}
              onClick={() => void onClearCompleted()}
            >
              Clear done
            </button>
          )}
          <span className={styles.mutedText}>
            {remaining}/{tasks.length} open
          </span>
        </div>
      }
    >
      <form className={styles.inlineForm} onSubmit={(e) => void handleAdd(e)}>
        <input
          type="text"
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a workspace task..."
          aria-label="New task title"
        />
        <Button type="submit" variant="secondary" size="sm" aria-label="Add task">
          <Plus size={14} />
        </Button>
      </form>

      {tasks.length === 0 ? (
        <div className={styles.empty}>No tasks for this workspace.</div>
      ) : (
        <ul className={styles.list}>
          {tasks.map((task, idx) => (
            <li key={task.id} className={styles.row}>
              <button
                type="button"
                className={styles.miniBtn}
                onClick={() => void onToggle(task.id)}
                aria-label={
                  task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`
                }
                style={{
                  border: '1px solid var(--border-strong)',
                  backgroundColor: task.completed ? 'var(--accent-fill)' : 'transparent',
                  color: task.completed ? 'var(--accent-ink)' : 'transparent',
                }}
              >
                <Check size={12} />
              </button>

              {editingId === task.id ? (
                <input
                  type="text"
                  className={styles.input}
                  value={editValue}
                  autoFocus
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => void commitEdit(task.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void commitEdit(task.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                />
              ) : (
                <span
                  className={`${styles.rowTitle} ${task.completed ? styles.completedText : ''}`}
                  style={{ flex: 1 }}
                >
                  {task.title}
                </span>
              )}

              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.miniBtn}
                  disabled={idx === 0}
                  onClick={() => void onMove(task.id, 'up')}
                  aria-label={`Move "${task.title}" up`}
                >
                  <ArrowUp size={11} />
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  disabled={idx === tasks.length - 1}
                  onClick={() => void onMove(task.id, 'down')}
                  aria-label={`Move "${task.title}" down`}
                >
                  <ArrowDown size={11} />
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() => {
                    setEditingId(task.id);
                    setEditValue(task.title);
                  }}
                  aria-label={`Edit "${task.title}"`}
                >
                  <Pencil size={12} />
                </button>
                <button
                  type="button"
                  className={styles.miniBtn}
                  onClick={() => void onDelete(task.id)}
                  aria-label={`Delete "${task.title}"`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
