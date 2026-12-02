import { formatMinutes } from './format.js';

const MINUTES_PER_DAY = 1440;

const SEVERITY = [
  { max: 0, level: 'ok', label: 'No downtime' },
  { max: 15, level: 'minor', label: 'Minor outage' },
  { max: 60, level: 'partial', label: 'Partial outage' },
  { max: Infinity, level: 'major', label: 'Major outage' },
];

const UNTRACKED = { level: 'none', label: 'Not monitored yet' };

/** Returns a date's UTC day as a YYYY-MM-DD key, the way Upptime keys its daily downtime. */
export const dayKey = (date) => date.toISOString().slice(0, 10);

/** Returns the last `count` UTC day keys, oldest first. */
export function lastDays(count, today = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(today);
    day.setUTCDate(day.getUTCDate() - (count - 1 - index));
    return dayKey(day);
  });
}

/** Rates each day by its minutes down; days before `startDay` are untracked. */
export function rateDays(keys, minutesDown, startDay) {
  return keys.map((key) => {
    if (startDay && key < startDay) return { key, minutes: 0, tracked: false, ...UNTRACKED };
    const minutes = minutesDown[key] || 0;
    const { level, label } = SEVERITY.find((step) => minutes <= step.max);
    return { key, minutes, tracked: true, level, label: minutes ? `${label}: down ${formatMinutes(minutes)}` : label };
  });
}

/** Returns uptime across the tracked days, like "99.95%", or "—" before the first check. */
export function uptimePercent(days) {
  const tracked = days.filter((day) => day.tracked);
  if (!tracked.length) return '—';
  const down = tracked.reduce((total, day) => total + day.minutes, 0);
  const percent = 100 - (down / (tracked.length * MINUTES_PER_DAY)) * 100;
  return percent >= 99.995 ? '100%' : `${percent.toFixed(2)}%`;
}
