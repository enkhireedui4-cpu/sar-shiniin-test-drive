import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

export function page({ site, endpoint }) {
  return read('index.html')
    .replace('<link rel="stylesheet" href="style.css">', () => `<style>${read('style.css').replace(/\s*\n\s*/g, '')}</style>`)
    .replace('<script src="app.js"></script>', () => `<script>${read('app.js')}</script>`)
    .replaceAll('%SITE_URL%', site)
    .replaceAll('%ENDPOINT%', endpoint);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { endpoint } = JSON.parse(read('config.json'));
  const site = process.env.URL;
  if (!site) throw new Error('URL is missing, e.g. URL=https://example.mn');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
    throw new Error('config.json needs the Apps Script address ending in /exec');
  }
  const dist = new URL('../dist/', import.meta.url);
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist);
  cpSync(new URL('../assets', import.meta.url), new URL('assets', dist), { recursive: true });
  writeFileSync(new URL('index.html', dist), page({ site: site.replace(/\/$/, ''), endpoint }));
}
