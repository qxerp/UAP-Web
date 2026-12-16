const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const lodash = require('lodash');

function compile(relative, mocks = {}) {
  const filename = path.resolve(__dirname, relative);
  const original = Module._load;
  try {
    Module._load = function(name, ...args) {
      return Object.hasOwn(mocks, name) ? mocks[name] : original.call(this, name, ...args);
    };
    const mod = new Module(filename, module);
    mod.filename = filename;
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    let source = fs.readFileSync(filename, 'utf8');
    if (source.includes('@connect')) {
      source = require('babel-core').transform(source, { babelrc: false,
        presets: ['react', 'stage-2'], plugins: ['transform-decorators-legacy'],
      }).code;
    }
    mod._compile(esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code, filename);
    return mod.exports;
  } finally {
    Module._load = original;
  }
}

function harness(sheetVisible = false) {
  global.window = { location: { pathname: '/app/a/s/page' } };
  global.sessionStorage = { getItem: () => null };
  const pending = [];
  global.$ = { extend: Object.assign, api(controller, action, args, options) {
    const request = {
      action, args, options: { ...options }, state: () => 'pending',
      abort() { if (this.onFail) this.onFail(1); },
      then(fn) { this.onSuccess = fn; return this; },
      fail(fn) { this.onFail = fn; return this; },
      reject() {
        if (!this.options.preserveServerError) window.location.pathname = '/staticfiles/html/403.html';
        if (this.onFail) this.onFail({ httpStatus: 403, errorCode: '403', errorMessage: 'chart data unavailable' });
      },
      resolve(value) { this.onSuccess(value); },
    };
    pending.push(request);
    return request;
  } };
  const base = compile('../src/pages/Statistics/api/base.js').default;
  base.server = () => '/report_api';
  const api = compile('../src/pages/Statistics/api/reportConfig.js', {
    './base': { __esModule: true, default: base, controllerName: 'Worksheet' },
  }).default;
  const reportApi = compile('../src/pages/Statistics/api/report.js', {
    './base': { __esModule: true, default: base, controllerName: 'Worksheet' },
  }).default;
  const reducer = compile('../src/pages/Statistics/redux/reducers.js').default;
  let state = { ...reducer(undefined, {}),
    currentReport: { id: 'refund', name: '本季度退款统计', reportType: 4, filter: {}, yaxisList: [{ controlId: 'deleted' }] },
    reportData: { status: 1, valueMap: { old: 999 } },
    base: { settingVisible: true, sheetVisible, permissions: true, report: { id: 'refund' } },
  };
  const noop = {};
  const actions = compile('../src/pages/Statistics/redux/actions.js', {
    'src/api/worksheet': noop, '../api/reportConfig': api, '../api/report': reportApi,
    'src/pages/widgetConfig/config/widget': noop, 'statistics/Charts/common': { reportTypes: {} },
    'src/pages/worksheet/constants/enum': noop, 'worksheet/common/WorkSheetFilter/util': noop,
    'src/util': { getTranslateInfo: () => ({}) }, 'src/pages/worksheet/util': noop, 'src/router/navigateTo': noop,
    '../common': {
      getNewReport: s => lodash.cloneDeep(s.currentReport),
      fillValueMap: value => value,
      initConfigDetail: (id, config) => ({ currentReport: { ...config, id, filter: config.filter || {} }, axisControls: [] }),
      mergeReportData: () => ({}),
    },
  });
  const dispatch = action => {
    if (typeof action === 'function') return action(dispatch, () => ({ statistics: state }));
    state = reducer(state, action);
  };
  return { actions, api, pending, dispatch, state: () => state };
}

test('a rejected settings preview preserves editable fields, clears stale data and permits corrected preview', () => {
  const h = harness();
  h.dispatch(h.actions.getReportData());
  h.pending[0].reject();
  assert.equal(window.location.pathname, '/app/a/s/page', 'preview 403 must not leave the editor');
  assert.equal(h.state().loading, false);
  assert.equal(h.state().currentReport.yaxisList[0].controlId, 'deleted');
  assert.equal(h.state().reportData.valueMap, undefined);
  assert.equal(h.state().reportData.loadError, true);
  h.dispatch({ type: 'CHANGE_STATISTICS_CURRENT_REPORT', data: { ...h.state().currentReport, yaxisList: [{ controlId: 'valid' }] } });
  h.dispatch(h.actions.getReportData());
  h.pending[1].resolve({ status: 1, valueMap: { amount: 20 } });
  assert.equal(h.state().reportData.valueMap.amount, 20);
  assert.equal(h.state().reportData.loadError, undefined);
  assert.equal(h.state().currentReport.yaxisList[0].controlId, 'valid');
});

