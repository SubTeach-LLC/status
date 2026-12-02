/** An Upptime outage issue, shaped like the GitHub issues API returns it. */
export function makeOutage(overrides = {}) {
  return {
    number: 7,
    title: '🛑 Sign-in & app is down',
    html_url: 'https://github.com/SubTeach-LLC/status/issues/7',
    created_at: '2026-11-27T14:10:00Z',
    closed_at: '2026-11-27T14:32:00Z',
    body: 'In a3f9c21, Sign-in & app (https://mysubteach.com/api/ping) was **down**:\n- HTTP code: 503\n- Response time: 0 ms',
    ...overrides,
  };
}

/** A `maintenance` issue whose first HTML comment holds the window and the affected services. */
export function makeMaintenanceIssue({
  start = '2026-12-06T02:00:00-08:00',
  end = '2026-12-06T04:00:00-08:00',
  affects = 'expectedDown: app',
  note = 'We’re moving SubTeach to a faster database.',
  ...overrides
} = {}) {
  return {
    number: 12,
    title: 'Database upgrade',
    html_url: 'https://github.com/SubTeach-LLC/status/issues/12',
    body: `<!--\nstart: ${start}\nend: ${end}\n${affects}\n-->\n\n${note}`,
    author_association: 'MEMBER',
    closed_at: null,
    ...overrides,
  };
}

/** A maintenance event, as `maintenanceEvents` returns it. */
export function makeMaintenanceEvent(overrides = {}) {
  return {
    title: 'Database upgrade',
    url: 'https://github.com/SubTeach-LLC/status/issues/12',
    start: new Date('2026-12-06T10:00:00Z'),
    end: new Date('2026-12-06T12:00:00Z'),
    closedAt: null,
    expectedDown: ['app'],
    expectedDegraded: [],
    note: 'We’re moving SubTeach to a faster database.',
    phase: 'upcoming',
    ...overrides,
  };
}

/** A service from Upptime's summary.json, with its downtime by day. */
export function makeSite(overrides = {}) {
  return { name: 'Website', slug: 'website', status: 'up', dailyMinutesDown: {}, ...overrides };
}
