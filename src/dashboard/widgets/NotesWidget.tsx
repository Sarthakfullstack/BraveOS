import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { WidgetSize } from '@/src/types/state';
import { WidgetCard } from './WidgetCard';
import styles from './widgets.module.css';

interface NotesWidgetProps {
  notes: string;
  size: WidgetSize;
  onToggleSize: () => void;
  onSaveNotes: (notes: string) => Promise<void>;
}

export function NotesWidget({ notes, size, onToggleSize, onSaveNotes }: NotesWidgetProps) {
  const [draft, setDraft] = useState(notes);
  const [status, setStatus] = useState<'Saved' | 'Saving...'>('Saved');

  useEffect(() => {
    setDraft(notes);
  }, [notes]);

  useEffect(() => {
    if (draft === notes) {
      setStatus('Saved');
      return;
    }
    setStatus('Saving...');
    const timer = window.setTimeout(() => {
      void onSaveNotes(draft).then(() => setStatus('Saved'));
    }, 320);
    return () => window.clearTimeout(timer);
  }, [draft, notes, onSaveNotes]);

  return (
    <WidgetCard
      title="Quick Notes"
      size={size}
      supportsWide
      onToggleSize={onToggleSize}
      headerAction={
        draft.length > 0 ? (
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => {
              setDraft('');
              void onSaveNotes('');
            }}
            aria-label="Clear notes"
            title="Clear notes"
          >
            <Trash2 size={13} />
          </button>
        ) : null
      }
    >
      <textarea
        className={styles.textarea}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Jot down quick thoughts, links, or reminders (autosaves locally)..."
        aria-label="Workspace quick notes"
      />
      <div className={styles.metaFooter}>
        <span>{status} locally</span>
        <span>{draft.length} chars</span>
      </div>
    </WidgetCard>
  );
}
