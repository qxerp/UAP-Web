const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const esbuild = require('esbuild');

const appPath = path.join(__dirname, '../src/pages/Mobile/App');
const compile = name => esbuild.transformSync(fs.readFileSync(path.join(appPath, name), 'utf8'), { format: 'cjs' }).code;
const tick = () => new Promise(resolve => setImmediate(resolve));

test('only a direct directory URL warms code, without evaluating the business module', () => {
  const module = {};
  vm.runInNewContext(compile('../directoryLoader.js'), { module });
  const { warmDirectory } = module.exports;
  let calls = 0;
  const warm = () => { calls++; return Promise.resolve(); };
  ['/mobile/app/abc', '/nocode/mobile/app/123/'].forEach(p => warmDirectory(p, warm));
  ['/mobile/app/', '/mobile/dashboard', '/x/mobile/app/a', '/mobile/app/abc/group/sheet'].forEach(p => warmDirectory(p, warm));
  assert.equal(calls, 2);
  let evaluated = 0;
  const entry = {};
  vm.runInNewContext(compile('../directoryModule.js'), { module: entry, require() { evaluated++; return 'page'; } });
  assert.equal(evaluated, 0);
  assert.equal(entry.exports.getPage(), 'page');
  assert.equal(evaluated, 1);
});

test('the app entry defers worksheet, custom page and action menu modules', () => {
  const { metafile } = esbuild.buildSync({
    entryPoints: [path.join(appPath, 'index.js')],
    loader: { '.js': 'jsx' },
    bundle: true,
    packages: 'external',
    external: ['./*', '../*'],
    metafile: true,
    write: false,
    format: 'esm',
  });
  const imports = Object.values(metafile.inputs)[0].imports;
  for (const name of ['mobile/RecordList', 'mobile/CustomPage', './MoreAction', 'src/pages/PageHeader/components/PortalUserSet/index.jsx']) {
    assert.deepEqual(imports.filter(entry => entry.path === name || entry.path === './' + name).map(entry => entry.kind), ['dynamic-import']);
  }
  assert.ok(!imports.some(entry => /DynamicDefaultValue\/util|newCustomFields\/tools\/utils/.test(entry.path)));
});

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

test('early global metadata is one-shot and bound to the exact iCode session and direct directory URL', () => {
  const module = {};
  vm.runInNewContext(compile('../../../common/mobileDirectoryMeta.js'), { module, URL });
  const { primeDirectoryMeta } = module.exports;
  const w = { location: new URL('https://example.test/mobile/app/A'), navigator: { userAgent: 'Mobile MyApp/1.0' } };
  w.top = w;
  let token = 'A', starts = 0;
  const result = Promise.resolve(42);
  const start = (api = '/api/') => primeDirectoryMeta(w, api, () => token, () => { starts++; return result; });
  let take = start();
  assert.equal(take(), result);
  assert.equal(take(), undefined);
  take = start();
  token = 'B';
  assert.equal(take(), undefined);
  take = start();
  w.location = new URL('https://example.test/mobile/app/B');
  assert.equal(take(), undefined);
  assert.equal(start('https://other.test/api/'), undefined);
  for (const suffix of ['?token=private', '#publicapp', '/worksheet']) {
    w.location = new URL('https://example.test/mobile/app/B' + suffix);
    assert.equal(start(), undefined);
  }
  w.location = new URL('https://example.test/mobile/app/B');
  token = '';
  assert.equal(start(), undefined);
  token = 'A';
  w.navigator.userAgent = 'Chrome';
  assert.equal(start(), undefined);
  assert.equal(starts, 3);
});

test('embedded links resolve live account, related-field and application placeholders synchronously', () => {
  const module = {};
  const account = { accountId: 'U1', email: 'tester@example.test' };
  vm.runInNewContext(compile('../../../util/embedTemplate.js'), { module, md: { global: { Account: account } } });
  const { transferValue, getEmbedValue } = module.exports;
  const source = transferValue('/example/$appId$/$userId$/$recordId~viewId$');
  assert.equal(source[5].rcid, 'viewId');
  const render = () => source.map(o => o.staticValue || getEmbedValue({ appId: 'A', recordId: 'R' }, o.cid)).join('');
  assert.equal(render(), '/example/A/U1/R');
  account.accountId = 'U2';
  assert.equal(render(), '/example/A/U2/R');
});

function setup({ isPublicApp = false, getApp, checkApp, getAppLangDetail } = {}) {
  const pending = [];
  const mocks = {
    'src/api/homeApp': {
      getApp: getApp || (async ({ appId }) => ({ id: appId, name: appId, sections: [] })),
      checkApp: checkApp || (async () => 1),
    },
    'src/api/appManagement': { getAppLangDetail },
    'src/pages/workflow/api/instanceVersion': {
      getTodoListFilter: () => {
        const task = deferred();
        pending.push(task);
        return task.promise;
      },
    },
    'src/util': { getTranslateInfo: () => ({}) },
    'antd-mobile': {},
  };
  const exportsOf = name => {
    const module = {};
    vm.runInNewContext(compile(name), {
      module,
      require: id => Object.hasOwn(mocks, id) ? mocks[id] : require(id),
      window: { isPublicApp },
      localStorage: { getItem: () => null, removeItem() {} },
    });
    return module.exports;
  };
  const { getAppDetail } = exportsOf('redux/actions.js');
  const { appDetail, isAppLoading } = exportsOf('redux/reducers.js');
  const state = { mobile: { appDetail: appDetail(undefined, {}), isAppLoading: true } };
  const dispatch = action => {
    state.mobile.appDetail = appDetail(state.mobile.appDetail, action);
    state.mobile.isAppLoading = isAppLoading(state.mobile.isAppLoading, action);
  };
  return { load: id => getAppDetail(id)(dispatch, () => state), pending, state: state.mobile };
}

test('app renders before its optional workflow badge and remains usable if the badge request fails', async () => {
  const { load, pending, state } = setup();
  load('A');
  await tick();
  assert.equal(state.isAppLoading, false);
  assert.equal(state.appDetail.appName, 'A');
  assert.equal(state.appDetail.processCount, 0);
  pending[0].reject(new Error('offline'));
  await tick();
  assert.equal(state.appDetail.status, 1);
});

test('late workflow counts cannot replace the badge of a newer app', async () => {
  const { load, pending, state } = setup();
  load('A');
  await tick();
  load('B');
  await tick();
  pending[1].resolve([{ app: { id: 'B' }, count: 5 }]);
  await tick();
  pending[0].resolve([{ app: { id: 'A' }, count: 8 }]);
  await tick();
  assert.equal(state.appDetail.appName, 'B');
  assert.equal(state.appDetail.processCount, 5);
});

test('permission check still gates the app and public apps do not request a workflow badge', async () => {
  const permission = deferred();
  const { load, pending, state } = setup({ isPublicApp: true, checkApp: () => permission.promise });
  load('A');
  await tick();
  assert.equal(state.isAppLoading, true);
  permission.resolve(1);
  await tick();
  assert.equal(state.isAppLoading, false);
  assert.equal(pending.length, 0);
});

test('missing optional translations do not leave the app loading', async () => {
  const translation = deferred();
  const { load, state } = setup({
    isPublicApp: true,
    getApp: async () => ({ id: 'A', name: 'Original', sections: [], langInfo: { appLangId: 'en', version: 1 } }),
    getAppLangDetail: () => translation.promise,
  });
  load('A');
  await tick();
  translation.reject(new Error('offline'));
  await tick();
  assert.equal(state.isAppLoading, false);
  assert.equal(state.appDetail.appName, 'Original');
});
