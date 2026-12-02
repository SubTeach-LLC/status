const DATE = { month: 'short', day: 'numeric', year: 'numeric' };
const MOMENT = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
const WINDOW = { weekday: 'short', ...MOMENT };

const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes text for HTML content and attributes. */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** Formats a YYYY-MM-DD day key as its date, like "Nov 20, 2026". */
export const formatDay = (key) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString('en-US', { ...DATE, timeZone: 'UTC' });

/** Formats a moment like "Nov 20, 6:10 AM PST", in the viewer's time zone unless `timeZone` is given. */
export const formatMoment = (date, timeZone) => new Intl.DateTimeFormat('en-US', { ...MOMENT, timeZone }).format(date);

/** Formats a time span like "Sun, Dec 6, 2:00 – 4:00 AM PST", in the viewer's time zone unless `timeZone` is given. */
export const formatWindow = (start, end, timeZone) =>
  new Intl.DateTimeFormat('en-US', { ...WINDOW, timeZone }).formatRange(start, end);

/** Formats a duration, like "45 minutes" or "3 hrs 10 min". */
export function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} hr${hours === 1 ? '' : 's'}${rest ? ` ${rest} min` : ''}`;
}

/** Joins items as "A, B, and C". */
export const formatList = (items) => listFormat.format(items);
