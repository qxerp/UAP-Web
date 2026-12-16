const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const path = require('node:path'); const Module = require('node:module'); const esbuild = require('esbuild');
const win = require('jsdom').jsdom('<div id="root"></div>', { url: 'https://a.example/embed/chart/a/r' }).defaultView;
global.window = win; global.document = win.document; global.location = win.location; global.navigator = { userAgent: 'node' }; global._l = v => v;
const channel = global.MessageChannel; global.MessageChannel = undefined;
const React = require('react'); const ReactDOM = require('react-dom'); const { act } = require('react-dom/test-utils'); global.MessageChannel = channel;
let resize; const requests = []; let lastChart; let mounts = 0;
const api = {};
for (const action of ['getPublicChartData', 'getEmbeddedChartData']) api[action] = args => new Promise((resolve, reject) => requests.push({ action, args, resolve, reject }));
const filename = path.resolve('src/pages/Statistics/StandaloneChart/index.jsx'); const old = Module._load;
let View;
try {
  const mocks = { '../api/report': api, '../Charts': { 1: props => { React.useEffect(() => { mounts += 1; }, []); lastChart = props; return React.createElement('div', { className: 'rendered-chart' }, props.reportData.name); } },
    './runtime': { loadChartRuntime: () => Promise.resolve() },
    '../common': { fillValueMap: value => value }, './resize': { observeChartSize(el, fn) { resize = fn; return () => {}; } }, './index.less': {} };
  Module._load = function(name, ...args) { return Object.hasOwn(mocks, name) ? mocks[name] : old.call(this, name, ...args); };
  const mod = new Module(filename, module); mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename); View = mod.exports.default;
} finally { Module._load = old; }
const root = document.getElementById('root'); const flush = () => new Promise(resolve => setImmediate(resolve));
function render(id, mode = 'internal') { act(() => { ReactDOM.render(React.createElement(View, { mode, identity: mode === 'public' ? { shareId: id } : { appId: 'a', reportId: id, pageId: 'p' } }), root); }); }
test('standalone exclusively loads its dedicated endpoint; no shell or raw-data interactions', async () => {
  render('r'); act(() => resize({ width: 320, height: 280 }));
  assert.equal(requests[0].action, 'getEmbeddedChartData');
  await act(async () => { requests.shift().resolve({ name: 'Chart', reportType: 1, status: 1, map: [], displaySetup: { showTitle: true, showLegend: true } }); await flush(); });
  assert.equal(root.querySelectorAll('.rendered-chart').length, 1); assert.equal(root.querySelector('.customPageHeader'), null);
  assert.equal(lastChart.isViewOriginalData, false); assert.ok(root.querySelector('.standaloneChartPlot').style.height.includes('238'));
  const before = mounts;
  act(() => resize({ width: 600, height: 400 })); assert.equal(root.querySelector('.standaloneChartPlot').style.height, '358px');
  assert.equal(mounts, before + 1, 'fixed-size chart families must be recreated at the new dimensions');
  assert.ok(root.querySelector('.statisticsCard-r'));
});
test('revoked public share stays local, retries and ignores prior identity response', async () => {
  render('old', 'public'); const stale = requests.shift(); render('new', 'public'); const current = requests.shift();
  await act(async () => { stale.resolve({ name: 'Wrong', reportType: 1 }); current.reject(new Error('403')); await flush(); });
  assert.ok(!root.textContent.includes('Wrong')); assert.ok(root.textContent.includes('无法加载图表')); assert.equal(location.pathname, '/embed/chart/a/r');
  act(() => root.querySelector('button').click()); assert.equal(requests[0].args.shareId, 'new');
  await act(async () => { requests.shift().resolve({ name: 'Recovered', reportType: 1, displaySetup: {} }); await flush(); });
  assert.ok(root.textContent.includes('Recovered')); act(() => { ReactDOM.unmountComponentAtNode(root); });
});
test.after(() => win.close());
