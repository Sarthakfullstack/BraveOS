import { useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/Button';
import { getHostnameLabel, normalizeExternalUrl } from '@/src/shared/url';
import type { QuickShortcut, WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface ShortcutsWidgetProps {
  shortcuts: QuickShortcut[];
  size: WidgetSize;
  openInNewTab: boolean;
  onToggleSize: () => void;
  onAdd: (input: { title: string; url: string; label?: string }) => Promise<void>;
  onUpdate: (id: string, patch: { title: string; url: string; label?: string }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onMove: (id: string, direction: 'left' | 'right') => Promise<void>;
}

export function ShortcutsWidget({
  shortcuts,
  size,
  openInNewTab,
  onToggleSize,
  onAdd,
  onUpdate,
  onRemove,
  onMove,
}: ShortcutsWidgetProps) {
  const [editingMode, setEditingMode] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setLabel('');
    setFormError(null);
    setAdding(false);
    setEditingId(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizeExternalUrl(url);
    if (!title.trim()) {
      setFormError('Enter a shortcut name.');
      return;
    }
    if (!normalized) {
      setFormError('Enter a valid http/https URL.');
      return;
    }

    if (editingId) {
      await onUpdate(editingId, {
        title: title.trim(),
        url: normalized,
        label: label.trim() || undefined,
      });
    } else {
      await onAdd({
        title: title.trim(),
        url: normalized,
        label: label.trim() || undefined,
      });
    }
    resetForm();
  };

  const startEdit = (item: QuickShortcut) => {
    setEditingId(item.id);
    setAdding(true);
    setTitle(item.title);
    setUrl(item.url);
    setLabel(item.label ?? '');
    setFormError(null);
  };

  return (
    <WidgetCard
      title="Quick Shortcuts"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
      headerAction={
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            type="button"
            className={styles.pillBtn}
            onClick={() => setEditingMode((prev) => !prev)}
          >
            {editingMode ? 'Done' : 'Edit'}
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => {
              if (adding) {
                resetForm();
              } else {
                setAdding(true);
                setEditingId(null);
              }
            }}
            aria-label="Add shortcut"
            title="Add shortcut"
          >
            <Plus size={14} />
          </button>
        </div>
      }
    >
      {adding && (
        <form onSubmit={(e) => void handleSubmit(e)} style={{ marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className={styles.input}
              placeholder="Title (e.g. GitHub)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Shortcut title"
            />
            <input
              type="text"
              className={styles.input}
              placeholder="URL (e.g. github.com)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              aria-label="Shortcut URL"
            />
            <input
              type="text"
              className={styles.input}
              style={{ maxWidth: '110px' }}
              placeholder="Tag (optional)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-label="Shortcut tag"
            />
          </div>
          {formError && (
            <div style={{ fontSize: '11px', color: 'var(--status-danger)' }}>{formError}</div>
          )}
          <div style={{ display: 'flex', gap: '6px' }}>
            <Button type="submit" variant="primary" size="sm">
              {editingId ? 'Save changes' : 'Add shortcut'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {shortcuts.length === 0 ? (
        <div className={styles.empty}>
          <span>No shortcuts in this workspace yet.</span>
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            Add first shortcut
          </Button>
        </div>
      ) : (
        <div className={styles.shortcutGrid}>
          {shortcuts.map((item, idx) => (
            <div key={item.id} className={styles.shortcutTile}>
              <a
                href={item.url}
                target={openInNewTab ? '_blank' : undefined}
                rel={openInNewTab ? 'noopener noreferrer' : undefined}
                className={styles.shortcutLink}
              >
                <span className={styles.monogram} aria-hidden="true">
                  {item.title.slice(0, 1).toUpperCase()}
                </span>
                <span className={styles.rowMain}>
                  <span className={styles.rowTitle}>{item.title}</span>
                  <span className={styles.rowSub}>
                    {item.label ? item.label : getHostnameLabel(item.url)}
                  </span>
                </span>
              </a>

              {editingMode && (
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    disabled={idx === 0}
                    onClick={() => void onMove(item.id, 'left')}
                    aria-label={`Move ${item.title} earlier`}
                    title="Move earlier"
                  >
                    <ArrowLeft size={12} />
                  </button>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    disabled={idx === shortcuts.length - 1}
                    onClick={() => void onMove(item.id, 'right')}
                    aria-label={`Move ${item.title} later`}
                    title="Move later"
                  >
                    <ArrowRight size={12} />
                  </button>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.title}`}
                    title="Edit"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    className={styles.miniBtn}
                    onClick={() => void onRemove(item.id)}
                    aria-label={`Delete ${item.title}`}
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </WidgetCard>
  );
}
