const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const credentialSource = fs.readFileSync(path.join(__dirname, '../src/util/recordShareCredentials.js'), 'utf8');
const credentialUrl = `data:text/javascript;base64,${Buffer.from(credentialSource).toString('base64')}`;
const credentials = import(credentialUrl);
const apiSource = fs.readFileSync(path.join(__dirname, '../src/api/worksheet.js'), 'utf8')
  .replace("'src/util/recordShareCredentials'", JSON.stringify(credentialUrl));
const api = import(`data:text/javascript;base64,${Buffer.from(apiSource).toString('base64')}`);

test('executed row detail API carries verified record/print credentials without mutating caller arguments', async () => {
  const { setRecordShareCredentials, clearRecordShareCredentials } = await credentials;
  const { default: worksheet } = await api;
  const requests = [];
  const oldWindow = global.window;
  const oldApi = global.$;
  global.$ = { api: (...args) => { requests.push(args); return 'request'; } };
  try {
    setRecordShareCredentials('record-link', 'verified-password');
    for (const flag of ['isPublicRecord', 'isPublicPrint']) {
      global.window = { shareState: { [flag]: true, shareId: 'record-link' } };
      const args = { worksheetId: 'ws', rowId: 'row' };
      const options = { silent: true };
      assert.equal(worksheet.getRowDetail(args, options), 'request');
      assert.deepEqual(args, { worksheetId: 'ws', rowId: 'row' });
      const request = requests.pop();
      assert.deepEqual(request, ['worksheet', 'getRowDetail', {
        worksheetId: 'ws', rowId: 'row', shareId: 'record-link', password: 'verified-password',
      }, options]);
    }
    global.window = { shareState: { isPublicRecord: true, shareId: 'another-link' } };
    worksheet.getRowDetail({ worksheetId: 'ws', rowId: 'row' });
    assert.equal(requests.pop()[2].password, '');
    clearRecordShareCredentials();
    global.window.shareState.shareId = 'record-link';
    worksheet.getRowDetail({ worksheetId: 'ws', rowId: 'row' });
    assert.equal(requests.pop()[2].password, '');
  } finally {
    clearRecordShareCredentials();
    global.window = oldWindow;
    global.$ = oldApi;
  }
});

test('ordinary, public form/view and workflow API requests keep their existing scope', async () => {
  const { setRecordShareCredentials, withRecordShareCredentials, clearRecordShareCredentials } = await credentials;
  setRecordShareCredentials('link', 'private');
  try {
    const args = { rowId: 'row', shareId: 'workflow-link' };
    for (const state of [{}, { isPublicForm: true }, { isPublicView: true }, { isPublicWorkflowRecord: true }]) {
      assert.equal(withRecordShareCredentials(args, { ...state, shareId: 'link' }), args);
    }
  } finally {
    clearRecordShareCredentials();
  }
});

const vm = require('node:vm');
const babel = require('babel-core');
const entrySource = fs.readFileSync(path.join(__dirname, '../src/pages/worksheet/pages/RecordShare/index.jsx'), 'utf8');
const entryCode = babel.transform(entrySource, { babelrc: false, presets: [['env', { targets: { node: 'current' } }], 'stage-2', 'react'] }).code;

