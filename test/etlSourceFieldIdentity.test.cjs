const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const filename = path.resolve(__dirname, '../src/pages/integration/dataIntegration/TaskCon/TaskCanvas/sourceFieldIdentity.js');
const loaded = new Module(filename, module);
loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
const { namespaceSourceFields } = loaded.exports;

test('two tables and a self join retain distinct stable field identities', () => {
  const input = [{ id: 'hash', oid: 'amount', fid: 'physical_amount', name: '金额', alias: '销售金额', isCheck: true }];
  const left = namespaceSourceFields('left', input);
  const right = namespaceSourceFields('right', input);
  assert.notEqual(left[0].id, right[0].id);
  assert.notEqual(left[0].oid, right[0].oid);
  assert.equal(left[0].fid, 'physical_amount');
  assert.equal(left[0].alias, '销售金额');
  assert.deepEqual(namespaceSourceFields('left', left), left);
  assert.equal(input[0].id, 'hash');
});
