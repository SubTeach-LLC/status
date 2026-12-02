const DATE = { month: 'short', day: 'numeric', year: 'numeric' };

const zoneFormat = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' });
const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });
const momentFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});
const windowFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes text for HTML content and attributes. */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** Formats a YYYY-MM-DD day key as "Nov 20, 2026 UTC". */
export const formatUtcDay = (key) =>
  `${new Date(`${key}T12:00:00Z`).toLocaleDateString('en-US', { ...DATE, timeZone: 'UTC' })} UTC`;

/** Formats a UTC day key as the viewer's local date it mostly covers, like "Nov 20, 2026 PST". */
export function formatLocalDay(key) {
  const midday = new Date(`${key}T12:00:00Z`);
  const zone = zoneFormat.formatToParts(midday).find((part) => part.type === 'timeZoneName').value;
  return `${midday.toLocaleDateString('en-US', DATE)} ${zone}`;
}

/** Formats a moment in the viewer's time zone, like "Nov 20, 6:10 AM PST". */
export const formatMoment = (date) => momentFormat.format(date);

/** Formats a time span in the viewer's time zone, like "Sun, Dec 6, 2:00 – 4:00 AM PST". */
export const formatWindow = (start, end) => windowFormat.formatRange(start, end);

/** Formats a duration, like "45 minutes" or "3 hrs 10 min". */
export function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} hr${hours === 1 ? '' : 's'}${rest ? ` ${rest} min` : ''}`;
}

/** Joins items as "A, B, and C". */
export const formatList = (items) => listFormat.format(items);
