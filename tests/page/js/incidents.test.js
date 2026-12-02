import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { incidentRows } from '../../../page/js/incidents.js';
import { makeMaintenanceEvent, makeOutage } from '../../factories.js';
import { contentsOf, contentsOfClass, plainSpaces } from '../../html.js';
import { useTimeZone } from '../../time-zone.js';

const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);

describe('incidentRows', () => {
  it('describes a resolved outage', () => {
    assert.equal(
      plainSpaces(incidentRows([makeOutage()], [])),
      '<li class="incident"><div><a href="https://github.com/SubTeach-LLC/status/issues/7">Sign-in &amp; app is down</a>' +
        '<p class="incident-detail">Nov 27, 6:10 AM PST &middot; Down for 22 minutes</p>' +
        '<p class="incident-utc">Nov 27, 2:10 PM UTC</p></div>' +
        '<span class="badge" data-tone="ok">Resolved</span></li>',
    );
  });

  it('leaves out the UTC line for a viewer already on UTC', (t) => {
    useTimeZone(t, 'UTC');

    const html = incidentRows([makeOutage()], [makeMaintenanceEvent({ phase: 'done' })]);

    assert.deepEqual(contentsOfClass(html, 'incident-utc'), []);
  });

  it('says an open outage is being worked on', () => {
    const html = incidentRows([makeOutage({ closed_at: null })], []);

    assert.deepEqual(contentsOfClass(html, 'incident-detail'), [
      'Nov 27, 6:10 AM PST &middot; We&rsquo;re working on it',
    ]);
  });

  it('badges an open outage "Ongoing"', () => {
    const html = incidentRows([makeOutage({ closed_at: null })], []);

    assert.deepEqual(contentsOfClass(html, 'badge'), ['Ongoing']);
  });

  const durations = [
    ['20 seconds', '2026-11-27T14:10:20Z', 'Down for 1 minute'],
    ['22 minutes 29 seconds', '2026-11-27T14:32:29Z', 'Down for 22 minutes'],
    ['22 minutes 31 seconds', '2026-11-27T14:32:31Z', 'Down for 23 minutes'],
    ['3 hours 10 minutes', '2026-11-27T17:20:00Z', 'Down for 3 hrs 10 min'],
  ];
  for (const [length, closedAt, expected] of durations) {
    it(`rounds an outage of ${length} to "${expected}"`, () => {
      const html = incidentRows([makeOutage({ closed_at: closedAt })], []);

      assert.deepEqual(contentsOfClass(html, 'incident-detail'), [`Nov 27, 6:10 AM PST &middot; ${expected}`]);
    });
  }

  it('drops the emoji Upptime puts before a slow-service title', () => {
    const html = incidentRows([makeOutage({ title: '⚠️ Website has degraded performance' })], []);

    assert.deepEqual(contentsOf(html, 'a'), ['Website has degraded performance']);
  });

  it('keeps a title that starts with a number', () => {
    const html = incidentRows([makeOutage({ title: '2FA codes are delayed' })], []);

    assert.deepEqual(contentsOf(html, 'a'), ['2FA codes are delayed']);
  });

  it('keeps punctuation at the start of a title', () => {
    const html = incidentRows([makeOutage({ title: '(Partial) Sign-in & app is down' })], []);

    assert.deepEqual(contentsOf(html, 'a'), ['(Partial) Sign-in &amp; app is down']);
  });

  it('escapes markup in a title', () => {
    const html = incidentRows([makeOutage({ title: '🛑 <img src=x onerror=alert(1)> is down' })], []);

    assert.deepEqual(contentsOf(html, 'a'), ['&lt;img src=x onerror=alert(1)&gt; is down']);
  });

  it('links nowhere for a URL outside GitHub', () => {
    const html = incidentRows([makeOutage({ html_url: 'javascript:alert(1)' })], []);

    assert.deepEqual(hrefs(html), ['#']);
  });

  it('lists outages and finished maintenance newest first', () => {
    const outages = [
      makeOutage({ title: '🛑 Website is down', created_at: '2026-11-03T19:10:00Z', closed_at: null }),
      makeOutage({ created_at: '2026-12-08T14:10:00Z', closed_at: null }),
    ];
    const events = [makeMaintenanceEvent({ phase: 'done' })];

    const html = incidentRows(outages, events);

    assert.deepEqual(contentsOfClass(html, 'badge'), ['Ongoing', 'Completed', 'Ongoing']);
  });

  it('shows the five most recent', () => {
    const outages = [3, 9, 1, 14, 7, 20, 11].map((day) =>
      makeOutage({ created_at: `2026-11-${String(day).padStart(2, '0')}T14:10:00Z`, closed_at: null }),
    );

    const html = incidentRows(outages, []);

    assert.deepEqual(
      contentsOfClass(html, 'incident-detail').map((detail) => detail.split(',')[0]),
      ['Nov 20', 'Nov 14', 'Nov 11', 'Nov 9', 'Nov 7'],
    );
  });

  it('describes finished maintenance', () => {
    assert.equal(
      plainSpaces(incidentRows([], [makeMaintenanceEvent({ phase: 'done' })])),
      '<li class="incident"><div><span class="incident-title">Planned maintenance</span>' +
        '<p class="incident-detail">Sun, Dec 6, 2:00 – 4:00 AM PST</p>' +
        '<p class="incident-utc">Sun, Dec 6, 10:00 AM – 12:00 PM UTC</p></div>' +
        '<span class="badge" data-tone="info">Completed</span></li>',
    );
  });

  for (const phase of ['upcoming', 'active', 'cancelled']) {
    it(`leaves out ${phase} maintenance`, () => {
      const html = incidentRows([makeOutage()], [makeMaintenanceEvent({ phase })]);

      assert.deepEqual(contentsOfClass(html, 'badge'), ['Resolved']);
    });
  }

  it('ends maintenance when its issue closed, if that was early', () => {
    const event = makeMaintenanceEvent({ phase: 'done', closedAt: new Date('2026-12-06T11:00:00Z') });

    assert.deepEqual(contentsOfClass(incidentRows([], [event]), 'incident-detail'), ['Sun, Dec 6, 2:00 – 3:00 AM PST']);
  });

  it('keeps the planned end when the issue closed after it', () => {
    const event = makeMaintenanceEvent({ phase: 'done', closedAt: new Date('2026-12-06T12:04:00Z') });

    assert.deepEqual(contentsOfClass(incidentRows([], [event]), 'incident-detail'), ['Sun, Dec 6, 2:00 – 4:00 AM PST']);
  });

  it('keeps a maintenance issue’s title and link off the list', () => {
    const html = incidentRows([], [makeMaintenanceEvent({ title: 'Move to Neon Postgres 17', phase: 'done' })]);

    assert.deepEqual([/Neon/.test(html), hrefs(html)], [false, []]);
  });

  it('reports perfect attendance when nothing has happened', () => {
    assert.equal(
      incidentRows([], [makeMaintenanceEvent({ phase: 'upcoming' })]),
      '<li class="empty"><strong>Perfect attendance.</strong> No incidents have been reported.</li>',
    );
  });

  it('says incidents couldn’t be loaded when the outage list is missing', () => {
    assert.equal(
      incidentRows(null, [makeMaintenanceEvent({ phase: 'done' })]),
      '<li class="empty">Incidents couldn&rsquo;t be loaded right now. The status above is still up to date.</li>',
    );
  });
});
