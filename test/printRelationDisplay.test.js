const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});
const { getRelationDisplayValue, getRelationDisplayValueWithoutMetadata } = require('../src/pages/Print/relation');

const value = JSON.stringify([
  { name: 'DB001电表', sid: '9013a874-733b-4437-9c88-9a86ae4fe39a' },
  { name: 'DB002电表', sid: '9013a874-733b-4437-9c88-9a86ae4fe39a' },
]);

assert.strictEqual(getRelationDisplayValue(value), 'DB001电表, DB002电表');
assert.strictEqual(
  getRelationDisplayValue(JSON.stringify([{ titleControl: '标题值' }]), [{ controlId: 'titleControl', attribute: 1 }]),
  '标题值',
);
assert.strictEqual(getRelationDisplayValue('普通文本'), '普通文本');
assert.strictEqual(getRelationDisplayValueWithoutMetadata(JSON.stringify([{ name: 'DB001电表', sid: 'row-1', sourcevalue: 'row-1' }])), 'DB001电表');
assert.strictEqual(getRelationDisplayValueWithoutMetadata([{ rowId: 'row-1', title: 'DB001电表', worksheetId: 'ws-1' }]), 'DB001电表');
assert.strictEqual(getRelationDisplayValueWithoutMetadata(JSON.stringify([{ foo: 'bar' }])), JSON.stringify([{ foo: 'bar' }]));

console.log('print relation display regression passed');
