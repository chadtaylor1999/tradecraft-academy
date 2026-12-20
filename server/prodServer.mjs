// Standalone production server serving dist/ + /api/* on port 5173
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest } from './marketProxy.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST_DIR = join(ROOT, 'dist');
const PORT = Number(process.env.PORT ?? 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = http.createServer(async (req, res) => {
  try {
    const rawUrl = req.url ?? '/';
    if (rawUrl.startsWith('/api/')) {
      await handleApiRequest(req, res);
      return;
    }

    const urlPath = new URL(rawUrl, `http://localhost:${PORT}`).pathname;
    const safeRel = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = join(DIST_DIR, safeRel === '/' || safeRel === '\\' ? 'index.html' : safeRel);

    let fileExists = false;
    try {
      const info = await stat(filePath);
      if (info.isFile()) fileExists = true;
    } catch {
      fileExists = false;
    }

    if (!fileExists) {
      filePath = join(DIST_DIR, 'index.html');
    }

    const data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] ?? 'application/octet-stream');
    res.end(data);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(err instanceof Error ? err.message : 'Internal Server Error');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`TradeCraft Academy running at http://localhost:${PORT}`);
});
