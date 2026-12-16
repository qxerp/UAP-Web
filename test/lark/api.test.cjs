const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('Lark administration requests preserve organization scope and write-only secret payload', () => {
  const calls = [];
  const sandbox = { $: { api: (...args) => { calls.push(args); return Promise.resolve({}); } } };
  const source = fs.readFileSync(path.join(__dirname, '../../src/api/lark.js'), 'utf8');
  vm.runInNewContext(source.replace('export default', 'this.api ='), sandbox);
  const projectId = '123';
  for (const method of ['getConfig', 'sync', 'getSyncHistory', 'getDeliveryHistory', 'testNotification']) {
    sandbox.api[method]({ projectId });
    assert.equal(calls.at(-1)[0], 'lark');
    assert.equal(calls.at(-1)[1], method);
    assert.equal(calls.at(-1)[2].projectId, Number(projectId));
  }
  assert.throws(() => sandbox.api.sync({ projectId: 'not-an-id' }));
  assert.throws(() => sandbox.api.sync({ projectId: '9007199254740993' }));
  sandbox.api.bindAccount({ projectId, openId: 'ou_1', accountId: '456' });
  assert.equal(calls.at(-1)[1], 'bindAccount');
  assert.equal(calls.at(-1)[2].accountId, '456');
  sandbox.api.saveConfig({ projectId, appSecret: 'test-secret' });
  assert.equal(calls.at(-1)[1], 'saveConfig');
  assert.equal(calls.at(-1)[2].appSecret, 'test-secret');
});
