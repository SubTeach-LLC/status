import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { overallBanner, overallStatus } from '../../../page/js/overall-status.js';
import { makeMaintenanceEvent, makeSite } from '../../factories.js';
import { contentsOfClass, plainSpaces } from '../../html.js';

const services = ({ website = 'up', app = 'up' } = {}) => [
  makeSite({ status: website }),
  makeSite({ name: 'Sign-in & app', slug: 'app', status: app }),
];
const title = (sites, events = []) => overallStatus(sites, events).title;

describe('overallStatus', () => {
  it('says everything’s working when every service is up', () => {
    assert.deepEqual(overallStatus(services(), []), {
      tone: 'ok',
      title: 'Everything’s working',
      detail: 'We check SubTeach every 5 minutes.',
    });
  });

  it('treats a service with no status as up', () => {
    assert.equal(title(services({ website: undefined })), 'Everything’s working');
  });

  it('names a service that’s down', () => {
    assert.deepEqual(overallStatus(services({ app: 'down' }), []), {
      tone: 'bad',
      title: 'Sign-in & app is down',
      detail: 'We’re working on it. If you need coverage today, call your school office.',
    });
  });

  it('names every service that’s down', () => {
    assert.equal(title(services({ website: 'down', app: 'down' })), 'Website and Sign-in & app are down');
  });

  it('names a slow service', () => {
    assert.deepEqual(overallStatus(services({ website: 'degraded' }), []), {
      tone: 'warn',
      title: 'Website is running slowly',
      detail: 'Everything still works, but it may take longer than usual.',
    });
  });

  it('names every slow service', () => {
    assert.equal(
      title(services({ website: 'degraded', app: 'degraded' })),
      'Website and Sign-in & app are running slowly',
    );
  });

  it('leads with an outage over a slow service', () => {
    assert.equal(title(services({ website: 'degraded', app: 'down' })), 'Sign-in & app is down');
  });

  it('explains a service that’s down during its maintenance', () => {
    const status = overallStatus(services({ app: 'down' }), [makeMaintenanceEvent({ phase: 'active' })]);

    assert.deepEqual(
      { ...status, detail: plainSpaces(status.detail) },
      {
        tone: 'info',
        title: 'Scheduled maintenance in progress',
        detail: 'Sign-in & app may be unavailable until Dec 6, 4:00 AM PST.',
      },
    );
  });

  it('shows maintenance in progress before anything goes down', () => {
    assert.equal(title(services(), [makeMaintenanceEvent({ phase: 'active' })]), 'Scheduled maintenance in progress');
  });

  it('leads with an outage the maintenance doesn’t cover', () => {
    const events = [makeMaintenanceEvent({ phase: 'active' })];

    assert.equal(title(services({ website: 'down', app: 'down' }), events), 'Website is down');
  });

  it('gives the latest end when maintenance windows overlap', () => {
    const events = [
      makeMaintenanceEvent({ phase: 'active' }),
      makeMaintenanceEvent({
        phase: 'active',
        expectedDown: [],
        expectedDegraded: ['website'],
        end: new Date('2026-12-06T13:30:00Z'),
      }),
    ];

    assert.equal(
      plainSpaces(overallStatus(services(), events).detail),
      'Website and Sign-in & app may be unavailable until Dec 6, 5:30 AM PST.',
    );
  });

  it('says SubTeach may be unavailable when the maintenance names no service it knows', () => {
    const events = [makeMaintenanceEvent({ phase: 'active', expectedDown: ['api'] })];

    assert.equal(
      plainSpaces(overallStatus(services(), events).detail),
      'SubTeach may be unavailable until Dec 6, 4:00 AM PST.',
    );
  });

  for (const phase of ['upcoming', 'done', 'cancelled']) {
    it(`ignores ${phase} maintenance`, () => {
      assert.equal(title(services(), [makeMaintenanceEvent({ phase })]), 'Everything’s working');
    });
  }
});

describe('overallBanner', () => {
  it('escapes markup in a service name', () => {
    const sites = [makeSite({ name: '<img src=x onerror=alert(1)>', status: 'down' })];

    const html = overallBanner(overallStatus(sites, []));

    assert.deepEqual(contentsOfClass(html, 'overall-title'), ['&lt;img src=x onerror=alert(1)&gt; is down']);
  });

  it('shows the detail under the title', () => {
    const html = overallBanner(overallStatus(services(), []));

    assert.deepEqual(contentsOfClass(html, 'overall-detail'), ['We check SubTeach every 5 minutes.']);
  });
});