async function createEntry(responses) {
  const helper = await credentials;
  const states = [];
  const effects = [];
  const calls = [];
  const storage = {};
  const context = { pathname: '/public/record/aaaaaaaaaaaaaaaaaaaaaaaa' };
  const browser = {};
  let cursor = 0;
  let first = true;
  let entry;
  const VerificationPass = () => {};
  const ShareState = () => {};
  const react = {
    Fragment: 'fragment',
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState: initial => {
      const index = cursor++;
      if (first) states[index] = initial;
      return [states[index], value => { states[index] = value; }];
    },
    useEffect: effect => { if (first) effects.push(effect); },
  };
  const modules = {
    react,
    'react-dom': { render: element => { entry = element.type; } },
    'react-document-title': () => {},
    'src/components/ShareCardMetadata': () => {},
    'ming-ui': { LoadDiv: () => {} },
    'src/common/preall': () => { browser.shareState = { isPublicRecord: true, shareId: 'aaaaaaaaaaaaaaaaaaaaaaaa' }; },
    'src/api/worksheet': { getShareInfoByShareId: async args => {
      calls.push(args);
      const result = responses.shift();
      if (result instanceof Error) throw result;
      return result;
    } },
    'src/util/recordShareCredentials': helper,
    'worksheet/components/ShareState': { VerificationPass, ShareState, SHARE_STATE: { 19: 'wrong password' } },
    './RecordShare': () => {},
    lodash: { get: (obj, name) => name.split('.').reduce((value, key) => value && value[key], obj) },
  };
  const store = { getItem: key => storage[key], setItem: (key, value) => { storage[key] = value; } };
  vm.runInNewContext(entryCode, {
    require: name => { assert.ok(modules[name], name); return modules[name]; },
    window: browser, location: context, document: { getElementById: () => ({}) },
    sessionStorage: store, localStorage: store,
  });
  const render = () => { cursor = 0; const element = entry({}); first = false; return element; };
  render();
  effects[0]();
  await new Promise(resolve => setImmediate(resolve));
  return { render, calls, storage, context, browser, VerificationPass, ShareState, cleanup: effects[0] };
}

test('password-required entry renders verification and only verified passwords initialize the record page', async () => {
  const helper = await credentials;
  const entry = await createEntry([
    { resultCode: 18, data: {} },
    { resultCode: 19, data: {} },
    { resultCode: 1, data: { rowId: 'row', projectId: '7', identity: 'identity', clientId: 'client' } },
  ]);
  try {
    assert.equal(entry.context.href, undefined);
    let screen = entry.render();
    assert.equal(screen.type, entry.VerificationPass);
    await assert.rejects(screen.props.validatorPassPromise('wrong', {}));
    assert.equal(entry.context.href, undefined);
    screen = entry.render();
    assert.equal(screen.type, entry.VerificationPass);
    await screen.props.validatorPassPromise('verified-secret', {});
    assert.equal(entry.render().type, 'fragment');
    assert.equal(helper.withRecordShareCredentials({}, entry.browser.shareState).password, 'verified-secret');
    assert.equal(JSON.stringify(entry.storage).includes('verified-secret'), false);
    assert.equal(entry.calls[2].password, 'verified-secret');
  } finally {
    helper.clearRecordShareCredentials();
  }
});

test('closed shares and failed metadata requests leave loading and show share state without view redirects', async () => {
  const helper = await credentials;
  for (const result of [{ resultCode: 4, data: {} }, new Error('network unavailable')]) {
    const entry = await createEntry([result]);
    assert.equal(entry.render().type, entry.ShareState);
    assert.equal(entry.context.href, undefined);
  }
  helper.clearRecordShareCredentials();
});


test('share metadata API adapts native flat success and preserves legacy verification responses', async () => {
  const { default: worksheet } = await api;
  const previous = global.$;
  const args = { shareId: 'aaaaaaaaaaaaaaaaaaaaaaaa' };
  const options = { silent: true };
  const metadata = { rowId: 'row', worksheetId: 'ws', projectId: '71', identity: 'client', shareCard: { title: 'Record' } };
  try {
    for (const response of [{ resultCode: 1, ...metadata }, { resultCode: 1, data: metadata }, { resultCode: 18, data: {} }, { resultCode: 19, data: {} }, { resultCode: 4, data: {} }]) {
      global.$ = { api: (...request) => {
        assert.deepEqual(request, ['Worksheet', 'GetShareInfoByShareId', args, options]);
        return Promise.resolve(response);
      } };
      const result = await worksheet.getShareInfoByShareId(args, options);
      if (response.resultCode === 1) assert.deepEqual(result, { resultCode: 1, data: metadata });
      else assert.equal(result, response);
      assert.equal(response.rowId, response.data ? undefined : 'row');
    }
  } finally { global.$ = previous; }
});
