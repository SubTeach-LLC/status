import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

import { maintenanceCards, maintenanceEvents, servicesInMaintenance } from '../../../page/js/maintenance.js';
import { makeMaintenanceEvent, makeMaintenanceIssue } from '../../factories.js';
import { contentsOf, contentsOfClass } from '../../html.js';
import { useTimeZone } from '../../time-zone.js';

const BEFORE = new Date('2026-12-05T18:00:00Z');
const START = new Date('2026-12-06T10:00:00Z');
const END = new Date('2026-12-06T12:00:00Z');
const NAMES = { website: 'Website', app: 'Sign-in & app' };

describe('maintenanceEvents', () => {
  it('reads the window, affected services and note from the issue', () => {
    const issue = makeMaintenanceIssue({ affects: 'expectedDown: app\nexpectedDegraded: website' });

    const [event] = maintenanceEvents([issue], BEFORE);

    assert.deepEqual(event, {
      title: 'Database upgrade',
      url: 'https://github.com/SubTeach-LLC/status/issues/12',
      start: START,
      end: END,
      closedAt: null,
      expectedDown: ['app'],
      expectedDegraded: ['website'],
      note: 'We’re moving SubTeach to a faster database.',
      phase: 'upcoming',
    });
  });

  it('reads the issue template as it ships', async () => {
    const template = await readFile(new URL('../../../.github/ISSUE_TEMPLATE/maintenance.md', import.meta.url), 'utf8');
    const body = template.split(/^---$/m).slice(2).join('---');

    const [event] = maintenanceEvents([makeMaintenanceIssue({ body })], BEFORE);

    assert.deepEqual(
      { start: event.start, end: event.end, down: event.expectedDown, degraded: event.expectedDegraded },
      { start: START, end: END, down: ['app'], degraded: ['website'] },
    );
  });

  it('leaves the template instructions out of the note', async () => {
    const template = await readFile(new URL('../../../.github/ISSUE_TEMPLATE/maintenance.md', import.meta.url), 'utf8');
    const body = template.split(/^---$/m).slice(2).join('---');

    const [event] = maintenanceEvents([makeMaintenanceIssue({ body })], BEFORE);

    assert.equal(event.note, body.slice(body.lastIndexOf('-->') + 3).trim());
  });

  it('reads an issue written with Windows line endings', () => {
    const issue = makeMaintenanceIssue({ affects: 'expectedDown: app\nexpectedDegraded: website' });
    issue.body = issue.body.replaceAll('\n', '\r\n');

    const [event] = maintenanceEvents([issue], BEFORE);

    assert.deepEqual([event.expectedDown, event.expectedDegraded], [['app'], ['website']]);
  });

  it('splits comma-separated services and trims each one', () => {
    const [event] = maintenanceEvents([makeMaintenanceIssue({ affects: 'expectedDown: app ,  website' })], BEFORE);

    assert.deepEqual(event.expectedDown, ['app', 'website']);
  });

  it('lists no services when the issue names none', () => {
    const [event] = maintenanceEvents([makeMaintenanceIssue({ affects: '' })], BEFORE);

    assert.deepEqual([event.expectedDown, event.expectedDegraded], [[], []]);
  });

  const skipped = [
    ['has no HTML comment', { body: 'Routine security updates.' }],
    ['has an empty body', { body: null }],
    ['has an unreadable start', { start: 'Saturday morning' }],
    ['ends when it starts', { end: '2026-12-06T02:00:00-08:00' }],
    ['ends before it starts', { end: '2026-12-06T01:00:00-08:00' }],
  ];
  for (const [problem, overrides] of skipped) {
    it(`skips an issue that ${problem}`, () => {
      const issues = [makeMaintenanceIssue(overrides), makeMaintenanceIssue({ title: 'Server update' })];

      const events = maintenanceEvents(issues, BEFORE);

      assert.deepEqual(
        events.map((event) => event.title),
        ['Server update'],
      );
    });
  }

  for (const association of ['OWNER', 'MEMBER', 'COLLABORATOR']) {
    it(`reads an issue opened by an ${association.toLowerCase()} of the repo`, () => {
      const events = maintenanceEvents([makeMaintenanceIssue({ author_association: association })], BEFORE);

      assert.deepEqual(
        events.map((event) => event.title),
        ['Database upgrade'],
      );
    });
  }

  for (const association of ['CONTRIBUTOR', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', 'NONE', undefined]) {
    it(`skips an issue opened by someone without access (${association ?? 'unknown'})`, () => {
      const issues = [
        makeMaintenanceIssue({ title: 'Emergency shutdown', author_association: association }),
        makeMaintenanceIssue(),
      ];

      const events = maintenanceEvents(issues, BEFORE);

      assert.deepEqual(
        events.map((event) => event.title),
        ['Database upgrade'],
      );
    });
  }

  const phases = [
    ['upcoming', 'before the window', '2026-12-06T09:59:59Z', null],
    ['active', 'at the start', '2026-12-06T10:00:00Z', null],
    ['active', 'just before the end', '2026-12-06T11:59:59Z', null],
    ['done', 'at the end', '2026-12-06T12:00:00Z', null],
    ['done', 'when closed during the window', '2026-12-06T10:30:00Z', '2026-12-06T10:20:00Z'],
    ['cancelled', 'when closed before the window', '2026-12-05T18:00:00Z', '2026-12-05T17:00:00Z'],
    ['cancelled', 'when closed right at the start', '2026-12-06T10:30:00Z', '2026-12-06T10:00:00Z'],
  ];
  for (const [phase, when, now, closedAt] of phases) {
    it(`is ${phase} ${when}`, () => {
      const [event] = maintenanceEvents([makeMaintenanceIssue({ closed_at: closedAt })], new Date(now));

      assert.equal(event.phase, phase);
    });
  }
});

describe('servicesInMaintenance', () => {
  it('lists the services down or slow in an active window', () => {
    const events = [makeMaintenanceEvent({ phase: 'active', expectedDown: ['app'], expectedDegraded: ['website'] })];

    assert.deepEqual([...servicesInMaintenance(events)], ['app', 'website']);
  });

  it('leaves out services in a window that has not started', () => {
    const events = [
      makeMaintenanceEvent({ phase: 'active', expectedDown: ['app'] }),
      makeMaintenanceEvent({ phase: 'upcoming', expectedDown: ['website'] }),
    ];

    assert.deepEqual([...servicesInMaintenance(events)], ['app']);
  });
});

describe('maintenanceCards', () => {
  it('orders windows soonest first', () => {
    const events = [
      makeMaintenanceEvent({ start: new Date('2026-12-09T10:00:00Z'), end: new Date('2026-12-09T12:00:00Z') }),
      makeMaintenanceEvent({ phase: 'active' }),
    ];

    assert.deepEqual(contentsOf(maintenanceCards(events, NAMES), 'h3'), [
      'Sun, Dec 6, 2:00 – 4:00 AM PST',
      'Wed, Dec 9, 2:00 – 4:00 AM PST',
    ]);
  });

  it('leaves out windows that are over or called off', () => {
    const events = [
      makeMaintenanceEvent({ title: 'Server update', phase: 'done' }),
      makeMaintenanceEvent({ title: 'Email provider switch', phase: 'cancelled' }),
      makeMaintenanceEvent({ title: 'Database upgrade' }),
    ];

    assert.deepEqual(contentsOf(maintenanceCards(events, NAMES), 'h3'), ['Sun, Dec 6, 2:00 – 4:00 AM PST']);
  });

  it('is empty when nothing is coming up', () => {
    assert.equal(maintenanceCards([makeMaintenanceEvent({ phase: 'done' })], NAMES), '');
  });

  it('badges an active window "In progress"', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ phase: 'active' })], NAMES);

    assert.deepEqual(contentsOfClass(html, 'badge'), ['In progress']);
  });

  it('leaves an upcoming window unbadged, since the section already says it’s scheduled', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ phase: 'upcoming' })], NAMES);

    assert.deepEqual(contentsOfClass(html, 'badge'), []);
  });

  it('shows the window in local time', () => {
    const html = maintenanceCards([makeMaintenanceEvent()], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-when'), ['Sun, Dec 6, 2:00 – 4:00 AM PST']);
  });

  it('shows the window in UTC under the local time', () => {
    const html = maintenanceCards([makeMaintenanceEvent()], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-utc'), ['Sun, Dec 6, 10:00 AM – 12:00 PM UTC']);
  });

  it('leaves out the UTC line for a viewer already on UTC', (t) => {
    useTimeZone(t, 'UTC');

    const html = maintenanceCards([makeMaintenanceEvent()], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-utc'), []);
  });

  it('says which services may be unavailable or slow, by name', () => {
    const events = [makeMaintenanceEvent({ expectedDown: ['app'], expectedDegraded: ['website'] })];

    assert.deepEqual(contentsOfClass(maintenanceCards(events, NAMES), 'maintenance-affects'), [
      'Sign-in &amp; app may be unavailable. Website may be slow.',
    ]);
  });

  it('falls back to the slug for a service it has no name for', () => {
    const events = [makeMaintenanceEvent({ expectedDown: ['app', 'email'] })];

    assert.deepEqual(contentsOfClass(maintenanceCards(events, NAMES), 'maintenance-affects'), [
      'Sign-in &amp; app and email may be unavailable.',
    ]);
  });

  it('leaves out the affected line when no services are named', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ expectedDown: [] })], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-affects'), []);
  });

  it('shows the note', () => {
    const html = maintenanceCards([makeMaintenanceEvent()], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-note'), ['We’re moving SubTeach to a faster database.']);
  });

  it('leaves out the note when there is none', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ note: '' })], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-note'), []);
  });

  it('keeps the issue title off the page', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ title: 'Move to Neon Postgres 17' })], NAMES);

    assert.doesNotMatch(html, /Neon/);
  });

  it('escapes markup in the note', () => {
    const html = maintenanceCards([makeMaintenanceEvent({ note: 'Back by <b>6 AM</b>' })], NAMES);

    assert.deepEqual(contentsOfClass(html, 'maintenance-note'), ['Back by &lt;b&gt;6 AM&lt;/b&gt;']);
  });
});