test('settings detail-table errors also stay local and do not leak options into management requests', () => {
  const h = harness(true);
  h.dispatch(h.actions.getReportData());
  assert.equal(h.pending.length, 2);
  h.pending[0].reject();
  h.pending[1].reject();
  assert.equal(window.location.pathname, '/app/a/s/page');
  assert.equal(h.state().tableData.loadError, true, 'table failure must not leave an empty loading sentinel');
  h.api.getReportConfigDetail({ reportId: 'ordinary' });
  assert.notEqual(h.pending[2].options.preserveServerError, true);
  assert.notEqual(h.pending[2].options.silent, true);
});

test('cancelled and stale preview callbacks cannot replace the latest corrected preview', () => {
  const h = harness(true);
  h.dispatch(h.actions.getReportData());
  h.dispatch(h.actions.getReportData());
  assert.equal(h.state().loading, true, 'queued numeric abort must not clear the new loading state');
  assert.equal(h.state().reportData.loadError, undefined);
  h.pending[2].resolve({ status: 1, valueMap: { amount: 20 } });
  h.pending[3].resolve({ status: 1, data: { data: [20] } });
  h.pending[0].reject();
  h.pending[1].reject();
  assert.equal(h.state().reportData.valueMap.amount, 20);
  assert.deepEqual(h.state().tableData.data.data, [20]);
});

test('the real detail pane renders a settled preview error rather than a spinner or no-records success', () => {
  const React = require('react');
  global._l = value => value;
  global.location = { href: 'http://localhost/app/a/s/page' };
  global.window = {};
  const status = compile('../src/pages/Statistics/components/ChartStatus/index.js', {
    'ming-ui': { Icon: () => null }, './loading.svg': 'loading.svg',
  });
  const Sheet = compile('../src/pages/Statistics/ChartDialog/Sheet.jsx', {
    '../Charts/common': { reportTypes: { NumberChart: 4, PivotTable: 8 } },
    '../components/ChartStatus': status,
    'ming-ui': { Icon: () => null, LoadDiv: () => React.createElement('div', null, 'SPINNER') },
    'antd': {}, '../Charts': {}, 'src/pages/worksheet/common/SingleView': () => null,
    'react-redux': { connect: () => component => component }, 'statistics/redux/actions': {},
  }).default;
  const sheet = new Sheet({ currentReport: { reportType: 1 }, tableData: { status: -1, loadError: true }, base: {} });
  const html = require('react-dom/server').renderToStaticMarkup(sheet.renderBody());
  assert.match(html, /图表暂时无法加载/);
  assert.doesNotMatch(html, /SPINNER|没有记录/);
});


test('switching an existing chart keeps the selected type when the server returns the saved type', () => {
  const h = harness();
  h.dispatch(h.actions.getReportConfigDetail({ reportId: 'refund', reportType: 1, appId: 'worksheet' }, () => {}));
  h.pending[0].resolve({ id: 'refund', reportType: 3, displaySetup: { showChartType: 1 }, filter: {} });
  assert.equal(h.state().currentReport.reportType, 1);
  assert.equal(h.state().currentReport.id, 'refund');
});


test('editor previews use the edited configuration instead of reloading the saved chart', () => {
  const h = harness();
  h.dispatch(h.actions.getReportData());
  const sent = JSON.parse(h.pending[0].args);
  assert.equal(sent.id, undefined);
  assert.equal(sent.reportId, undefined);
  assert.equal(h.state().currentReport.id, 'refund');
});

test('a missing record drill-down cache releases the detail loading state and keeps the statistics table', () => {
  const h = harness();
  global._l = value => value;
  const messages = [];
  global.alert = message => messages.push(message);
  h.dispatch(h.actions.changeBase({ match: { area: '420000' }, settingVisible: false, sheetVisible: true }));
  h.dispatch(h.actions.getReportSingleCacheId({ match: { area: '420000' }, isPersonal: false }));
  assert.equal(h.state().reportSingleCacheLoading, true);
  h.pending[0].resolve({ cacheId: '' });
  assert.equal(h.state().reportSingleCacheLoading, false);
  assert.equal(h.state().base.match, null);
  assert.equal(h.state().base.sheetVisible, true);
  assert.equal(messages.length, 1);
});
