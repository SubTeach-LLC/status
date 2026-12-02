import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  escapeHtml,
  formatDay,
  formatList,
  formatMinutes,
  formatMoment,
  formatWindow,
} from '../../../page/js/format.js';
import { plainSpaces } from '../../html.js';
import { useTimeZone } from '../../time-zone.js';

describe('escapeHtml', () => {
  it('escapes characters that would start markup or end an attribute', () => {
    assert.equal(
      escapeHtml(`<b class="note">Jo's & Sam's</b>`),
      '&lt;b class=&quot;note&quot;&gt;Jo&#39;s &amp; Sam&#39;s&lt;/b&gt;',
    );
  });

  it('leaves plain text as it is', () => {
    assert.equal(escapeHtml('Database upgrade'), 'Database upgrade');
  });

  it('turns numbers into text', () => {
    assert.equal(escapeHtml(503), '503');
  });
});

describe('formatDay', () => {
  it('formats a day key as its date', () => {
    assert.equal(formatDay('2026-11-20'), 'Nov 20, 2026');
  });

  it('keeps the same date for a viewer already into the next day', (t) => {
    useTimeZone(t, 'Pacific/Kiritimati');

    assert.equal(formatDay('2026-11-20'), 'Nov 20, 2026');
  });
});

describe('formatMoment', () => {
  it('formats a moment in the local time zone', () => {
    assert.equal(plainSpaces(formatMoment(new Date('2026-11-27T14:10:00Z'))), 'Nov 27, 6:10 AM PST');
  });

  it('formats a moment in UTC when asked', () => {
    assert.equal(plainSpaces(formatMoment(new Date('2026-11-27T14:10:00Z'), 'UTC')), 'Nov 27, 2:10 PM UTC');
  });

  it('follows the viewer’s time zone', (t) => {
    useTimeZone(t, 'America/New_York');

    assert.equal(plainSpaces(formatMoment(new Date('2026-11-27T14:10:00Z'))), 'Nov 27, 9:10 AM EST');
  });
});

describe('formatWindow', () => {
  it('formats a same-day window with the date once', () => {
    const window = formatWindow(new Date('2026-12-06T10:00:00Z'), new Date('2026-12-06T12:00:00Z'));

    assert.equal(plainSpaces(window), 'Sun, Dec 6, 2:00 – 4:00 AM PST');
  });

  it('formats a window that crosses midnight with both dates', () => {
    const window = formatWindow(new Date('2026-12-06T07:00:00Z'), new Date('2026-12-06T09:30:00Z'));

    assert.equal(plainSpaces(window), 'Sat, Dec 5, 11:00 PM PST – Sun, Dec 6, 1:30 AM PST');
  });

  it('formats a window in UTC when asked', () => {
    const window = formatWindow(new Date('2026-12-06T10:00:00Z'), new Date('2026-12-06T12:00:00Z'), 'UTC');

    assert.equal(plainSpaces(window), 'Sun, Dec 6, 10:00 AM – 12:00 PM UTC');
  });
});

describe('formatMinutes', () => {
  const cases = [
    [1, '1 minute'],
    [45, '45 minutes'],
    [59, '59 minutes'],
    [60, '1 hr'],
    [61, '1 hr 1 min'],
    [120, '2 hrs'],
    [190, '3 hrs 10 min'],
  ];
  for (const [minutes, expected] of cases) {
    it(`formats ${minutes} as "${expected}"`, () => {
      assert.equal(formatMinutes(minutes), expected);
    });
  }
});

describe('formatList', () => {
  const cases = [
    [['Website'], 'Website'],
    [['Website', 'Sign-in & app'], 'Website and Sign-in & app'],
    [['Website', 'Sign-in & app', 'Email'], 'Website, Sign-in & app, and Email'],
  ];
  for (const [items, expected] of cases) {
    it(`joins ${items.length} item${items.length === 1 ? '' : 's'} as "${expected}"`, () => {
      assert.equal(formatList(items), expected);
    });
  }
});
