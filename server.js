const fs = require('fs');
const http = require('http');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  if (cleanPath === '/' || cleanPath === '/index.html') {
    sendFile(res, path.join(ROOT, 'index.html'));
    return;
  }

  const allowedPrefix = ['/css/', '/js/', '/icons/'].some((p) => cleanPath.startsWith(p));
  if (allowedPrefix) {
    const resolved = path.resolve(ROOT, '.' + cleanPath);
    if (resolved.startsWith(ROOT + path.sep)) {
      fs.stat(resolved, (err, stat) => {
        if (!err && stat.isFile()) {
          sendFile(res, resolved);
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
        }
      });
      return;
    }
  }

  sendFile(res, path.join(ROOT, 'index.html'));
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`HANGMAN server running at http://${HOST}:${PORT}`);
  });
}

module.exports = server;
