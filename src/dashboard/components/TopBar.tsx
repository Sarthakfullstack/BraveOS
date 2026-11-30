import { Command, Globe, LayoutGrid, Moon, Settings, Sun, Monitor, Layers, PanelTop } from 'lucide-react';
import { formatClockTime } from '@/src/shared/time';
import type { ThemeMode, WorkspaceProfile } from '@/src/types/state';
import styles from './TopBar.module.css';

interface TopBarProps {
  now: Date;
  use24HourClock: boolean;
  theme: ThemeMode;
  activeProfile: WorkspaceProfile;
  profiles: WorkspaceProfile[];
  onSwitchProfile: (profileId: string) => void;
  onOpenProfileManager: () => void;
  onOpenPalette: () => void;
  onOpenSmartTabs: () => void;
  onOpenWebsiteRules: () => void;
  onCycleTheme: () => void;
  onOpenCustomizer: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  now,
  use24HourClock,
  theme,
  activeProfile,
  profiles,
  onSwitchProfile,
  onOpenProfileManager,
  onOpenPalette,
  onOpenSmartTabs,
  onOpenWebsiteRules,
  onCycleTheme,
  onOpenCustomizer,
  onOpenSettings,
}: TopBarProps) {
  const time = formatClockTime(now, { use24Hour: use24HourClock, showSeconds: false });

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const themeLabel =
    theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'System';

  return (
    <header className={styles.topBar}>
      <div className={styles.brandGroup}>
        <div className={styles.brand} aria-label="BraveOS">
          <span className={styles.mark} aria-hidden="true" />
          <span className={styles.wordmark}>BraveOS</span>
        </div>

        <div className={styles.workspaceBar} role="group" aria-label="Workspace profiles">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              className={`${styles.wsTab} ${
                profile.id === activeProfile.id ? styles.wsTabActive : ''
              }`.trim()}
              onClick={() => onSwitchProfile(profile.id)}
              title={profile.description}
            >
              {profile.name}
            </button>
          ))}
          <button
            type="button"
            className={styles.wsManageBtn}
            onClick={onOpenProfileManager}
            title="Manage workspace profiles"
            aria-label="Manage workspace profiles"
          >
            <Layers size={13} />
          </button>
        </div>
      </div>

      <div className={styles.utilityGroup}>
        <span className={styles.miniClock} aria-label="Current time">
          {time.main}
          {time.meridiem ? ` ${time.meridiem}` : ''}
        </span>

        <button
          type="button"
          className={styles.paletteTrigger}
          onClick={onOpenPalette}
          aria-label="Open command palette"
        >
          <Command size={13} />
          <span>Command</span>
          <kbd className={styles.kbd}>Ctrl+K</kbd>
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onOpenSmartTabs}
          title="Smart Tabs & Sessions"
          aria-label="Open Smart Tabs and Sessions"
        >
          <PanelTop size={15} />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onOpenWebsiteRules}
          title="Website Rules Engine"
          aria-label="Open Website Rules Engine"
        >
          <Globe size={15} />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onCycleTheme}
          title={`Theme: ${themeLabel} (click to cycle)`}
          aria-label={`Theme: ${themeLabel}. Switch theme`}
        >
          <ThemeIcon size={15} />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onOpenCustomizer}
          title="Customize widgets"
          aria-label="Customize widgets"
        >
          <LayoutGrid size={15} />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Open settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
}
