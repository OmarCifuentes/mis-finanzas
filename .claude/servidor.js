// Servidor local de la app para la vista previa de Claude: sirve la carpeta del repositorio, sin caché.
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), puerto = Number(process.argv[2] || 5173);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(raiz, path.normalize(p));
  if (!f.startsWith(raiz) || f.includes(path.sep + '.git') || f.includes(path.sep + '.claude')) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end('404'); }
    r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    r.end(d);
  });
}).listen(puerto, '127.0.0.1', () => console.log('http://localhost:' + puerto));
