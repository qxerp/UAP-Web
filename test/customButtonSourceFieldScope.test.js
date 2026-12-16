const assert = require('node:assert/strict');
global._l = value => value;
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const { filterDefaultSourceControls } = require('../src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/components/sourceFieldScope');
const titleId = 'b3be362a-30cd-5aac-983b-957533017949';
const source = [
  { controlId: titleId, controlName: '名称', type: 2 },
  { controlId: 'description', controlName: '描述', type: 2 },
  { controlId: 'snapshot', advancedSetting: { defsource: JSON.stringify([{ cid: titleId }]) } },
];
for (const writeObject of [2, 3]) {
  for (const checkNested of [false, true]) {
    assert.deepEqual(filterDefaultSourceControls(source, { data: { controlId: titleId }, from: 1, writeObject }, checkNested), source,
      'cross-record assignment must allow matching source IDs and snapshot references');
  }
}
assert.deepEqual(filterDefaultSourceControls(source, { data: { controlId: titleId }, from: 1, writeObject: 1 }, true), [source[1]]);
assert.deepEqual(filterDefaultSourceControls(source, { data: { controlId: titleId } }, true), [source[1]]);
assert.deepEqual(filterDefaultSourceControls(source, { data: { controlId: titleId }, from: 2, writeObject: 3 }, true), [source[1]]);
assert.deepEqual(filterDefaultSourceControls(undefined, {}), []);
console.log('Custom button cross-record source field scope regression passed');

// Exercise the production value resolver with matching field IDs in two forms.
// Its master-record branch must read the source snapshot, not the target value.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const dataFormat = fs.readFileSync(path.join(__dirname, '../src/components/newCustomFields/tools/DataFormat.js'), 'utf8');
const start = dataFormat.indexOf('export const getDynamicValue =');
const end = dataFormat.indexOf('// 替换主子表互相联动的处理', start);
assert.ok(start >= 0 && end > start);
const scope = { _: require('lodash'), safeParse: JSON.parse, getCurrentValue: (control, value) => value };
vm.createContext(scope);
vm.runInContext(dataFormat.slice(start, end).replace('export const getDynamicValue =', 'this.getDynamicValue ='), scope);
const sourceWorksheetId = '6ad1d525f57a368cef4265c3';
const configuration = JSON.parse(JSON.stringify({
  controlId: titleId,
  type: 2,
  value: 'target old name',
  advancedSetting: { defsource: JSON.stringify([{ cid: titleId, rcid: sourceWorksheetId, staticValue: '' }]) },
}));
for (const name of ['点点滴滴', '新名称', '']) {
  assert.equal(scope.getDynamicValue([configuration], configuration, {
    worksheetId: sourceWorksheetId,
    formData: [{ controlId: titleId, type: 2, value: name }],
  }), name, 'saved cross-form default must resolve the source record title');
}
