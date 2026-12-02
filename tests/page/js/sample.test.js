import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { maintenanceEvents } from '../../../page/js/maintenance.js';
import { sampleStatus } from '../../../page/js/sample.js';

const freeze = (t) => t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T20:00:00Z') });

describe('sampleStatus', () => {
  it('shows both services up for a plain preview', () => {
    const { sites } = sampleStatus('');

    assert.deepEqual(
      sites.map((site) => site.status),
      ['up', 'up'],
    );
  });

  it('schedules maintenance for later in a plain preview', (t) => {
    freeze(t);

    const events = maintenanceEvents(sampleStatus('').maintenance);

    assert.deepEqual(
      events.map((event) => event.phase),
      ['upcoming', 'done'],
    );
  });

  it('shows the website slow for ?sample=slow', () => {
    const { sites } = sampleStatus('slow');

    assert.deepEqual(
      sites.map((site) => site.status),
      ['degraded', 'up'],
    );
  });

  it('shows the app down for ?sample=down', () => {
    const { sites } = sampleStatus('down');

    assert.deepEqual(
      sites.map((site) => site.status),
      ['up', 'down'],
    );
  });

  it('leads with an ongoing outage for ?sample=down', () => {
    const { outages } = sampleStatus('down');

    assert.equal(outages[0].closed_at, null);
  });

  it('puts the app in active maintenance for ?sample=maintenance', (t) => {
    freeze(t);
    const { sites, maintenance } = sampleStatus('maintenance');

    const events = maintenanceEvents(maintenance);

    assert.deepEqual([sites[1].status, events[0].phase, events[0].expectedDown], ['down', 'active', ['app']]);
  });

  it('starts monitoring nine days ago for ?sample=new', (t) => {
    freeze(t);

    const { sites } = sampleStatus('new');

    assert.deepEqual(
      sites.map((site) => site.startTime),
      ['2026-11-22T15:00:00Z', '2026-11-22T15:00:00Z'],
    );
  });

  it('has no incidents for ?sample=new', () => {
    const { outages, maintenance } = sampleStatus('new');

    assert.deepEqual([outages, maintenance], [[], []]);
  });

  it('leaves out both issue lists for ?sample=limited', () => {
    const { outages, maintenance } = sampleStatus('limited');

    assert.deepEqual([outages, maintenance], [null, null]);
  });

  it('still shows uptime for ?sample=limited', () => {
    const { sites } = sampleStatus('limited');

    assert.deepEqual(
      sites.map((site) => site.status),
      ['up', 'up'],
    );
  });
});
