/**
 * Zero-dependency local HTTP preview server (`npm run preview`)
 * lets anyone test all 7 pixel cats & 5 cursor toys directly in a browser!
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 4173;
const SRC_ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.cur': 'application/octet-stream',
  '.ani': 'application/octet-stream'
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  let relPath = cleanUrl === '/' ? '/renderer/settings.html' : cleanUrl;
  // Support relative paths from /renderer/settings.html like /shared/breeds.js
  if (relPath === '/settings.css' || relPath === '/settings.js') {
    relPath = '/renderer' + relPath;
  }

  const absPath = path.normalize(path.join(SRC_ROOT, relPath));
  if (!absPath.startsWith(SRC_ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(absPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found: ' + relPath);
      return;
    }
    const ext = path.extname(absPath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`NekoCursor Web Preview running at http://127.0.0.1:${PORT}`);
});
