const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function globalErrors() {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/common/global.js'), 'utf8');
  const code = source.slice(source.indexOf('  function getErrorMessageByCode('), source.indexOf('  window.needSetClientId'));
  const redirects = [], notices = [];
  const context = { window: { subPath: '', location: { replace: url => redirects.push(url) }, alert: msg => notices.push(msg) },
    $: { browser: {}, Deferred: () => ({ reject: error => ({ error }) }) }, alert: msg => notices.push(msg) };
  vm.runInNewContext(code, context);
  return { ...context, redirects, notices };
}

test('ordinary permission 403 stays local and preserves server error metadata even when silent', () => {
  const h = globalErrors();
  const response = { code: '403', msg: 'worksheet permissions unavailable' };
  const result = h.alertError({ status: 403, responseText: JSON.stringify(response) }, 'error', { silent: true });
  assert.equal(h.redirects.length, 0);
  assert.equal(h.notices.length, 0);
  assert.equal(result.error.httpStatus, 403);
  assert.equal(result.error.errorCode, '403');
});

test('a feature entitlement denial is not a deployment license failure', () => {
  const h = globalErrors();
  h.alertError({ status: 403, responseText: JSON.stringify({ code: 'FEATURE_NOT_LICENSED', msg: 'feature disabled' }) }, 'error', { silent: true });
  assert.equal(h.redirects.length, 0);
});

test('an explicit deployment license failure still reaches the product authorization page', () => {
  const h = globalErrors();
  h.alertError({ status: 403, responseText: JSON.stringify({ code: 'LICENSE_EXPIRED' }) }, 'error', { silent: true });
  assert.deepEqual(h.redirects, ['/staticfiles/html/403.html']);
});

test('proxy HTML permission failures stay local and unsilenced failures still notify', () => {
  const h = globalErrors();
  const result = h.alertError({ status: 403, responseText: '<html>Forbidden</html>' }, 'error');
  assert.equal(h.redirects.length, 0);
  assert.equal(h.notices.length, 1);
  assert.equal(result.error.httpStatus, 403);
});

function compile(relative, mocks) {
  const filename = path.resolve(__dirname, relative);
  const original = Module._load;
  try {
    Module._load = function(name, ...args) { return Object.hasOwn(mocks, name) ? mocks[name] : original.call(this, name, ...args); };
    const source = require('babel-core').transform(fs.readFileSync(filename, 'utf8'), {
      babelrc: false, presets: ['react', 'stage-2'], plugins: ['transform-decorators-legacy', 'transform-es2015-modules-commonjs'],
    }).code;
    const mod = new Module(filename, module);
    mod.filename = filename;
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(source, filename);
    return mod.exports.default;
  } finally { Module._load = original; }
}

function componentHarness(kind, error) {
  global._l = value => value;
  global._ = require('lodash');
  global.md = { global: { Account: { accountId: 'ericlee', isPortal: false } } };
  global.window = { innerWidth: 1400 };
  const calls = [];
  const ajax = { getSwitchPermit: (args, options) => {
    calls.push(options);
    // $.api is a Deferred-compatible thenable, not necessarily a native Promise.
    return { then: (resolve, reject) => error ? reject(error) : resolve([{ type: 10, state: false }]) };
  } };
  const denied = compile('../src/pages/worksheet/common/recordInfo/recordAccessError.js', {});
  const Abnormal = compile('../src/pages/worksheet/common/recordInfo/RecordForm/Abnormal.jsx', {});
  const mocks = {
    './recordAccessError': denied, '../../common/recordInfo/recordAccessError': denied,
    './RecordForm/Abnormal': Abnormal, '../../common/recordInfo/RecordForm/Abnormal': Abnormal,
    'src/api/worksheet': ajax,
    'ming-ui': { Modal: ({ children }) => React.createElement('div', null, children), LoadDiv: () => 'loading' },
    'ming-ui/decorators/autoSize': x => x,
    'worksheet/components/StyledComps': { TextAbsoluteCenter: 'div' },
    '../../constants/enum': { RECORD_INFO_FROM: { WORKFLOW: 3 } },
    './RecordInfo': () => 'privileged record',
    'src/pages/workflow/api/instanceVersion': {},
    'react-router': { withRouter: x => x },
    'react-redux': { connect: () => x => x },
    'ming-ui/components/LoadDiv': () => 'loading',
    'src/api/homeApp': {}, 'src/router/navigateTo': { navigateTo: () => {} },
    '../../common/recordInfo/RecordInfoWrapper': () => 'privileged record',
    'src/components/FixedContent': () => null,
    'src/pages/worksheet/redux/actions/util': { canEditApp: () => false },
    './WorksheetRowLand.less': {},
  };
  const filename = kind === 'wrapper' ? '../src/pages/worksheet/common/recordInfo/RecordInfoWrapper.jsx' : '../src/pages/worksheet/pages/WorksheetRowLand/WorksheetRowLand.jsx';
  const Component = compile(filename, mocks);
  const props = { worksheetId: 'target', recordId: 'record', from: 2, visible: true, notDialog: true,
    match: { params: { appId: 'app', worksheetId: 'target', rowId: 'record' } }, appPkg: { id: 'app' } };
  const component = new Component(props);
  component.setState = (update, callback) => { component.state = { ...component.state, ...update }; if (callback) callback(); };
  return { component, calls };
}

for (const kind of ['wrapper', 'landing']) {
  test(`${kind} permission denial stops loading and renders local denial instead of record content`, async () => {
    const { component } = componentHarness(kind, { httpStatus: 403, errorCode: '403' });
    if (kind === 'wrapper') await component.init();
    else { component.componentDidMount(); await new Promise(resolve => setImmediate(resolve)); }
    assert.equal(component.state.loading, false);
    if (kind === 'landing') assert.equal(component.state.loadingSwitchPermit, false);
    const html = renderToStaticMarkup(component.render());
    assert.match(html, /无权限查看记录/);
    assert.doesNotMatch(html, /privileged record|loading/);
  });
  test(`${kind} network failures settle locally without being labelled permission denials`, async () => {
    const { component } = componentHarness(kind, { httpStatus: 503, errorCode: '503' });
    if (kind === 'wrapper') await component.init();
    else { component.componentDidMount(); await new Promise(resolve => setImmediate(resolve)); }
    const html = renderToStaticMarkup(component.render());
    assert.doesNotMatch(html, /无权限查看记录|privileged record|loading/);
    assert.equal(component.state.loading, false);
  });
  test(`${kind} successful permission loading still renders the record`, async () => {
    const { component, calls } = componentHarness(kind);
    if (kind === 'wrapper') await component.init();
    else { component.componentDidMount(); await new Promise(resolve => setImmediate(resolve)); }
    assert.match(renderToStaticMarkup(component.render()), /privileged record/);
    assert.equal(calls[0].silent, true);
  });
}

test('permission classification tolerates empty errors and does not confuse authentication with authorization', () => {
  const denied = compile('../src/pages/worksheet/common/recordInfo/recordAccessError.js', {});
  for (const error of [null, undefined, {}, { httpStatus: 401 }, { httpStatus: 500 }]) assert.equal(denied(error), false);
  assert.equal(denied({ errorCode: '403' }), true);
  assert.equal(denied({ resultCode: 7 }), true);
});
