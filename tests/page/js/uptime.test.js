import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dayKey, lastDays, rateDays, uptimePercent } from '../../../page/js/uptime.js';

describe('dayKey', () => {
  it('keys a moment by its UTC day, not the local one', () => {
    assert.equal(dayKey(new Date('2026-11-20T23:30:00-08:00')), '2026-11-21');
  });
});

describe('lastDays', () => {
  it('lists the last days oldest first, ending today', () => {
    assert.deepEqual(lastDays(3, new Date('2026-12-02T10:00:00Z')), ['2026-11-30', '2026-12-01', '2026-12-02']);
  });

  it('crosses into the previous year', () => {
    assert.deepEqual(lastDays(2, new Date('2026-01-01T05:00:00Z')), ['2025-12-31', '2026-01-01']);
  });
});

describe('rateDays', () => {
  const cases = [
    [0, 'ok', 'No downtime'],
    [1, 'minor', 'Minor outage: down 1 minute'],
    [15, 'minor', 'Minor outage: down 15 minutes'],
    [16, 'partial', 'Partial outage: down 16 minutes'],
    [60, 'partial', 'Partial outage: down 1 hr'],
    [61, 'major', 'Major outage: down 1 hr 1 min'],
  ];
  for (const [minutes, level, label] of cases) {
    it(`rates ${minutes} minutes down as ${level}`, () => {
      const [day] = rateDays(['2026-11-20'], { '2026-11-20': minutes });

      assert.deepEqual(day, { key: '2026-11-20', minutes, tracked: true, level, label });
    });
  }

  it('rates a day with no downtime entry as no downtime', () => {
    const [day] = rateDays(['2026-11-20'], {});

    assert.equal(day.label, 'No downtime');
  });

  it('marks days before monitoring began as not monitored', () => {
    const [day] = rateDays(['2026-11-29'], { '2026-11-29': 30 }, '2026-11-30');

    assert.deepEqual(day, { key: '2026-11-29', minutes: 0, tracked: false, level: 'none', label: 'Not monitored yet' });
  });

  it('tracks the day monitoring began', () => {
    const [day] = rateDays(['2026-11-30'], { '2026-11-30': 30 }, '2026-11-30');

    assert.equal(day.label, 'Partial outage: down 30 minutes');
  });

  it('tracks every day when the first check is unknown', () => {
    const days = rateDays(['2026-11-29', '2026-11-30'], {});

    assert.deepEqual(
      days.map((day) => day.tracked),
      [true, true],
    );
  });
});

describe('uptimePercent', () => {
  const ninetyDays = lastDays(90, new Date('2026-12-01T12:00:00Z'));

  it('shows 100% with no downtime', () => {
    assert.equal(uptimePercent(rateDays(ninetyDays, {})), '100%');
  });

  it('shows two decimals with downtime', () => {
    const days = rateDays(['2026-11-30', '2026-12-01'], { '2026-12-01': 144 });

    assert.equal(uptimePercent(days), '95.00%');
  });

  it('rounds up to 100% below 0.005% downtime', () => {
    const days = rateDays(ninetyDays, { '2026-11-20': 6 });

    assert.equal(uptimePercent(days), '100%');
  });

  it('shows 99.99% from 0.005% downtime', () => {
    const days = rateDays(ninetyDays, { '2026-11-20': 7 });

    assert.equal(uptimePercent(days), '99.99%');
  });

  it('leaves days before monitoring out of the average', () => {
    const days = rateDays(['2026-11-29', '2026-11-30', '2026-12-01'], { '2026-12-01': 144 }, '2026-11-30');

    assert.equal(uptimePercent(days), '95.00%');
  });

  it('shows a dash before the first check', () => {
    const days = rateDays(['2026-11-29', '2026-11-30'], {}, '2026-12-01');

    assert.equal(uptimePercent(days), '—');
  });
});
