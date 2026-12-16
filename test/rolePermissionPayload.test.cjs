const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');

function load() {
  const module = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(path.join(__dirname, '../src/pages/Role/rolePermissionPayload.js'), 'utf8'), { format: 'cjs' }).code, { module, exports: module.exports });
  return module.exports.compactRolePermissionPayload;
}

test('role save omits display metadata but preserves explicit false permissions and filters', () => {
  const compact = load();
  const input = { name: 'role', createTime: 'old', users: [{ accountId: 'private' }], optionalControls: ['display'], generalAdd: { enable: false }, sheets: [{ sheetId: 's', sheetName: 'Display', controls: [{ controlId: 'x' }], userFileds: ['display'], readFilters: [{ controlId: 'x', value: 'keep' }], canAdd: false, views: [{ viewId: 'v', viewName: 'All', type: 0, canRead: false, canEdit: true }], fields: [{ fieldId: 'f', fieldName: 'Field', type: 2, sectionId: 'tab', notEdit: false, isDecrypt: true, dataMask: 'mask' }] }] };
  const before = JSON.stringify(input);
  const out = JSON.parse(JSON.stringify(compact(input)));
  assert.equal(out.createTime, undefined);
  assert.equal(out.users, undefined);
  assert.equal(out.optionalControls, undefined);
  assert.deepEqual(out.generalAdd, { enable: false });
  assert.equal(out.sheets[0].controls, undefined);
  assert.deepEqual(out.sheets[0].views, [{ viewId: 'v', canRead: false, canEdit: true }]);
  assert.deepEqual(out.sheets[0].fields, [{ fieldId: 'f', notEdit: false, isDecrypt: true, dataMask: 'mask' }]);
  assert.deepEqual(out.sheets[0].readFilters, [{ controlId: 'x', value: 'keep' }]);
  assert.equal(JSON.stringify(input), before);
});
