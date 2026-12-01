import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const buildDirectory = resolve('build');
const entry = resolve(buildDirectory, 'index.html');

await copyFile(entry, resolve(buildDirectory, '404.html'));

// Pages has no SPA rewrite rule, so each calendar route needs its own entry file.
for (let day = 1; day <= 24; day += 1) {
  const directory = resolve(buildDirectory, 'day', String(day));
  await mkdir(directory, { recursive: true });
  await copyFile(entry, resolve(directory, 'index.html'));
}

console.log('Prepared GitHub Pages: 24 day routes and a 404 fallback.');
