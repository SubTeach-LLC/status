import { dayKey } from './uptime.js';

const HOUR = 60 * 60 * 1000;

const UPGRADE_NOTE =
  'We’re moving SubTeach to a faster database. Signing in, posting absences and picking up jobs will be paused while we switch over.';

/** Made-up status for previewing the page: `?sample`, or `?sample=slow`, `down`, `new`, `maintenance` or `limited`. */
export function sampleStatus(variant) {
  if (variant === 'new') {
    const startTime = `${dayKey(daysAgo(9))}T15:00:00Z`;
    return {
      sites: [
        { name: 'Website', slug: 'website', status: 'up', dailyMinutesDown: {}, startTime },
        { name: 'Sign-in & app', slug: 'app', status: 'up', dailyMinutesDown: {}, startTime },
      ],
      outages: [],
      maintenance: [],
    };
  }

  const sites = [
    {
      name: 'Website',
      slug: 'website',
      status: variant === 'slow' ? 'degraded' : 'up',
      dailyMinutesDown: downtime({ 78: 12, 35: 48, 12: 4 }),
    },
    {
      name: 'Sign-in & app',
      slug: 'app',
      status: variant === 'down' || variant === 'maintenance' ? 'down' : 'up',
      dailyMinutesDown: downtime({ 78: 12, 60: 190, 35: 48, 5: 22, ...(variant === 'down' ? { 0: 35 } : {}) }),
    },
  ];

  const outages = [
    outage('🛑 Sign-in & app is down', daysAgo(5, 14), 22),
    outage('🛑 Website is down', daysAgo(35, 19), 48),
    outage('🛑 Sign-in & app is down', daysAgo(60, 13), 190),
  ];
  if (variant === 'down') outages.unshift(outage('🛑 Sign-in & app is down', new Date(Date.now() - 35 * 60000)));

  const maintenance = [
    variant === 'maintenance'
      ? planned('Database upgrade', UPGRADE_NOTE, -0.3, 2, 'expectedDown: app')
      : planned('Database upgrade', UPGRADE_NOTE, 70, 2, 'expectedDown: app\nexpectedDegraded: website'),
    planned('Server update', 'Routine security updates.', -480, 1, 'expectedDown: app', { closed: true }),
  ];

  // What a viewer sees once GitHub has refused their issue requests for the hour.
  if (variant === 'limited') return { sites, outages: null, maintenance: null };

  return { sites, outages, maintenance };
}

function daysAgo(count, hour = 12) {
  const day = new Date();
  day.setUTCDate(day.getUTCDate() - count);
  day.setUTCHours(hour, 10, 0, 0);
  return day;
}

function downtime(minutesByDaysAgo) {
  return Object.fromEntries(
    Object.entries(minutesByDaysAgo).map(([count, minutes]) => [dayKey(daysAgo(Number(count))), minutes]),
  );
}

function outage(title, opened, minutes) {
  return {
    title,
    html_url: '#',
    created_at: opened.toISOString(),
    closed_at: minutes ? new Date(opened.getTime() + minutes * 60000).toISOString() : null,
  };
}

function planned(title, note, startsInHours, lastsHours, affected, { closed = false } = {}) {
  const fromNow = (hours) => new Date(Date.now() + hours * HOUR).toISOString();
  return {
    title,
    html_url: '#',
    body: `${note}\n\n<!--\nstart: ${fromNow(startsInHours)}\nend: ${fromNow(startsInHours + lastsHours)}\n${affected}\n-->`,
    author_association: 'MEMBER',
    closed_at: closed ? fromNow(startsInHours + lastsHours + 0.1) : null,
  };
}
