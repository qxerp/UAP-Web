const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});

const {
  formatRelateRecordForSubmit,
  isPersistableRelateRecordId,
} = require('../src/components/Form/core/relateRecordSubmit');

assert.deepStrictEqual(formatRelateRecordForSubmit({ rowid: 'batch-row', name: '020333' }), {
  name: '020333',
  sid: 'batch-row',
  sourcevalue: undefined,
});
assert.deepStrictEqual(formatRelateRecordForSubmit({ sid: 'existing-row', name: 'existing' }), {
  name: 'existing',
  sid: 'existing-row',
  sourcevalue: undefined,
});
assert.deepStrictEqual(
  formatRelateRecordForSubmit({ row: { rowId: 'go-batch-row' }, name: '23560' }),
  {
    name: '23560',
    sid: 'go-batch-row',
    sourcevalue: undefined,
  },
  'Go relation records keep their identifier as row.rowId before subform serialization',
);
assert.strictEqual(
  isPersistableRelateRecordId('6a885f407fd636f323801662'),
  true,
  'Java-compatible imported Mongo row IDs must remain selectable',
);
assert.strictEqual(isPersistableRelateRecordId('temp-row'), false);

console.log('subform relate-record serialization regression passed');
