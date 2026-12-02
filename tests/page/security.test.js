import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { attributesOf } from '../html.js';

const read = (path) => readFileSync(new URL(`../../page/${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const policyTag = attributesOf(html, 'meta').find((tag) => tag['http-equiv'] === 'Content-Security-Policy');
const policy = Object.fromEntries(
  policyTag.content.split(';').map((directive) => {
    const [name, ...sources] = directive.trim().split(/\s+/);
    return [name, sources];
  }),
);

describe('Content-Security-Policy', () => {
  it('blocks anything it doesn’t list', () => {
    assert.deepEqual(policy['default-src'], ["'none'"]);
  });

  it('runs only the page’s own script files', () => {
    assert.deepEqual(policy['script-src'], ["'self'"]);
  });

  it('allows exactly the hosts data.js fetches from', () => {
    const hosts = [...new Set(read('js/data.js').match(/https:\/\/[\w.-]+/g))];

    assert.deepEqual(policy['connect-src'].toSorted(), hosts.toSorted());
  });

  it('is set before the page loads anything', () => {
    const before = html.slice(0, html.indexOf('http-equiv="Content-Security-Policy"'));

    assert.equal(before.match(/<(link|script)\b/g), null);
  });
});
