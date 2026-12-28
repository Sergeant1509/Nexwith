// Publish only the files used by the website, never the rules, tests or development files.
import { mkdir, copyFile, readFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
const files = [
  'index.html', 'products.html', 'products.css', 'careers.html', 'careers.css', 'restaurant-management.html', 'admin.html',
  'styles.css', 'admin.css', 'script.js', 'restaurant.js', 'work-with-us.js',
  'admin.js', 'application-fields.mjs', 'export-tools.mjs',
  'nexwith-logo.png', 'nexwith-symbol.svg', 'icon.png',
  'assets/studio.woff', 'assets/studio-bold.woff', 'assets/editorial.woff',
  'assets/inter-LICENSE.txt', 'assets/playfair-display-LICENSE.txt', 'assets/nexwith-glass.webp',
  'assets/nirnay.webp', 'assets/bharatforge.webp', 'assets/restaurant.webp', 'assets/jaiswal-medical-store.webp'
];
await rm('dist', {recursive: true, force: true});
await mkdir('dist/assets', {recursive: true});
await Promise.all(files.map(name => copyFile(name, 'dist/' + name)));

// Hosting serves these .html files at extensionless paths, including on reload.
const pages = new Map();
for (const file of files.filter(name => name.endsWith('.html'))) {
  const html = await readFile(file, 'utf8');
  const base = file === 'index.html' ? '/' : '/' + file.slice(0, -5);
  pages.set(base, html);
}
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
