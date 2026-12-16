const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const vm = require('node:vm');
const mod = { exports: {} };
vm.runInNewContext(esbuild.transformSync(fs.readFileSync('src/pages/Statistics/share/chartShareLinks.js', 'utf8'), { format: 'cjs' }).code, { module: mod, exports: mod.exports, URL, encodeURIComponent, _l: () => 'Chart "preview"' });
const { buildChartEmbedUrl, buildChartIframeCode, parseChartIdentity, publicChartUrl } = mod.exports;
test('chart links preserve deployment path, encode identities and exclude page filters', () => {
  assert.equal(buildChartEmbedUrl({ origin: 'https://a.example', appId: 'a/b', reportId: 'r ?&', pageId: 'p#' }), 'https://a.example/embed/chart/a%2Fb/r%20%3F%26?pageId=p%23');
  const url = buildChartEmbedUrl({ origin: 'https://a.example', subPath: '/nocode/', appId: 'a', reportId: 'r', pageId: 'p' });
  assert.equal(url, 'https://a.example/nocode/embed/chart/a/r?pageId=p');
  assert.equal(parseChartIdentity(new URL(url)).reportId, 'r');
  assert.equal(parseChartIdentity(new URL(url)).pageId, 'p');
  assert.equal(parseChartIdentity(new URL('https://a.example/public/chart/token')).shareId, 'token');
  assert.equal(publicChartUrl('/public/chart/new', 'https://a.example', '/nocode'), 'https://a.example/nocode/public/chart/new');
  assert.throws(() => publicChartUrl('https://evil.example/public/chart/x', 'https://a.example', ''));
});
test('iframe code escapes attributes and sets explicit responsive dimensions', () => {
  const code = buildChartIframeCode('https://a.example/?a="&b=<x>');
  assert.ok(code.includes('width="100%" height="480"'));
  assert.ok(code.includes('&quot;&amp;b=&lt;x&gt;'));
  assert.ok(code.includes('border:0'));
  assert.ok(code.includes('title="Chart &quot;preview&quot;"'));
  assert.ok(!code.includes('allow-same-origin'));
});
