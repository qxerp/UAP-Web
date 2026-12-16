const test = require('node:test');
const assert = require('node:assert/strict');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const { isRelationTableForPrint } = require('../src/pages/Print/relation');
const fs = require('node:fs');
const babel = require('babel-core');
const vm = require('node:vm');
const _ = require('lodash');
test('print treats every worksheet table display mode as a relation table', () => {
  for (const type of [29, 51]) {
    for (const showtype of ['2', '5', '6']) assert.equal(isRelationTableForPrint({ type, advancedSetting: { showtype } }), true);
    assert.equal(isRelationTableForPrint({ type, advancedSetting: { showtype: '1' } }), false);
    assert.equal(isRelationTableForPrint({ type }), false);
  }
  assert.equal(isRelationTableForPrint({ type: 34 }), true);
  assert.equal(isRelationTableForPrint({ type: 2, advancedSetting: { showtype: '5' } }), false);
});

test('print loads both related and query table rows from the current record', async () => {
  const source = fs.readFileSync(require.resolve('../src/pages/Print/index.jsx'), 'utf8');
  const method = source.slice(source.indexOf('  getRowRelationRows ='), source.indexOf('  getData ='));
  const calls = [];
  const script = babel.transform(`class PrintForm { ${method} }; CapturedPrintForm = PrintForm;`, {
    babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'],
  }).code;
  const context = {
    CapturedPrintForm: null, _, isRelation: isRelationTableForPrint, getFilter: () => [],
    sheetAjax: { getRowRelationRows: async args => {
      calls.push(args);
      return { data: [{ rowid: args.controlId }], count: 1 };
    } },
  };
  vm.runInNewContext(script, context);
  const print = new context.CapturedPrintForm();
  print.state = {
    params: { worksheetId: 'source' },
    printData: { rowIdForQr: 'record', receiveControls: [
      { type: 29, controlId: 'relation', advancedSetting: { showtype: '5' } },
      { type: 51, controlId: 'query', advancedSetting: { showtype: '5' } },
      { type: 2, controlId: 'text' },
    ] },
  };
  print.setState = update => { print.state = { ...print.state, ...update }; };
  print.getRowRelationRows();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls.map(call => call.controlId), ['relation', 'query']);
  assert.ok(calls.every(call => call.worksheetId === 'source' && call.rowId === 'record' && call.getWorksheet));
  assert.equal(print.state.printData.receiveControls[0].relationsData.count, 1);
  assert.equal(print.state.printData.receiveControls[1].relationsData.count, 1);
});
