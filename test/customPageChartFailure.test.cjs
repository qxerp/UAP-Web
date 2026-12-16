const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const window = require('jsdom').jsdom('<div id="root"></div>', { url: 'https://public.example/app/a/s/page' }).defaultView;
global.window = window;
global.document = window.document;
global.location = window.location;
global.navigator = { userAgent: 'node' };
global._l = value => value;
global._ = require('lodash');
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;
const channel = global.MessageChannel;
global.MessageChannel = undefined;
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
global.MessageChannel = channel;

function compile(relative, mocks = {}) {
  const filename = path.resolve(__dirname, relative);
  const original = Module._load;
  try {
    Module._load = function(name, ...args) {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      return original.call(this, name, ...args);
    };
    const mod = new Module(filename, module);
    mod.filename = filename;
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    let source = fs.readFileSync(filename, 'utf8');
    mod._compile(esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code, filename);
    return mod.exports;
  } finally {
    Module._load = original;
  }
}

const requestHelpers = compile('../src/pages/Statistics/Card/request.js');
const status = compile('../src/pages/Statistics/components/ChartStatus/index.js', {
  'ming-ui': { Icon: () => null }, './loading.svg': 'loading.svg',
});

test('custom-page cards preserve server errors instead of invoking global 403 navigation', () => {
  assert.equal(requestHelpers.buildCardRequestOptions({ sourceType: 1 }).preserveServerError, true);
  assert.equal(requestHelpers.shouldHandleCardLoadError(1), true);
  assert.deepEqual(requestHelpers.buildCardRequestOptions({ sourceType: 1, shareAuthor: 'share-token' }).headersConfig, { share: 'share-token' });
  assert.equal(requestHelpers.shouldHandleCardLoadError(0), false);
});

test('custom-page error options do not leak into subsequent ordinary chart API calls', () => {
  const base = compile('../src/pages/Statistics/api/base.js').default;
  base.server = () => '/report_api';
  const calls = [];
  global.$ = { extend: Object.assign, api: (controller, action, args, options) => {
    calls.push({ ...options });
  } };
  const api = compile('../src/pages/Statistics/api/report.js', { './base': { default: base, controllerName: 'Worksheet', __esModule: true } }).default;
  api.getData({}, requestHelpers.buildCardRequestOptions({ sourceType: 1 }));
  api.getData({}, requestHelpers.buildCardRequestOptions({ sourceType: 0 }));
  api.refreshData({}, requestHelpers.buildCardRequestOptions({ sourceType: 1 }));
  api.refreshData({}, requestHelpers.buildCardRequestOptions({ sourceType: 2 }));
  assert.equal(calls[0].preserveServerError, true);
  assert.notEqual(calls[1].preserveServerError, true);
  assert.notEqual(calls[1].silent, true);
  assert.equal(calls[2].preserveServerError, true);
  assert.notEqual(calls[3].preserveServerError, true);
  assert.notEqual(calls[3].silent, true);
  delete global.$;
});

test('a rejected custom-page chart leaves its sibling visible, clears stale values and can retry', t => {
  const pending = [];
  const api = { getData(args, options) {
    const item = { args, options, state: () => 'pending', then(fn) { this.resolve = fn; return this; }, fail(fn) { this.onReject = fn; return this; }, reject(error) { if (this.onReject) this.onReject(error); } };
    pending.push(item);
    return item;
  } };
  const passthrough = props => React.createElement(React.Fragment, null, props.children);
  const Card = compile('../src/pages/Statistics/Card/Card.jsx', {
    'antd': { Tooltip: passthrough }, 'ming-ui': { Icon: () => null },
    '../ChartDialog': () => null, './MoreOverlay': () => null,
    'src/api/login': {}, '../api/report': api,
    'src/ming-ui/components/ErrorWrapper': passthrough,
    'react-redux': { Provider: passthrough }, 'src/redux/configureStore': { configureStore: () => ({}) },
    '../common': { fillValueMap: value => value },
    '../Charts/common': { reportTypes: { BarChart: 1, NumberChart: 2, CountryLayer: 9 } },
    '../components/ChartStatus': status, 'src/pages/worksheet/constants/enum': { VIEW_DISPLAY_TYPE: {} },
    './request': requestHelpers,
    '../Charts': {
      1: props => React.createElement('div', { className: 'chart-values' }, props.reportData.name),
      2: () => React.createElement('div', { className: 'chart-values' }, '0'),
    },
    'src/util': { browserIsMobile: () => false }, 'src/router/navigateTo': { fillUrl: value => value }, './Card.less': {},
  }).default;
  const root = document.getElementById('root');
  t.after(() => { act(() => { ReactDOM.unmountComponentAtNode(root); }); window.close(); });
  const first = React.createRef();
  const props = { sourceType: 1, needTimingRefresh: false, customPageConfig: {}, needRefresh: true };
  act(() => { ReactDOM.render(React.createElement('div', null,
    React.createElement(Card, { ...props, report: { id: 'first', name: 'Refund' }, $cardRef: first }),
    React.createElement(Card, { ...props, report: { id: 'second', name: 'Categories' } }),
  ), root); });
  const data = name => ({ name, status: 1, reportType: 1, map: [{}], contrastMap: [], contrast: [], displaySetup: {} });
  act(() => { pending[0].resolve(data('Old refund')); pending[1].resolve(data('Categories')); });
  assert.match(root.textContent, /Old refund/);
  act(() => { root.querySelector('.statisticsCard-first .freshDataIconWrap').dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  act(() => pending[2].reject({ httpStatus: 403, errorCode: '403' }));
  assert.equal(first.current.state.loading, false, '403 must settle loading');
  assert.doesNotMatch(root.textContent, /Old refund/, 'failed refresh must not keep stale chart values');
  assert.match(root.textContent, /Categories/, 'a sibling chart must not disappear');
  assert.match(root.textContent, /图表配置及访问权限/);
  assert.equal(window.location.pathname, '/app/a/s/page');
  const retry = root.querySelector('.statisticsCard-first button');
  assert.ok(retry, 'the failed chart must expose a real retry control');
  assert.match(retry.textContent, /重试/);
  act(() => { retry.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
  act(() => pending[3].resolve(data('Recovered refund')));
  assert.match(root.textContent, /Recovered refund/);
  assert.doesNotMatch(root.textContent, /图表配置及访问权限/);

});
