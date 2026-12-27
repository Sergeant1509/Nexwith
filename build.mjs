// Publish only the files used by the website, never the rules, tests or development files.
import { mkdir, copyFile, rm } from 'node:fs/promises';
const files = [
  'index.html', 'products.html', 'products.css', 'careers.html', 'restaurant-management.html', 'admin.html',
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
