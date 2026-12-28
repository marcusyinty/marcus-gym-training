// Serves a built site like Vercel does. `folder` can be swapped for a newer build, and the server can be stopped
// (no signal) and started again on the same port.
import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export const serve = async (folder) => {
  // `stale` holds pages that are answered once with something old, as a network that is still catching up does
  const site = { folder, url: '', asked: [], stale: new Map() };
  let server;
  const answer = (request, response) => {
    const { pathname } = new URL(request.url, 'http://site');
    site.asked.push(pathname);
    if (site.stale.has(pathname)) {
      response.writeHead(200, { 'content-type': TYPES['.html'] }).end(site.stale.get(pathname));
      site.stale.delete(pathname);
      return;
    }
    const file = path.join(site.folder, pathname === '/' ? 'index.html' : pathname);
    if (!file.startsWith(site.folder) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' });
    createReadStream(file).pipe(response);
  };
  const listen = (port) =>
    new Promise((resolve) => {
      server = http.createServer(answer).listen(port, '127.0.0.1', resolve);
    });
  await listen(0);
  const { port } = server.address();
  site.url = `http://127.0.0.1:${port}/`;
  site.stop = () =>
    new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  site.start = () => listen(port);
  return site;
};
