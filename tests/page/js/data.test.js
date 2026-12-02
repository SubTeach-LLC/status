import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadStatus } from '../../../page/js/data.js';
import { makeMaintenanceIssue, makeOutage } from '../../factories.js';

const RAW = 'https://raw.githubusercontent.com/SubTeach-LLC/status/main';
const issuesUrl = (label) =>
  `https://api.github.com/repos/SubTeach-LLC/status/issues?state=all&labels=${label}&per_page=10`;

const SUMMARY = [
  { name: 'Website', url: 'https://mysubteach.com', slug: 'website', status: 'up', dailyMinutesDown: {} },
  {
    name: 'Sign-in & app',
    url: 'https://mysubteach.com/api/ping',
    slug: 'app',
    status: 'up',
    dailyMinutesDown: { '2026-11-30': 4 },
  },
];

const history = (startTime) =>
  `url: https://mysubteach.com\nstatus: up\ncode: 200\nresponseTime: 71\nlastUpdated: 2026-12-01T21:05:00Z\nstartTime: ${startTime}\ngenerator: Upptime <https://github.com/upptime/upptime>\n`;

const json = (body) => () => Response.json(body);
const text = (body) => () => new Response(body);
const status = (code) => () => new Response('', { status: code });
const offline = () => {
  throw new TypeError('Failed to fetch');
};

/** Answers the page's requests from `routes`, keyed by URL; anything else is a 404. */
function serve(t, overrides = {}) {
  const routes = {
    [`${RAW}/history/summary.json`]: json(SUMMARY),
    [`${RAW}/history/website.yml`]: text(history('2026-11-30T23:44:12Z')),
    [`${RAW}/history/app.yml`]: text(history('2026-11-30T23:44:15Z')),
    [issuesUrl('status')]: json([makeOutage()]),
    [issuesUrl('maintenance')]: json([makeMaintenanceIssue()]),
    ...overrides,
  };
  t.mock.method(globalThis, 'fetch', async (url) => (routes[url] ?? status(404))());
}

describe('loadStatus', () => {
  it('adds when Upptime first checked each service', async (t) => {
    serve(t);

    const { sites } = await loadStatus();

    assert.deepEqual(sites, [
      { ...SUMMARY[0], startTime: '2026-11-30T23:44:12Z' },
      { ...SUMMARY[1], startTime: '2026-11-30T23:44:15Z' },
    ]);
  });

  it('leaves the first check unknown when the history file is missing', async (t) => {
    serve(t, { [`${RAW}/history/app.yml`]: status(404) });

    const { sites } = await loadStatus();

    assert.deepEqual(
      sites.map((site) => site.startTime),
      ['2026-11-30T23:44:12Z', null],
    );
  });

  it('leaves the first check unknown when the history file can’t be fetched', async (t) => {
    serve(t, { [`${RAW}/history/app.yml`]: offline });

    const { sites } = await loadStatus();

    assert.deepEqual(
      sites.map((site) => site.startTime),
      ['2026-11-30T23:44:12Z', null],
    );
  });

  it('fails when summary.json returns an error', async (t) => {
    serve(t, { [`${RAW}/history/summary.json`]: status(503) });

    await assert.rejects(loadStatus(), { message: 'summary.json: 503' });
  });

  it('fails when summary.json can’t be fetched', async (t) => {
    serve(t, { [`${RAW}/history/summary.json`]: offline });

    await assert.rejects(loadStatus(), { name: 'TypeError', message: 'Failed to fetch' });
  });

  it('loads the outage issues', async (t) => {
    serve(t);

    const { outages } = await loadStatus();

    assert.deepEqual(outages, [makeOutage()]);
  });

  it('loads the maintenance issues', async (t) => {
    serve(t);

    const { maintenance } = await loadStatus();

    assert.deepEqual(maintenance, [makeMaintenanceIssue()]);
  });

  it('drops pull requests from the issue lists', async (t) => {
    const pullRequest = makeOutage({
      number: 9,
      title: 'Update the maintenance template',
      pull_request: { url: 'https://api.github.com/repos/SubTeach-LLC/status/pulls/9' },
    });
    serve(t, { [issuesUrl('status')]: json([pullRequest, makeOutage()]) });

    const { outages } = await loadStatus();

    assert.deepEqual(outages, [makeOutage()]);
  });

  it('returns an empty outage list when there have been no outages', async (t) => {
    serve(t, { [issuesUrl('status')]: json([]) });

    const { outages } = await loadStatus();

    assert.deepEqual(outages, []);
  });

  it('returns no outage list when GitHub refuses the request', async (t) => {
    serve(t, { [issuesUrl('status')]: status(403) });

    const { outages } = await loadStatus();

    assert.equal(outages, null);
  });

  it('returns no maintenance list when the request can’t be made', async (t) => {
    serve(t, { [issuesUrl('maintenance')]: offline });

    const { maintenance } = await loadStatus();

    assert.equal(maintenance, null);
  });

  it('still loads uptime when GitHub refuses the issue requests', async (t) => {
    serve(t, { [issuesUrl('status')]: status(403), [issuesUrl('maintenance')]: status(403) });

    const { sites } = await loadStatus();

    assert.deepEqual(
      sites.map((site) => site.slug),
      ['website', 'app'],
    );
  });
});
