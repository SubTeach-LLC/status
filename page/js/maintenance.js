import { escapeHtml, formatList, formatWindow } from './format.js';

// Anyone can open an issue on a public repo, so only people with access to it can post maintenance.
const TRUSTED_AUTHORS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

/** Reads `maintenance` issues into events, each with a phase: upcoming, active, done or cancelled. */
export function maintenanceEvents(issues, now = new Date()) {
  return issues
    .filter((issue) => TRUSTED_AUTHORS.has(issue.author_association))
    .map(parseEvent)
    .filter(Boolean)
    .map((event) => ({ ...event, phase: phaseOf(event, now) }));
}

/** Returns the slugs of the services in maintenance right now. */
export const servicesInMaintenance = (events) =>
  new Set(
    events
      .filter((event) => event.phase === 'active')
      .flatMap((event) => [...event.expectedDown, ...event.expectedDegraded]),
  );

/** Builds a card for each upcoming or active event, soonest first, or '' when there are none. */
export function maintenanceCards(events, names) {
  return events
    .filter((event) => event.phase === 'active' || event.phase === 'upcoming')
    .sort((a, b) => a.start - b.start)
    .map((event, index) => {
      const when = formatWindow(event.start, event.end);
      const whenUtc = formatWindow(event.start, event.end, 'UTC');
      const affects = affectsText(event, names);
      const badge =
        event.phase === 'active'
          ? '<span class="badge" data-tone="info">In progress</span>'
          : '<span class="badge" data-tone="neutral">Scheduled</span>';
      return `
        <article class="card maintenance" data-reveal style="--reveal-delay:${index * 80}ms">
          <div class="maintenance-head"><h3>${escapeHtml(event.title)}</h3>${badge}</div>
          <p class="maintenance-when">${when}</p>
          ${whenUtc === when ? '' : `<p class="maintenance-utc">${whenUtc}</p>`}
          ${event.note ? `<p class="maintenance-note">${escapeHtml(event.note)}</p>` : ''}
          ${affects ? `<p class="maintenance-affects">${escapeHtml(affects)}</p>` : ''}
        </article>`;
    })
    .join('');
}

// Upptime reads the window and affected services from the first HTML comment in the issue body.
function parseEvent(issue) {
  const body = issue.body ?? '';
  const comment = body.match(/<!--([\s\S]*?)-->/);
  if (!comment) return null;

  const meta = Object.fromEntries(
    comment[1]
      .split('\n')
      .map((line) => line.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value]),
  );
  const start = new Date(meta.start);
  const end = new Date(meta.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return null;

  return {
    title: issue.title,
    url: issue.html_url,
    start,
    end,
    closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
    expectedDown: slugList(meta.expectedDown),
    expectedDegraded: slugList(meta.expectedDegraded),
    note: body.replace(/<!--[\s\S]*?-->/g, '').trim(),
  };
}

// Closing the issue before the window starts cancels it.
function phaseOf(event, now) {
  if (event.closedAt) return event.closedAt > event.start ? 'done' : 'cancelled';
  if (now < event.start) return 'upcoming';
  if (now < event.end) return 'active';
  return 'done';
}

function affectsText(event, names) {
  return [
    [event.expectedDown, 'may be unavailable'],
    [event.expectedDegraded, 'may be slow'],
  ]
    .filter(([slugs]) => slugs.length)
    .map(([slugs, effect]) => `${formatList(slugs.map((slug) => names[slug] ?? slug))} ${effect}.`)
    .join(' ');
}

function slugList(value = '') {
  return value
    .split(',')
    .map((slug) => slug.trim())
    .filter(Boolean);
}
