const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cheerio = require('cheerio');

// Use the real serving helper with a completed compilation's filesystem view.
function loadInjector(files) {
  const filename = path.join(__dirname, '../CI/serve.js');
  const module = { exports: {} };
  const realRequire = require('node:module').createRequire(filename);
  const source = fs.readFileSync(filename, 'utf8');
  vm.runInNewContext(source, { module, exports: module.exports, __dirname: path.dirname(filename), process, console, require: name => {
    if (name === 'fs') return { ...fs, existsSync: file => file.includes('/dist/pack/') ? files.has(path.basename(file)) : fs.existsSync(file) };
    return realRequire(name);
  } }, { filename });
  return module.exports.injectEntryScriptsIfNeeded;
}
const names = ['css', 'modules_a', 'modules_b', 'core', 'common', 'vendors', 'globals', 'index-d3b0e33010160e4fddc61638a43a8c7f'];
const files = new Set(names.map(name => `${name}.dev.js`));
const stale = '<html><body><div id="app"></div><script>window.customConfig = true;</script><script src="/dist/pack/common.dev.js"></script><script src="/dist/pack/css.dev.js"></script></body></html>';
function scriptSources(html) { const $ = cheerio.load(html); return $('script[src]').map((i, n) => $(n).attr('src')).get(); }

test('a partial startup HTML gets all dependencies and its application entry after compilation', () => {
  const inject = loadInjector(files);
  const html = inject('/files/index.html', stale);
  assert.deepEqual(scriptSources(html), names.map(name => `/dist/pack/${name}.dev.js`));
  assert.match(html, /window.customConfig = true/);
  assert.equal(inject('/files/index.html', html), html);
});

test('a raw webpack placeholder becomes a complete runnable page without duplicate scripts', () => {
  const inject = loadInjector(files);
  const html = inject('/files/index.html', '<html><body><script src="webpack[index]?src/router/"></script></body></html>');
  assert.deepEqual(scriptSources(html), names.map(name => `/dist/pack/${name}.dev.js`));
});

test('unrelated pages and uncompiled entries are not rewritten with an incomplete dependency list', () => {
  assert.equal(loadInjector(files)('/unrelated.html', stale), stale);
  assert.equal(loadInjector(new Set(['common.dev.js']))('/files/index.html', stale), stale);
});

test('production HTML in shared build folder is replaced instead of running both runtimes', () => {
  const html = '<html><body><script src="/src/common/mdjs/freestyle.js"></script>' + names.map(name => `<script src="/dist/pack/${name}.abcdef1234.entry.js"></script>`).join('') + '</body></html>';
  const repaired = loadInjector(files)('/files/index.html', html);
  assert.deepEqual(scriptSources(repaired), ['/src/common/mdjs/freestyle.js', ...names.map(name => `/dist/pack/${name}.dev.js`)]);
});

test('an entry without all shared dependencies does not receive an incomplete runtime', () => {
 const incomplete=new Set(files);incomplete.delete('globals.dev.js');
 assert.equal(loadInjector(incomplete)('/files/index.html',stale),stale);
});

test('static error pages without a webpack template remain serveable instead of throwing into 404', () => {
  const html = fs.readFileSync(path.join(__dirname, '../staticfiles/html/403.html'), 'utf8');
  assert.equal(loadInjector(files)('/files/staticfiles/html/403.html', html), html);
});
