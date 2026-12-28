import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';

const DIST = join(import.meta.dirname, '../dist');

const CONTENT_TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
};

/** Serves the built app, and can pretend that a new version was published. */
export async function startVersionedServer() {
  let version = 1;
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    void respond(pathname).then(({ status, type, body }) => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' }).end(body);
    });
  });

  async function respond(pathname: string) {
    if (pathname.startsWith('/api/')) return { status: 503, type: 'text/plain', body: '' };
    const file = extname(pathname) === '' ? 'index.html' : pathname;
    const type = CONTENT_TYPES[extname(file)] ?? 'application/octet-stream';
    try {
      const body = await readFile(join(DIST, file));
      // Any different byte is a new version for the browser.
      return file === '/sw.js'
        ? { status: 200, type, body: `${body.toString()}\n// ${String(version)}` }
        : { status: 200, type, body };
    } catch {
      return { status: 404, type: 'text/plain', body: '' };
    }
  }

  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  return {
    url: `http://localhost:${String((server.address() as AddressInfo).port)}`,
    publishNewVersion: () => {
      version += 1;
    },
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
