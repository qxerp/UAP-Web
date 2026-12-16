// Loopback-only QA stage. No production host, credentials, uploads or writes.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const ejs = require('ejs');
const cheerio = require('cheerio');
const dir = path.resolve(process.argv[2]);
const entries = JSON.parse(fs.readFileSync(path.join(dir, 'entrypoints.json')));
const port = Number(process.argv[3]);
if (!Number.isInteger(port) || port < 33010 || port > 33999) throw Error('Expected a dedicated QA port: 33010-33999');
const pack = '/dist/single/pack/';
const localApi = { main: '/api/', workflow: '/workflow_api', report: '/report_api', integration: '/integration_api' };
const $ = cheerio.load(ejs.render(fs.readFileSync(path.join(__dirname,'../src/html-templates/mobile.html'),'utf8'),
  { apiServer: JSON.stringify(localApi), publicPath: pack }));
const mobile = Object.keys(entries).find(k => k.startsWith('mobile-'));
const assets = ['css','vendors','globals',mobile].flatMap(k => entries[k].assets.map(a=>a.name));
$('script[src^="webpack"]').replaceWith(assets.filter(n=>n.endsWith('.js')).map(n=>`<script src="${pack}${n}"></script>`).join(''));
$('head').append(assets.filter(n=>n.endsWith('.css')).map(n=>`<link rel="stylesheet" href="${pack}${n}">`).join(''));
const html = $.html();
const encoded = new Map();
function prepare(name) {
  const file = path.join(dir,'pack',name);
  if (!fs.existsSync(file)) return;
  const bytes = fs.readFileSync(file);
  encoded.set(name, { bytes, gzip:gzipSync(bytes) });
}
// Avoid attributing the QA server's one-time compression CPU cost to a cold client.
for (const name of assets.concat(JSON.parse(fs.readFileSync(path.join(dir,'route-assets.json'))).map(a=>a.name))) {
  if (!/^[\w.-]+\.(css|js)$/.test(name)) throw Error('Unexpected startup asset');
  prepare(name);
}
const types = { js:'text/javascript', css:'text/css', svg:'image/svg+xml', png:'image/png', ttf:'font/ttf', woff2:'font/woff2', woff:'font/woff' };
const readApi = /^(?:\/api\/(?:Global\/GetGlobalMeta|homeApp\/(?:getApp|checkApp)|appManagement\/getAppLangDetail)|\/workflow_api\/instance\/getTodoListFilter)$/i;
const readStatic = /^\/staticfiles\/(?:lang\/[\w-]+\/mdTranslation\.js|js\/static-page-i18n\.js)$/;
const httpServer = http.createServer(async (req, res) => {
  const host = 'localhost:' + port;
  const deny = status => { res.writeHead(status); res.end(); };
  if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) return deny(403);
  const url = new URL(req.url, 'http://' + host);
  const p = url.pathname;
  if (req.method === 'GET' && /^\/mobile\/app\/[\w-]+$/.test(p)) {
    res.writeHead(200, { 'Content-Type':'text/html; charset=UTF-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'none'" });
    return res.end(html);
  }
  const name = p.slice(pack.length);
  if (req.method === 'GET' && p.startsWith(pack) && /^(?:static\/)?[\w.-]+\.(js|css|svg|woff2?|ttf|png)$/.test(name)) {
    if (!encoded.has(name)) prepare(name);
    const item = encoded.get(name);
    if (!item) return deny(404);
    const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    const data = zip ? item.gzip : item.bytes;
    res.writeHead(200, { 'Content-Type':types[name.split('.').pop()], 'Cache-Control':'public, max-age=31536000, immutable',
      'Vary':'Accept-Encoding', 'Content-Length':data.length, ...(zip ? {'Content-Encoding':'gzip'} : {}) });
    console.log('pack', name, data.length);
    return res.end(data);
  }
  if (!(req.method === 'POST' && readApi.test(p)) && !(req.method === 'GET' && readStatic.test(p))) return deny(404);
  try {
    const headers = {};
    for (const key of ['authorization','accountid','cookie','content-type','x-requested-with']) {
      if (req.headers[key]) headers[key] = req.headers[key];
    }
    const upstream = await fetch('http://127.0.0.1:30002' + p + url.search, {
      method:req.method, headers, redirect:'error', signal:AbortSignal.timeout(10000),
      ...(req.method === 'POST' ? { body:req, duplex:'half' } : {})
    });
    res.writeHead(upstream.status, { 'Content-Type':upstream.headers.get('content-type') || 'application/octet-stream',
      'Cache-Control':readApi.test(p) ? 'no-store' : (upstream.headers.get('cache-control') || 'no-cache') });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (_) { if (!res.headersSent) deny(502); else res.destroy(); }
});
httpServer.listen(port,'127.0.0.1',()=>console.log('Local mobile QA: http://localhost:' + port));
