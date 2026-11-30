import { useState } from 'react';
import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { useBraveOSStore } from '@/src/app/store';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import styles from './components/ModalContent.module.css';

interface ProfileManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileManagerModal({ open, onClose }: ProfileManagerModalProps) {
  const {
    state,
    switchProfile,
    createProfile,
    renameProfile,
    duplicateProfile,
    deleteProfile,
  } = useBraveOSStore();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      setError('Enter a workspace name.');
      return;
    }
    setError(null);
    await createProfile(newName, newDesc);
    setNewName('');
    setNewDesc('');
  };

  const commitRename = async (id: string) => {
    if (editValue.trim()) {
      await renameProfile(id, editValue);
    }
    setEditingId(null);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Workspace Profiles"
      subtitle="Switch, create, rename, duplicate, or delete local BraveOS workspaces."
      width="lg"
    >
      <div className={styles.content}>
        <div className={styles.notice}>
          BraveOS workspace profiles organize your shortcuts, widget layouts, default search
          engine, tasks, and notes locally. They are separate from Brave browser user profiles.
        </div>

        <form onSubmit={(e) => void handleCreate(e)} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className={styles.formRow}>
            <input
              type="text"
              className={styles.input}
              placeholder="New workspace name (e.g. Research)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              aria-label="New workspace name"
            />
            <input
              type="text"
              className={styles.input}
              placeholder="Short description (optional)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              aria-label="New workspace description"
            />
            <Button type="submit" variant="primary" size="md">
              <Plus size={14} />
              Create
            </Button>
          </div>
          {error && (
            <span style={{ fontSize: '12px', color: 'var(--status-danger)' }}>{error}</span>
          )}
        </form>

        <div className={styles.list}>
          {state.profiles.map((profile) => {
            const isActive = profile.id === state.activeProfileId;
            return (
              <div
                key={profile.id}
                className={`${styles.row} ${isActive ? styles.rowActive : ''}`.trim()}
              >
                <div className={styles.rowInfo}>
                  {editingId === profile.id ? (
                    <input
                      type="text"
                      className={styles.input}
                      value={editValue}
                      autoFocus
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={() => void commitRename(profile.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void commitRename(profile.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                    />
                  ) : (
                    <>
                      <div className={styles.rowTitle}>
                        <span>{profile.name}</span>
                        {isActive && <Badge tone="accent">Active</Badge>}
                        {profile.isPreset && <Badge>Preset</Badge>}
                      </div>
                      <span className={styles.rowDesc}>{profile.description}</span>
                    </>
                  )}
                </div>

                <div className={styles.controls}>
                  {!isActive && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void switchProfile(profile.id)}
                    >
                      <Check size={12} />
                      Switch
                    </Button>
                  )}
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => {
                      setEditingId(profile.id);
                      setEditValue(profile.name);
                    }}
                    title="Rename workspace"
                    aria-label={`Rename ${profile.name}`}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    onClick={() => void duplicateProfile(profile.id)}
                    title="Duplicate workspace"
                    aria-label={`Duplicate ${profile.name}`}
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    disabled={state.profiles.length <= 1}
                    onClick={() => void deleteProfile(profile.id)}
                    title="Delete workspace"
                    aria-label={`Delete ${profile.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
