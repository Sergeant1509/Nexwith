import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../build.mjs';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
const publicPaths = ['/', '/products', '/restaurant-management', '/careers'];
const page = path => read((path === '/' ? 'index' : path.slice(1)) + '.html');
const origin = 'https://nexwith.in';

test('XML contains each indexable page once and robots points to it', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls, publicPaths.map(path => origin + path));
  const rules = read('robots.txt');
  assert.match(rules, /^User-agent: \*\nAllow: \/\n/);
  assert.ok(rules.includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.ok(page('/robots').includes('<code>' + rules + '</code>'));
});

test('metadata and structured data agree across each page and its section copies', () => {
  const titles = new Set();
  const descriptions = new Set();
  const shortcuts = new Set();
  for (const path of publicPaths) {
    const html = page(path);
    const url = origin + path;
    assert.ok(html.includes('<link rel="canonical" href="' + url + '">'));
    assert.ok(html.includes('<meta property="og:url" content="' + url + '">'));
    assert.doesNotMatch(html, /nexwith\.vercel\.app|noindex/i);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
    descriptions.add(html.match(/<meta name="description" content="([^"]+)"/)[1]);
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    const graph = json['@graph'];
    assert.equal(graph.find(o => o['@type'] === 'Organization').logo, origin + '/favicon.png');
    assert.equal(graph.find(o => o['@type'] === 'Organization').url, origin + '/');
    assert.equal(graph.find(o => o['@id'] === url + '#page').url, url);
    if (path !== '/') {
      assert.equal(graph.find(o => o['@type'] === 'BreadcrumbList').itemListElement.at(-1).item, url);
    }
    for (const [, route] of html.matchAll(/data-route="([^"]+)"/g)) {
      shortcuts.add(route);
      assert.equal(page(route), html);
    }
  }
  assert.equal(titles.size, publicPaths.length);
  assert.equal(descriptions.size, publicPaths.length);
  const links = [...page('/sitemap').matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(new Set(links), shortcuts);
});

test('utility pages have no incoming site links and stay out of the index', () => {
  for (const path of [...publicPaths, '/admin', '/404', '/robots', '/sitemap']) {
    const html = page(path);
    assert.doesNotMatch(html, /<a [^>]*href="(?:https:\/\/nexwith\.in)?\/(?:404|sitemap|robots)\b/i);
    if (!publicPaths.includes(path)) assert.match(html, /name="robots" content="noindex/);
  }
  assert.match(page('/404'), /href="\/">[\s\S]*Back to home/);
  assert.doesNotMatch(page('/404'), /(?:href|src)="(?![\/#])/);
});

test('every template uses the same square brand image and visible name', () => {
  for (const path of [...publicPaths, '/404', '/robots', '/sitemap', '/admin']) {
    const html = page(path);
    assert.match(html, /href="\/brand\.css/);
    assert.match(html, /rel="icon" href="\/favicon.png" type="image\/png" sizes="192x192"/);
    assert.match(html, /class="nexwith-brand"><img src="\/favicon.png" width="192" height="192" alt="">Nexwith<\/span>/);
    assert.doesNotMatch(html, /nexwith-logo\.png/);
  }
});
