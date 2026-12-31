import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { extname } from 'node:path';
import { createBackend } from '../tests/sheet.mjs';
import { page } from './build.mjs';

const port = Number(process.env.PORT || 5180);
const types = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const backend = createBackend();

http.createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, `http://localhost:${port}`);
  const send = (type, body) => response.setHeader('Content-Type', type).end(body);

  if (pathname === '/') return send('text/html; charset=utf-8', page({ site: `http://localhost:${port}`, endpoint: '/register' }));
  if (pathname === '/rows') return send('application/json; charset=utf-8', JSON.stringify(backend.state.rows, null, 2));
  if (pathname === '/mode') {
    backend.state.mode = searchParams.get('m');
    return send('text/plain', backend.state.mode);
  }
  if (pathname === '/register') {
    let body = '';
    for await (const chunk of request) body += chunk;
    return send('application/json; charset=utf-8', JSON.stringify(request.method === 'POST' ? backend.post(body) : { ok: true }));
  }
  if (/^\/assets\/[\w.-]+$/.test(pathname)) {
    const file = await readFile(new URL(`..${pathname}`, import.meta.url)).catch(() => null);
    if (file) return send(types[extname(pathname)], file);
  }
  response.writeHead(404).end();
}).listen(port, () => console.log(`http://localhost:${port}`));
