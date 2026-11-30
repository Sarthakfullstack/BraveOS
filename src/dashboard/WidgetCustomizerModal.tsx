import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { selectActiveProfile, useBraveOSStore } from '@/src/app/store';
import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Modal } from '@/src/components/Modal';
import { Toggle } from '@/src/components/Toggle';
import { WIDGET_REGISTRY } from './widgets/registry';
import styles from './components/ModalContent.module.css';

interface WidgetCustomizerModalProps {
  open: boolean;
  onClose: () => void;
}

export function WidgetCustomizerModal({ open, onClose }: WidgetCustomizerModalProps) {
  const { state, toggleWidget, setWidgetSize, moveWidget, restoreDefaultLayout } =
    useBraveOSStore();
  const profile = selectActiveProfile(state);
  const sorted = [...profile.widgets].sort((a, b) => a.order - b.order);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customize Widgets"
      subtitle={`Workspace: ${profile.name} — toggle visibility, resize, or reorder widgets.`}
      width="lg"
    >
      <div className={styles.content}>
        <div className={styles.notice}>
          Clock & Date and Workspace Greeting control the central Hero display. All other enabled
          widgets appear in the dashboard grid below.
        </div>

        <div className={styles.list}>
          {sorted.map((widget, idx) => {
            const meta = WIDGET_REGISTRY[widget.id];
            return (
              <div key={widget.id} className={styles.row}>
                <div className={styles.rowInfo}>
                  <div className={styles.rowTitle}>
                    <span>{meta.title}</span>
                    {(widget.id === 'clock' || widget.id === 'greeting') && (
                      <Badge>Hero</Badge>
                    )}
                  </div>
                  <span className={styles.rowDesc}>{meta.description}</span>
                </div>

                <div className={styles.controls}>
                  {meta.supportsWide && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void setWidgetSize(
                          widget.id,
                          widget.size === 'wide' ? 'compact' : 'wide',
                        )
                      }
                    >
                      {widget.size === 'wide' ? 'Wide' : 'Compact'}
                    </Button>
                  )}

                  <button
                    type="button"
                    className={styles.iconBtn}
                    disabled={idx === 0}
                    onClick={() => void moveWidget(widget.id, 'up')}
                    aria-label={`Move ${meta.title} up`}
                    title="Move up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    disabled={idx === sorted.length - 1}
                    onClick={() => void moveWidget(widget.id, 'down')}
                    aria-label={`Move ${meta.title} down`}
                    title="Move down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <Toggle
                    checked={widget.enabled}
                    onChange={() => void toggleWidget(widget.id)}
                    label={`Toggle ${meta.title}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.footerBar}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void restoreDefaultLayout()}
          >
            <RotateCcw size={13} />
            Restore default layout
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
