export function formatClockTime(
  date: Date,
  options: { use24Hour: boolean; showSeconds: boolean },
): { main: string; seconds?: string; meridiem?: string } {
  const hours24 = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');

  if (options.use24Hour) {
    const hours = hours24.toString().padStart(2, '0');
    return {
      main: `${hours}:${minutes}`,
      seconds: options.showSeconds ? seconds : undefined,
    };
  }

  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = (hours24 % 12 || 12).toString().padStart(2, '0');
  return {
    main: `${hours12}:${minutes}`,
    seconds: options.showSeconds ? seconds : undefined,
    meridiem,
  };
}

export function formatReadableDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function getTimeGreeting(date: Date, userName?: string): string {
  const hour = date.getHours();
  let prefix = 'Good evening';
  if (hour >= 5 && hour < 12) {
    prefix = 'Good morning';
  } else if (hour >= 12 && hour < 17) {
    prefix = 'Good afternoon';
  } else if (hour >= 22 || hour < 5) {
    prefix = 'Late night';
  }

  const trimmedName = userName?.trim();
  return trimmedName ? `${prefix}, ${trimmedName}.` : `${prefix}.`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const secs = (safe % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}
