const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../src/pages/Admin/integration/platformIntegration/workwx/index.jsx'), 'utf8');
const method = source.slice(source.indexOf('  checkSyncFn ='), source.indexOf('  stepRender ='));
for (const allowed of [true, false]) {
  test(`existing sync page ${allowed ? 'opens real preview' : 'treats item1 false as business failure'}`, async () => {
    const alerts = [];
    const Page = vm.runInNewContext('(class {' + method + '})', {
      Ajax: { checkWorkWXToMingByApp: async args => {
        assert.equal(args.projectId, '6736745982345248');
        return { item1: allowed, item2: allowed ? '' : '企业微信拒绝服务器 IP（60020）', item3: { logDetailItems: [], mingDaoUserInfos: [{ accountId: '1', fullname: 'Owner', wxUserInfo: {} }] } };
      } },
      _: { isEmpty: value => !value || value.length === 0 },
      alert: (...args) => alerts.push(args), _l: value => value,
    });
    const page = new Page();
    page.props = { projectId: '6736745982345248' };
    page.state = {};
    page.setState = value => Object.assign(page.state, value);
    page.checkSyncFn(true);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(page.state.loading, false);
    if (allowed) {
      assert.equal(page.state.showSyncDiaLog, true);
      assert.equal(page.state.mingDaoUserInfos.length, 1);
      assert.equal(alerts.length, 0);
    } else {
      assert.equal(alerts[0][0], '同步失败');
    }
  });
}
