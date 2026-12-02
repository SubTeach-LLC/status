import { escapeHtml, formatList, formatMoment } from './format.js';
import { servicesInMaintenance } from './maintenance.js';

/** What the banner says when the uptime history can't be read. */
export const UNAVAILABLE = {
  tone: 'neutral',
  title: 'We couldn’t check right now',
  detail: 'Refresh the page in a minute.',
};

// Lucide icons (ISC): check, alert circle, clock, wrench and help circle.
const ICONS = {
  ok: '<path d="M20 6 9 17l-5-5"/>',
  bad: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  warn: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  info: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  neutral: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
};

const verb = (names, one, many) => `${formatList(names)} ${names.length === 1 ? one : many}`;

/** Sums up every service in one line for the top of the page. An outage outranks planned work, which outranks slowness. */
export function overallStatus(sites, events) {
  const inMaintenance = servicesInMaintenance(events);
  const names = (test) => sites.filter(test).map((site) => site.name);

  // Upptime records a service as down during its maintenance, so only unplanned downtime counts as an outage.
  const down = names((site) => site.status === 'down' && !inMaintenance.has(site.slug));
  if (down.length) {
    return {
      tone: 'bad',
      title: `${verb(down, 'is', 'are')} down`,
      detail: 'We’re working on it. If you need coverage today, call your school office.',
    };
  }

  const active = events.filter((event) => event.phase === 'active');
  if (active.length) {
    const affected = names((site) => inMaintenance.has(site.slug));
    const end = new Date(Math.max(...active.map((event) => event.end)));
    return {
      tone: 'info',
      title: 'Scheduled maintenance in progress',
      detail: `${affected.length ? formatList(affected) : 'SubTeach'} may be unavailable until ${formatMoment(end)}.`,
    };
  }

  const slow = names((site) => site.status === 'degraded');
  if (slow.length) {
    return {
      tone: 'warn',
      title: `${verb(slow, 'is', 'are')} running slowly`,
      detail: 'Everything still works, but it may take longer than usual.',
    };
  }

  return { tone: 'ok', title: 'Everything’s working', detail: 'We check SubTeach every 5 minutes.' };
}

/** Builds the inside of the banner: an icon, the title and the detail. */
export const overallBanner = ({ tone, title, detail }) =>
  `<svg class="overall-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[tone]}</svg>` +
  `<div><p class="overall-title">${escapeHtml(title)}</p><p class="overall-detail">${escapeHtml(detail)}</p></div>`;
