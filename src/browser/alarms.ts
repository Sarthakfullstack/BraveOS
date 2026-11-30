import { permissionService } from '@/src/permissions/service';
import { logger } from '@/src/shared/logger';

export const FOCUS_ALARM_NAME = 'braveos:focus-timer';

interface ChromeAlarmsApiLike {
  create(name: string, alarmInfo: { when?: number; delayInMinutes?: number }): Promise<void> | void;
  clear(name: string): Promise<boolean> | void;
}

function getChromeAlarms(): ChromeAlarmsApiLike | null {
  const g = globalThis as { chrome?: { alarms?: ChromeAlarmsApiLike } };
  return g.chrome?.alarms ?? null;
}

export const alarmsAdapter = {
  async scheduleFocusAlarm(endTimestamp: number): Promise<boolean> {
    const status = await permissionService.checkCapability('alarms');
    if (status !== 'granted') {
      return false;
    }

    const alarms = getChromeAlarms();
    if (!alarms?.create) {
      return false;
    }

    try {
      await alarms.create(FOCUS_ALARM_NAME, { when: Math.max(Date.now() + 1000, endTimestamp) });
      return true;
    } catch (error) {
      logger.warn('alarmsAdapter', 'Failed to schedule focus alarm.', error);
      return false;
    }
  },

  async clearFocusAlarm(): Promise<void> {
    const status = await permissionService.checkCapability('alarms');
    if (status !== 'granted') {
      return;
    }

    const alarms = getChromeAlarms();
    if (!alarms?.clear) {
      return;
    }

    try {
      await alarms.clear(FOCUS_ALARM_NAME);
    } catch (error) {
      logger.warn('alarmsAdapter', 'Failed to clear focus alarm.', error);
    }
  },
};
