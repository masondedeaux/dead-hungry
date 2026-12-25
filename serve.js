// Tiny static server: node serve.js, then open http://localhost:4173 (opening index.html directly also works)
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, r) => {
  const f = path.join(__dirname, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[/\\]$/, 'index.html'));
  if (!f.startsWith(__dirname) || !types[path.extname(f)]) { r.writeHead(404); return r.end(); }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[path.extname(f)], 'Cache-Control': 'no-store' }); r.end(e ? '' : d); });
}).listen(4173, '127.0.0.1');
