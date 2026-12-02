import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { attributesOf } from '../html.js';

const SITE = 'https://status.mysubteach.com/';

const read = (path) => readFileSync(new URL(`../../page/${path}`, import.meta.url));
const text = (path) => read(path).toString();
const html = text('index.html');
const meta = (key) => attributesOf(html, 'meta').find((tag) => tag.name === key || tag.property === key)?.content;
const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];

describe('index.html', () => {
  it('points its canonical URL at the live site', () => {
    const canonical = attributesOf(html, 'link').find((tag) => tag.rel === 'canonical');

    assert.equal(canonical.href, SITE);
  });

  it('shares the canonical URL', () => {
    assert.equal(meta('og:url'), SITE);
  });

  it('lets search engines index it', () => {
    assert.equal(meta('robots'), 'index, follow, max-image-preview:large');
  });

  it('gives its structured data the canonical URL', () => {
    const ownNodes = graph.filter((node) => node['@id'].startsWith(SITE));

    assert.deepEqual(
      ownNodes.map((node) => node.url),
      [SITE, SITE],
    );
  });

  it('names the site "SubTeach Status" for search results', () => {
    const website = graph.find((node) => node['@type'] === 'WebSite');

    assert.equal(website.name, 'SubTeach Status');
  });

  it('shares an image the size its tags say', () => {
    const png = read(meta('og:image').replace(SITE, ''));

    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      [Number(meta('og:image:width')), Number(meta('og:image:height'))],
    );
  });

  it('keeps only the live parts out of search snippets', () => {
    const elements = ['div', 'section'].flatMap((tag) => attributesOf(html, tag));
    const hidden = elements.filter((element) => 'data-nosnippet' in element);

    assert.deepEqual(
      hidden.map((element) => element['aria-labelledby'] ?? element.id),
      ['overall', 'maintenance-title', 'history-title', 'incidents-title'],
    );
  });
});

describe('sitemap.xml', () => {
  it('lists only the canonical URL', () => {
    const urls = [...text('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

    assert.deepEqual(urls, [SITE]);
  });
});

describe('robots.txt', () => {
  const robots = text('robots.txt');

  it('points crawlers at the sitemap', () => {
    assert.equal(robots.match(/^Sitemap: (.+)$/m)[1], `${SITE}sitemap.xml`);
  });

  it('blocks nothing', () => {
    assert.deepEqual(
      robots.split('\n').filter((line) => /^Disallow:\s*\S/.test(line)),
      [],
    );
  });
});
