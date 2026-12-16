const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('babel-core');
const React = require('react');

function fixture(answer, rejection = false, selectedProject = null) {
  const events = [], requests = [];
  let selection;
  let resolve;
  const pending = new Promise(r => { resolve = r; });
  const account = { exitProject(payload) {
    requests.push(payload);
    const p = rejection ? Promise.reject(new Error('offline')) : answer === 'pending' ? pending : Promise.resolve(answer);
    // The actual transport is a jQuery Deferred. Keep its legacy callbacks
    // available as well as Promise assimilation, so RED reflects product bugs.
    p.done = callback => { p.then(callback).catch(() => {}); return p; };
    p.always = callback => { p.then(callback, callback).catch(() => {}); return p; };
    return p;
  } };
  const exports = {};
  const context = { exports, module: { exports }, _l: s => s, alert: s => events.push(s),
    localStorage: { getItem: () => selectedProject, removeItem: () => events.push('context-cleared') },
    window: { location: { href: '' } }, md: { global: { Account: { accountId: '20' } } },
    $: () => ({ removeClass() { return this; }, addClass() { return this; }, prop() { return this; } }),
    require: id => id === 'react' ? React : id === 'src/components/dialogSelectUser/dialogSelectUser' ? options => { selection = options; } : id === 'src/api/account' ? account : id === 'ming-ui' ? { Dialog: { confirm: () => events.push('cancel-guide') } } : id === 'router/navigateTo' ? { navigateTo: url => events.push(url) } : {},
  };
  vm.runInNewContext(babel.transform(fs.readFileSync('src/pages/Personal/enterprise/modules/ExitDialog.jsx', 'utf8'), {
    babelrc: false, presets: [['env', { modules: 'commonjs', targets: { node: 'current' } }], 'stage-2', 'react'],
  }).code, context);
  const C = context.module.exports.default;
  const c = new C({ projectId: '7', companyName: 'Org', password: 'test-password', needTransfer: false,
    closeDialog: () => events.push('closed'), getData: () => events.push('refreshed'), transferAdminProject: (...args) => events.push(['transfer', ...args]),
  });
  c.setState = patch => Object.assign(c.state, patch);
  return { c, events, requests, resolve, location: context.window.location, getSelection: () => selection };
}

test('handover picker excludes built-in and virtual accounts but permits human administrators', () => {
  const f = fixture(1); f.c.handleSelct();
  const settings = f.getSelection().SelectUserSettings;
  assert.equal(settings.includeMySelf, false);
  assert.equal(settings.includeSystemField, false);
  for (const id of ['20', '2', '3', '4', '9', '10', '99', '-1']) {
    assert.ok(settings.filterAccountIds.map(String).includes(id), `must hide ${id} in list/search/department requests`);
  }
  assert.equal(settings.filterAccountIds.map(String).includes('1'), false, 'human superadministrator is eligible');
  settings.callback([{ accountId: '2' }]);
  assert.notEqual(f.c.state.userInfo.accountId, '2');
  settings.callback([{ accountId: 'user-self' }]);
  assert.notEqual(f.c.state.userInfo.accountId, 'user-self');
  settings.callback([{ accountId: '30', fullname: 'Human' }]);
  assert.equal(f.c.state.userInfo.accountId, '30');
});

test('native exit passes password and refreshes only after committed success', async () => {
  const f = fixture(1); await f.c.handleExit();
  assert.equal(f.requests[0].password, 'test-password');
  assert.deepEqual(f.events, ['退出成功', 'closed', 'refreshed']);
  assert.equal(f.c.state.submitting, false);
});

test('exiting selected organization refreshes context instead of querying with an invalidated token', async () => {
  const f = fixture(1, false, '7'); await f.c.handleExit();
  assert.equal(f.events.includes('refreshed'), false);
  assert.ok(f.events.includes('context-cleared'));
  assert.equal(f.location.href, '/personal?type=enterprise');
  assert.equal(f.c.state.submitting, false);
});
test('wrong password, unknown objects and network failures never report success', async () => {
  for (const [answer, failed] of [[2, false], [{ accountId: '1' }, false], [null, true]]) {
    const f = fixture(answer, failed); await f.c.handleExit();
    assert.equal(f.events.includes('refreshed'), false);
    assert.equal(f.events.includes('退出成功'), false);
    assert.ok(f.events.length > 0, 'failure must be visible');
    assert.equal(f.c.state.submitting, false);
  }
});
test('handover forwards the password and final-member response shows cancellation guidance', async () => {
  const f = fixture(3); await f.c.handleExit();
  assert.equal(f.events[0][0], 'transfer');
  assert.equal(f.events[0][3], 'test-password');
  const last = fixture(4); await last.c.handleExit();
  assert.equal(last.events[0], 'cancel-guide');
});
test('exit submission blocks duplicate clicks, including the handover form', async () => {
  const f = fixture('pending'); f.c.props.needTransfer = true; f.c.state.userInfo = { accountId: '30' };
  const a = f.c.handleExit(); const b = f.c.handleExit();
  assert.equal(f.requests.length, 1);
  f.resolve(1); await Promise.all([a, b]);
  assert.equal(f.c.state.submitting, false);
});

test('preflight uses the native password and accepts only known continuation codes', () => {
  for (const result of [1, 2, 3, 4, { accountId: '1' }]) {
    const events = [], requests = [], exports = {};
    const context = { exports, module: { exports }, _l: s => s, alert: s => events.push(s),
      md: { global: { getCaptchaType: () => 1 } },
      $: () => ({ val() { return this; }, focus() {} }),
      require: id => id === 'react' ? React : id === 'lodash' ? { throttle: f => f } :
        id === 'src/api/account' ? { validateExitProject(payload) {
          requests.push(payload);
          const deferred = { done(callback) { callback(result); return deferred; }, fail() { return deferred; }, always(callback) { callback(); return deferred; } };
          return deferred;
        } } : id === 'src/components/captcha' ? function Captcha(callback) { callback({ ret: 0, ticket: '', randstr: '' }); } :
        id === 'ming-ui' ? { Dialog: { confirm() { events.push('cancel-guide'); } } } : {},
    };
    vm.runInNewContext(babel.transform(fs.readFileSync('src/pages/Personal/enterprise/modules/ValidPassword.jsx', 'utf8'), {
      babelrc: false, presets: [['env', { modules: 'commonjs', targets: { node: 'current' } }], 'stage-2', 'react'],
    }).code, context);
    const C = context.module.exports.default;
    const c = new C({});
    c.props = { projectId: '7', companyName: 'Org', closeDialog() { events.push('closed'); }, transferAdminProject(...args) { events.push(['transfer', ...args]); } };
    c.state.password = 'test-password'; c.setState = patch => Object.assign(c.state, patch);
    c.handleSubmit();
    assert.equal(requests[0].password, 'test-password');
    assert.equal(c.state.disabled, false);
    assert.equal(events.some(x => Array.isArray(x)), result === 1 || result === 3);
  }
});
