import { describe, expect, it } from 'vitest';
import { formatClockTime, formatDurationSeconds, getTimeGreeting } from '@/src/shared/time';
import { normalizeExternalUrl } from '@/src/shared/url';
import { resolveTheme } from '@/src/themes/themeService';

describe('theme, time, and url helpers', () => {
  it('resolves dark, light, and system themes accurately', () => {
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('formats 12-hour and 24-hour clock times', () => {
    const date = new Date(2026, 5, 1, 14, 5, 9);
    expect(formatClockTime(date, { use24Hour: true, showSeconds: true })).toEqual({
      main: '14:05',
      seconds: '09',
    });
    expect(formatClockTime(date, { use24Hour: false, showSeconds: false })).toEqual({
      main: '02:05',
      seconds: undefined,
      meridiem: 'PM',
    });
  });

  it('produces appropriate time-of-day greeting', () => {
    expect(getTimeGreeting(new Date(2026, 5, 1, 9, 0), 'Alex')).toBe('Good morning, Alex.');
    expect(getTimeGreeting(new Date(2026, 5, 1, 14, 0))).toBe('Good afternoon.');
    expect(formatDurationSeconds(1500)).toBe('25:00');
  });

  it('normalizes valid URLs and rejects unsafe schemes', () => {
    expect(normalizeExternalUrl('github.com')).toBe('https://github.com/');
    expect(normalizeExternalUrl('javascript:alert(1)')).toBeNull();
  });
});
