const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const win = require('jsdom').jsdom('<div id="root"></div>', { url: 'https://a.example/app/a/s/p' }).defaultView;
global.window = win; global.document = win.document; global.location = win.location;
global.navigator = { userAgent: 'node' }; global._l = v => v;
const channel = global.MessageChannel; global.MessageChannel = undefined;
const React = require('react'); const ReactDOM = require('react-dom'); const { act } = require('react-dom/test-utils');
global.MessageChannel = channel;
function compile(file, mocks = {}) {
  const filename = path.resolve(file); const old = Module._load;
  try {
    Module._load = function(name, ...args) { return Object.hasOwn(mocks, name) ? mocks[name] : old.call(this, name, ...args); };
    const mod = new Module(filename, module); mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
    return mod.exports;
  } finally { Module._load = old; }
}
const links = compile('src/pages/Statistics/share/chartShareLinks.js');
const pending = []; const api = {};
for (const method of ['getEntityShare', 'editEntityShareStatus']) api[method] = args => new Promise((resolve, reject) => pending.push({ method, args, resolve, reject }));
const Dialog = compile('src/pages/Statistics/share/ChartShareDialog.jsx', {
  'ming-ui': { Modal: p => React.createElement('section', null, p.children) },
  'src/api/appManagement': api, 'copy-to-clipboard': () => true, './chartShareLinks': links,
}).default;
const root = document.getElementById('root');
const flush = () => new Promise(resolve => setImmediate(resolve));
function render(id = 'r') { act(() => ReactDOM.render(React.createElement(Dialog, { isCharge: true, params: { appId: 'a', sourceId: id, pageId: 'p' }, onClose() {} }), root)); }
test('default off; failed enable remains off; overlapping clicks do not duplicate writes', async () => {
  render(); assert.equal(pending.length, 1); assert.ok(root.textContent.includes('内部'));
  assert.ok(root.querySelector('input[aria-label="内部图表链接"]').value.includes('/embed/chart/a/r'));
  await act(async () => { pending.shift().resolve({ status: 0, canManage: true }); await flush(); });
  const button = root.querySelector('[data-action="toggle-public"]');
  act(() => { button.click(); button.click(); }); assert.equal(pending.length, 1);
  await act(async () => { pending.shift().reject(new Error('403')); await flush(); });
  assert.equal(pending[0].method, 'getEntityShare');
  await act(async () => { pending.shift().resolve({ status: 0, canManage: true }); await flush(); });
  assert.ok(root.textContent.includes('开启公开分享')); assert.equal(root.querySelector('[aria-label="公开图表链接"]'), null);
  act(() => root.querySelector('[data-action="toggle-public"]').click());
  await act(async () => { pending.shift().resolve({ flag: true, appEntityShare: { status: 1, canManage: true, url: '/public/chart/new' } }); await flush(); });
  assert.equal(root.querySelector('[aria-label="公开图表链接"]').value, 'https://a.example/public/chart/new');
  act(() => ReactDOM.unmountComponentAtNode(root));
});
test('metadata failure preserves internal sharing; stale chart/unmount responses are ignored', async () => {
  render('old'); const old = pending.shift(); render('new'); const latest = pending.shift();
  await act(async () => { old.resolve({ status: 1, canManage: true, url: '/public/chart/old' }); latest.reject(new Error('network')); await flush(); });
  assert.equal(root.querySelector('[aria-label="公开图表链接"]'), null);
  assert.ok(root.querySelector('[aria-label="内部图表链接"]').value.includes('/new'));
  assert.ok(root.textContent.includes('加载失败'));
  render('closed'); const closed = pending.shift(); act(() => ReactDOM.unmountComponentAtNode(root));
  await act(async () => { closed.resolve({ status: 1, canManage: true, url: '/public/chart/closed' }); await flush(); });
});
test('lost enable response reconciles committed state and unknown writes never look disabled', async () => {
  render('uncertain');
  await act(async () => { pending.shift().resolve({ status: 0, canManage: true }); await flush(); });
  act(() => { root.querySelector('[data-action="toggle-public"]').click(); });
  await act(async () => { pending.shift().reject(new Error('response lost after commit')); await flush(); });
  assert.ok(root.textContent.includes('状态待确认'));
  assert.ok(root.querySelector('[data-action="toggle-public"]').disabled);
  assert.equal(pending[0].method, 'getEntityShare');
  await act(async () => { pending.shift().resolve({ status: 1, canManage: true, url: '/public/chart/committed' }); await flush(); });
  assert.equal(root.querySelector('[aria-label="公开图表链接"]').value, 'https://a.example/public/chart/committed');
  act(() => { root.querySelector('[data-action="toggle-public"]').click(); });
  await act(async () => { pending.shift().reject(new Error('timeout')); await flush(); });
  await act(async () => { pending.shift().reject(new Error('readback unavailable')); await flush(); });
  assert.ok(root.textContent.includes('状态待确认'));
  assert.ok(root.querySelector('[data-action="refresh-share"]'));
  act(() => { ReactDOM.unmountComponentAtNode(root); });
});
test.after(() => win.close());
