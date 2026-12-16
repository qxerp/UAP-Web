const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const cheerio = require('cheerio');
const fs = require('node:fs');
const minify = require('html-minifier').minify;
const { adaptDeploymentHTML } = require('../CI/deploymentAssetPaths');

test('entry assets are loaded under the browser prefix before application scripts', () => {
  const html = `<html><head><link rel="icon" href="/favicon.png"><link rel="stylesheet" href="/dist/pack/main.css"></head><body>
    <script>var __webpack_public_path__ = '/dist/pack/';</script>
    <script src="/dist/pack/globals.js"></script><script src="/nocode/dist/pack/vendors.js"></script>
    <script src="https://cdn.example.com/pack/index.js"></script>
    <script src="/staticfiles/js/static-page-i18n.js"></script></body></html>`;
  for (const [pathname, prefix] of [['/dashboard', ''], ['/nocode/dashboard', '/nocode'], ['/x-nocode/dashboard', '/x-nocode'], ['/x-nocode-extra/dashboard', '']]) {
    const $ = cheerio.load(minify(adaptDeploymentHTML(html), { collapseWhitespace: true, minifyJS: { unused: 'keep_assign' } }));
    const assets = [];
    const window = { location: { pathname } };
    const document = { write: value => assets.push(value) };
    const ctx = vm.createContext({ window, location: window.location, document });
    $('script').each((_, node) => {
      if ($(node).attr('src')) assets.push($.html(node));
      else vm.runInContext($(node).html(), ctx);
    });
    assert.equal(window.subPath, prefix);
    assert.equal(ctx.__webpack_public_path__, prefix + '/dist/pack/');
    assert.ok(assets.some(value => value.includes(`src="${prefix}/dist/pack/globals.js"`)));
    assert.ok(assets.some(value => value.includes(`src="${prefix}/dist/pack/vendors.js"`)));
    assert.ok(assets.some(value => value.includes(`src="${prefix}/staticfiles/js/static-page-i18n.js"`)));
    assert.ok(assets.some(value => value.includes(`href="${prefix}/dist/pack/main.css"`)));
    assert.ok(assets.some(value => value.includes('https://cdn.example.com/pack/index.js')));
  }
});

test('runtime asset helper leaves external and already-prefixed URLs intact', () => {
  const js = fs.readFileSync('src/util/deploymentAsset.js', 'utf8').replace('export default ', '');
  const ctx = vm.createContext({ window: { subPath: '/x-nocode' } });
  vm.runInContext(js, ctx);
  assert.equal(ctx.deploymentAssetPath('/staticfiles/a.png'), '/x-nocode/staticfiles/a.png');
  assert.equal(ctx.deploymentAssetPath('/x-nocode/staticfiles/a.png'), '/x-nocode/staticfiles/a.png');
  assert.equal(ctx.deploymentAssetPath('/nocode/staticfiles/a.png'), '/x-nocode/staticfiles/a.png');
  assert.equal(ctx.deploymentAssetPath('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png');
});
