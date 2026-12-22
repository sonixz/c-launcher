// Prepares _site/ for GitHub Pages: the committed page, as is, and the share image.
import { cp, mkdir, rm } from 'node:fs/promises';
import { OUTPUT } from './build.mjs';

const root = new URL('../', import.meta.url);
const site = new URL('_site/', root);

await rm(site, { recursive: true, force: true });
await mkdir(site);
await cp(OUTPUT, new URL('index.html', site));
await cp(new URL('assets/social.png', root), new URL('social.png', site));
console.log('_site/ is ready.');
