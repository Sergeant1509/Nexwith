// Publish only the files used by the website, never the rules, tests or development files.
import { mkdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { addSearchData, sitemap } from './seo.mjs';

const publicPages = ['index.html', 'products.html', 'restaurant-management.html', 'careers.html'];
const templates = [...publicPages, 'admin.html', '404.html', 'sitemap.html', 'robots.html'];
const files = [
  'products.css', 'careers.css', 'utility.css', 'robots.txt',
  'brand.css', 'styles.css', 'admin.css', 'script.js', 'restaurant.js', 'work-with-us.js',
  'admin.js', 'application-fields.mjs', 'export-tools.mjs',
  'nexwith-logo.png', 'nexwith-symbol.svg', 'icon.png',
  'favicon.ico', 'favicon.svg', 'favicon.png', 'apple-touch-icon.png',
  'assets/studio.woff', 'assets/studio-bold.woff', 'assets/editorial.woff',
  'assets/inter-LICENSE.txt', 'assets/playfair-display-LICENSE.txt', 'assets/nexwith-glass.webp',
  'assets/nirnay.webp', 'assets/bharatforge.webp', 'assets/restaurant.webp', 'assets/jaiswal-medical-store.webp'
];
await rm('dist', {recursive: true, force: true});
await mkdir('dist/assets', {recursive: true});
await Promise.all(files.map(name => copyFile(name, 'dist/' + name)));

// Hosting serves these .html files at extensionless paths, including on reload.
const pages = new Map();
const canonicalPaths = [];
for (const file of templates) {
  let html = await readFile(file, 'utf8');
  const base = file === 'index.html' ? '/' : '/' + file.slice(0, -5);
  if (publicPages.includes(file)) {
    canonicalPaths.push(base);
    html = addSearchData(base, html);
  }
  if (file === 'robots.html') {
    const rules = await readFile('robots.txt', 'utf8');
    html = html.replace('<!-- robots.txt -->', () => rules.replaceAll('&', '&amp;').replaceAll('<', '&lt;'));
  }
  await writeFile('dist/' + file, html);
  pages.set(base, html);
}
await writeFile('dist/sitemap.xml', sitemap(canonicalPaths));
const paths = new Set(pages.keys());
for (const [base, html] of pages) {
  for (const [, route] of html.matchAll(/ data-route="([^"]+)"/g)) {
    if (route === base) continue;
    const prefix = base === '/' ? '/' : base + '/';
    if (!route.startsWith(prefix) || !/^[a-z0-9-]+$/.test(route.slice(prefix.length)) || paths.has(route)) {
      throw new Error('Invalid or duplicate section path: ' + route);
    }
    paths.add(route);
    const output = 'dist' + route + '.html';
    await mkdir(dirname(output), {recursive: true});
    await copyFile('dist' + (base === '/' ? '/index' : base) + '.html', output);
  }
}
for (const [base, html] of pages) {
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    if (href.startsWith('#') || (href.startsWith('/') && !paths.has(href.split('?')[0]))) {
      throw new Error('Broken internal link on ' + base + ': ' + href);
    }
  }
}
