const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});
const { mergePrintRowData } = require('../src/pages/Print/rowData');

const result = mergePrintRowData(
  {
    formName: '',
    saveControls: [{ controlId: 'title' }],
    receiveControls: [],
  },
  {
    rowId: 'row-1',
    worksheetName: '维修单',
    ownerAccount: { fullname: '超级管理员' },
    createAccount: { fullname: '创建人' },
    editAccount: { fullname: '修改人' },
    createTime: '2026-08-01T05:06:07.000Z',
    updateTime: '2026-08-01T06:07:08.000Z',
    rowData: JSON.stringify({ title: '维修单标题', other: '其他值' }),
    formData: [
      { controlId: 'title', controlName: '标题', type: 2 },
      { controlId: 'other', controlName: '其他', type: 2 },
    ],
  },
);

assert.strictEqual(result.formName, '维修单');
assert.strictEqual(result.ownerAccount, '超级管理员');
assert.strictEqual(result.createAccount, '创建人');
assert.strictEqual(result.updateAccount, '修改人');
assert.strictEqual(result.createTime, '2026-08-01T05:06:07.000Z');
assert.strictEqual(result.receiveControls[0].value, '维修单标题');
assert.strictEqual(result.receiveControls[0].checked, true);
assert.strictEqual(result.receiveControls[1].checked, false);

console.log('print row metadata regression passed');
