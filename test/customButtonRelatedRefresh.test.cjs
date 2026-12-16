const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../src/pages/worksheet/common/recordInfo/RecordForm/CustomButtons.jsx'), 'utf8');
const start = source.indexOf('  fillRecordControls(newControls,');
const end = source.indexOf('\n  overrideValue(', start);
const method = source.slice(start, end).trim().replace(/^fillRecordControls\(/, 'function(');
for (const scenario of [
  { related: true, success: true, refresh: 1 },
  { related: false, success: true, refresh: 0 },
  { related: true, success: false, refresh: 0 },
  { related: false, success: true, refresh: 0, workflowType: 1, asyncRefresh: 1 },
  { related: false, success: false, refresh: 0, workflowType: 1, asyncRefresh: 0 },
]) {
  let refresh = 0;
  let updates = 0;
  const asyncRefresh = [];
  const scope = { _: require('lodash'), md: { global: { Config: {} } }, alert() {}, _l: x => x, handleRecordError() {}, worksheetAjax: {
    updateWorksheetRow: () => ({ then(callback) { callback(scenario.success ? { data: { field: 'new' } } : { resultCode: 1 }); } }),
  } };
  const fn = vm.runInNewContext(`(${method})`, scope);
  const noop = () => {};
  fn.call({ props: { worksheetId: 'parent-sheet', recordId: 'parent-row', reloadRecord: () => { refresh++; }, onUpdate: () => { updates++; }, onUpdateRow: noop, loadBtns: noop, triggerCallback: noop, hideRecordInfo: noop }, activeBtn: { btnId: 'button', filters: [], workflowType: scenario.workflowType || 2, writeObject: scenario.related ? 2 : 1 }, setStateFn: noop, scheduleRecordRefresh: (...args) => asyncRefresh.push(args) },
    [{ controlId: 'field', value: 'new' }], { worksheetId: scenario.related ? 'related-sheet' : 'parent-sheet', recordId: scenario.related ? 'child-row' : 'parent-row' });
  assert.equal(asyncRefresh.length, scenario.asyncRefresh || 0, 'fill-and-workflow must refresh asynchronous effects after acceptance');
  if (asyncRefresh.length) assert.deepEqual(asyncRefresh[0], ['button', 'accepted']);
  assert.equal(refresh, scenario.refresh, 'successful related-record writes must reload the parent');
  assert.equal(updates, scenario.success && !scenario.related ? 1 : 0, 'related row values must not be merged into parent');
}
console.log('Related custom-button save refresh regression passed');
