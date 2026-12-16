const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({babelrc:false,presets:[['env',{modules:'commonjs'}],'stage-2','react'],plugins:['transform-decorators-legacy']});
const load = Module._load;
const noop = () => null;
Module._load = function(id, parent, main) {
  if (id === 'ming-ui/decorators/createDecoratedComponent') return () => noop;
  if (['rc-trigger','src/components/userHead','ming-ui/functions/quickSelectUser','ming-ui/decorators/withClickAway','../EditableCellCon','./comps/CellErrorTip'].includes(id)) return noop;
  if (['src/components/newCustomFields/tools/utils','worksheet/util','src/pages/worksheet/common/WorkSheetFilter/util'].includes(id)) return {};
  return load.call(this,id,parent,main);
};
global.safeParse = value => { try { return typeof value === 'string' ? JSON.parse(value || '[]') : value || []; } catch { return []; } };
const User = require('../src/pages/worksheet/components/CellControls/User').default;
Module._load = load;
const props = value => ({cell:{value,enumDefault:0},style:{width:200,height:32},disabled:true});
for (const raw of ['1', 1, '{"accountId":"1","fullname":"Admin"}', {accountId:'1',fullname:'Admin'}, '["1"]', '[{"accountId":"1","fullname":"Admin"}]']) {
  const cell = new User(props(raw));
  assert.ok(Array.isArray(cell.state.value), `member value must be an array for ${JSON.stringify(raw)}`);
  assert.equal(cell.state.value[0].accountId, '1');
  assert.doesNotThrow(() => cell.render());
  cell.setState = update => Object.assign(cell.state,update);
  cell.componentWillReceiveProps(props('{"accountId":"2","fullname":"Next"}'));
  assert.equal(cell.state.value[0].accountId,'2');
  assert.doesNotThrow(() => cell.render());
  cell.state.isError = true;
  cell.props = {...props(raw),updateEditingStatus:()=>{}};
  cell.handleExitEditing();
  assert.ok(Array.isArray(cell.state.value),'validation rollback must preserve the array invariant');
}
for (const raw of ['null','false','{}','[null,false,{}]',null,undefined]) {
  const cell = new User(props(raw));
  assert.deepEqual(cell.state.value,[]);
  assert.doesNotThrow(()=>cell.render());
}
assert.equal(new User(props('legacy-user-abc')).state.value[0].accountId,'legacy-user-abc');
assert.equal(new User(props('1234567890123456789')).state.value[0].accountId,'1234567890123456789','legacy numeric IDs must not lose precision');
console.log('member cells normalize legacy scalar/object values without losing account identity');
