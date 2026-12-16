const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Execute the existing page initialization against the real backend contract.
const source = fs.readFileSync(path.join(__dirname, '../src/pages/Admin/integration/platformIntegration/workwx/index.jsx'), 'utf8');
const start = source.indexOf('  componentDidMount() {');
const end = source.indexOf('\n  // 保存信息', start);
const initialize = vm.runInNewContext('({' + source.slice(start, end) + '})', {
 Ajax: { getWXProjectSettingInfo: async args => {
  assert.equal(args.projectId, '6736745982345248');
  return { projectId: args.projectId, corpId: '', agentId: '', secret: '', status: 1, intergrationType: 1, intergrationScanEnabled: false };
 } },
});

test('licensed private organization opens editable WeCom settings without SaaS approval', async () => {
 const page = { props: { projectId: '6736745982345248' }, state: {}, setState(value) { Object.assign(this.state, value); }, formatStr: value => value };
 initialize.componentDidMount.call(page);
 await new Promise(resolve => setImmediate(resolve));
 assert.equal(page.state.pageLoading, false);
 assert.equal(page.state.isPassApply, true);
 assert.equal(page.state.canEditInfo, true);
 assert.equal(page.state.isHasInfo, '');
 assert.equal(page.state.CorpId, '');
 assert.equal(page.state.intergrationType, 1);
});
