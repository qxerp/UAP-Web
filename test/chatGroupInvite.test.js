const assert = require('assert');
const path = require('path');
const Module = require('module');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
global._l = v => v;
global.md = { global: { Account: { accountId: 1, projectId: 7, projects: [{ projectId: 7 }] } } };
global.localStorage = { getItem: () => '7' };
let options, request, fail = false;
const alerts = [], updates = [];
global.alert = (...args) => alerts.push(args);
global.IM = { socket: { dispatch: (...args) => updates.push(args) } };
const load = Module._load;
Module._load = function (id, parent, main) {
  if (id === 'src/util') return { existAccountHint: () => {} };
  if (id === 'src/components/dialogSelectUser/dialogSelectUser') return value => { options = value; };
  if (id === './ajax') return {
    fetchDetail: async () => ({ groupUsers: [{ accountId: '1' }, { accountId: '2' }] }),
    addMembers: async param => { request = param; if (fail) throw new Error('forbidden'); return { sendMessageResult: 1, results: [{ accountInfos: [{ accountId: '3' }] }] }; },
  };
  return load.call(this, id, parent, main);
};
const { addGroupMembers } = require('../src/pages/chat/utils/group');
(async () => {
  addGroupMembers({ id: 'g1', type: 2 });
  await new Promise(resolve => setImmediate(resolve));
  options.SelectUserSettings.callback([{ accountId: '1' }, { accountId: '2' }, { accountId: '3' }, { accountId: '3' }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepStrictEqual(request, { groupId: 'g1', accountIds: ['3'] }, 'exclude existing members, self and duplicate selections');
  assert.deepStrictEqual(updates, [['group member added', { id: 'g1', users: ['3'] }]], 'persisted invitation must refresh member count/list');
  fail = true;
  options.SelectUserSettings.callback([{ accountId: '4' }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.strictEqual(alerts[0][0], '邀请失败');
  assert.strictEqual(updates.length, 1, 'failed invitation must not update the member UI');
  console.log('chat group invitation frontend regression passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
