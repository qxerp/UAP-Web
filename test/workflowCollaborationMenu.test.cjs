const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');

function actions(forbidden) {
  const mod = {exports: {}};
  const code = fs.readFileSync('src/pages/workflow/WorkflowSettings/EditFlow/components/CreateNodeDialog.jsx','utf8');
  const imports = {
    react: require('react'), lodash: require('lodash'),
    'ming-ui/decorators/createDecoratedComponent': () => () => {},
    'src/util': { getCurrentProject: () => ({}), getFeatureStatus: () => '1' },
    'src/util/enum': { VersionProductType: {} },
    '../../enum': { APP_TYPE: { TASK: 2, CALENDAR: 43, SHEET: 1 }, ACTION_ID: {}, NODE_TYPE: {}, TRIGGER_ID: {} },
  };
  vm.runInNewContext(esbuild.transformSync(code, {loader:'jsx',format:'cjs'}).code, {
    module: mod, exports: mod.exports, require: id => imports[id] || {}, _l: s => s, safeParse: () => ({}),
    md:{global:{Account:{},Config:{ForbidSuites:forbidden},SysSettings:{}}}, localStorage:{getItem:()=>null},location:{hostname:'localhost'},
  });
  const items = new mod.exports.default({flowInfo:{startAppType:1},flowNodeMap:{}}).state.list.find(o => o.id === 'message').items;
  return Array.from(items.filter(i=>[2,43].includes(i.appType)).flatMap(i=>i.secondList || [i]), i=>[i.type,i.appType,i.actionId]);
}

test('task and both calendar actions respect disabled suites independently', () => {
  assert.deepEqual(actions([]), [[6,2,'1'],[6,43,'1'],[6,43,'4']]);
  assert.deepEqual(actions([2]), [[6,43,'1'],[6,43,'4']]);
  assert.deepEqual(actions([3]), [[6,2,'1']]);
  assert.deepEqual(actions([2,3]), []);
});

test('save rejects unavailable task projects and empty calendar organizers', () => {
  const mod = {exports: {}};
  const messages = [], requests = [];
  const imports = {
    react: require('react'), lodash: require('lodash'),
    '../../enum': {APP_TYPE: {TASK: 2, CALENDAR: 43}, ACTION_ID: {ADD: '1', CREATE_FILE: '4'}},
    '../../utils': {checkConditionsIsNull: () => false},
    '../../../api/flowNode': {saveNode: data => { requests.push(data); return Promise.resolve({}); }},
  };
  const code = fs.readFileSync('src/pages/workflow/WorkflowSettings/Detail/Action/index.jsx', 'utf8');
  vm.runInNewContext(esbuild.transformSync(code, {loader: 'jsx', format: 'cjs'}).code, {
    module: mod, exports: mod.exports, require: id => imports[id] || {}, _l: s => s, alert: s => messages.push(s),
  });
  const action = new mod.exports.default({});
  action.state.data = {appType: 2, actionId: '1', appId: 'unavailable', appList: []};
  action.onSave();
  action.state.data = {appType: 43, actionId: '1', controls: [{controlId: 'create_account_id', required: true}],
    fields: [{fieldId: 'create_account_id', fieldValue: '[]'}]};
  action.onSave();
  assert.deepEqual(messages, ['项目无效或已删除','有必填字段未填写']);
  assert.equal(requests.length, 0);
});
