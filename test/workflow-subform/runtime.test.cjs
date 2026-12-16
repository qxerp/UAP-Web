const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const filename = path.resolve(__dirname, '../../src/util/filterControls.js');
const loaded = new Module(filename, module);
loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
const { filterControlsByFlowNode } = loaded.exports;
const apply = (rule, control = {}) => filterControlsByFlowNode(
  [{ controlId: 'detail', type: 34, ...control }],
  { formProperties: [{ id: 'detail', property: 1, ...rule }] },
);

for (const operation of ['allowAdd', 'allowEdit', 'allowCancel']) {
  test(`subform ${operation} opens container while preserving operation and column restrictions`, () => {
    const rule = { workflow: true, allowAdd: '0', allowEdit: '0', allowCancel: '0',
      [operation]: '1', subFormProperties: [{ id: 'text', property: 1 }, { id: 'amount', property: 2 }] };
    const [control] = apply(rule, { disabled: true });
    assert.equal(control.disabled, false);
    assert.equal(control.controlPermissions, '110');
    assert.equal(control.fieldPermission, '110');
    const columns = filterControlsByFlowNode([{ controlId: 'text', type: 2 }, { controlId: 'amount', type: 6 }],
      { formProperties: rule.subFormProperties });
    assert.equal(columns[0].disabled, true);
    assert.equal(columns[1].fieldPermission, '110');
    assert.equal(rule.allowAdd, operation === 'allowAdd' ? '1' : '0');
  });
}

test('readonly, hidden, ordinary and unconfigured controls stay restricted', () => {
  for (const rule of [{ workflow: false, allowAdd: '1' }, { workflow: true, allowAdd: '0', allowEdit: '0', allowCancel: '0' }, {}]) {
    assert.equal(apply(rule)[0].disabled, true);
  }
  assert.equal(apply({ workflow: true, allowAdd: '1', property: 4 }).length, 0);
  assert.equal(apply({ workflow: true, allowAdd: '1' }, { type: 2 })[0].disabled, true);
  assert.equal(filterControlsByFlowNode([{ controlId: 'new', type: 34 }])[0].disabled, true);
});
