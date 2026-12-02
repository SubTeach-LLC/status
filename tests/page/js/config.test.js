import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

import { DESCRIPTIONS } from '../../../page/js/config.js';

describe('DESCRIPTIONS', () => {
  it('describes every service in .upptimerc.yml, and nothing else', async () => {
    const upptime = await readFile(new URL('../../../.upptimerc.yml', import.meta.url), 'utf8');
    const slugs = [...upptime.matchAll(/^\s*slug:\s*(\S+)\s*$/gm)].map((match) => match[1]);

    assert.deepEqual(Object.keys(DESCRIPTIONS).sort(), slugs.sort());
  });
});
