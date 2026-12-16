const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
function compile(relative) {
  const filename = path.resolve(__dirname, relative);
  const child = new Module(filename, module);
  child.filename = filename;
  child.paths = Module._nodeModulePaths(path.dirname(filename));
  child._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), {loader: 'jsx', format: 'cjs', target: 'node18'}).code, filename);
  return child.exports;
}
function loadForm() {
  global._l = text => text;
  global.$ = () => ({find: () => ({length: 0})});
  const runner = compile('../src/components/newCustomFields/tools/pbcActionRunner.js');
  const realModules = Object.fromEntries(['react', 'react-dom', 'prop-types', 'styled-components', 'lodash'].map(name => [name, require(name)]));
  const original = Module._load;
  Module._load = function(name, ...args) {
    if (realModules[name]) return realModules[name];
    if (name === './tools/pbcActionRunner') return runner;
    if (name === './tools/filterFn') return {updateRulesData: ({data}) => data, checkAllValueAvailable: () => []};
    if (name === './tools/utils') return {controlState: () => ({visible: true, editable: true})};
    if (name === './tools/config') return {FROM: {}, FORM_ERROR_TYPE: {}, UN_TEXT_TYPE: []};
    return {};
  };
  try { return {CustomFields: compile('../src/components/newCustomFields/index.jsx').default, runner}; }
  finally { Module._load = original; }
}
test('real form submit refuses pending OCR and reads latest applied data when unlocked', async () => {
  const {CustomFields, runner} = loadForm();
  const saved = []; const notices = [];
  global.alert = text => notices.push(text);
  const form = new CustomFields({data: [], rules: [], onSave: (error, payload) => { if (!error) saved.push(payload.data); }});
  let data = [{controlId: 'model', type: 2, value: ''}];
  form.dataFormat = {getDataSource: () => data, getUpdateControlIds: () => ['model']};
  form.updateErrorState = () => {};
  let finish;
  const pending = runner.runPbcAction(form.pbcActionOwner, 'attachment', 'image', () => new Promise(resolve => { finish = resolve; }), value => {
    data = [{controlId: 'model', type: 2, value}];
  });
  form.submitFormData();
  assert.equal(saved.length, 0, 'pending OCR must not serialize empty mapped fields');
  assert.equal(form.getSubmitData({silent: true}).error, true);
  assert.equal(notices.length, 1, 'interactive submit explains the wait; silent reads stay silent');
  finish('QX-MOTOR-2026'); await pending;
  form.submitFormData();
  assert.deepEqual(saved, [[{controlId: 'model', type: 2, value: 'QX-MOTOR-2026'}]]);
});

test('reset uses a different event owner so delayed filter evaluation cannot revive old requests', async () => {
  const {CustomFields, runner} = loadForm();
  const form = new CustomFields({data: [], rules: [], flag: 1});
  form.setState = value => Object.assign(form.state, value);
  form.initSource = () => {};
  const oldOwner = form.pbcActionOwner || form;
  form.observePbcActions();
  form.componentWillReceiveProps({...form.props, flag: 2});
  let calls = 0;
  await runner.runPbcAction(oldOwner, 'attachment', 'old', async () => { calls++; return 'stale'; }, () => assert.fail('old context applied'));
  assert.equal(calls, 0, 'disposed pre-reset events must not start after filter evaluation');
  form.componentWillUnmount();
});

test('desktop and mobile existing-draft saves refuse pending recognition before setting loading or writing', () => {
  const parser = require('@babel/parser');
  for (const relative of ['../src/pages/worksheet/common/recordInfo/RecordInfo.jsx', '../src/pages/Mobile/components/RecordInfo/RecordInfo.jsx']) {
    const source = fs.readFileSync(path.resolve(__dirname, relative), 'utf8');
    const ast = parser.parse(source, {sourceType: 'module', plugins: ['jsx', 'decorators-legacy', 'classProperties']});
    const declaration = ast.program.body.find(node => node.type === 'ExportDefaultDeclaration').declaration;
    const method = declaration.body.body.find(node => node.key?.name === 'saveDraftData');
    const body = method.type === 'ClassMethod' ? method.body : method.value.body;
    let writes = 0; let loading = 0;
    const api = {addWorksheetRow: () => { writes++; return {then: () => ({fail: () => {}})}; }};
    global.md = {global: {Config: {}}}; global.window = {}; global.alert = () => {};
    const save = new Function('worksheetAjax', 'worksheetApi', `return function({draftType}) ${source.slice(body.start, body.end)}`)(api, api);
    const form = {isPbcPending: () => true, getSubmitData: () => ({data: [], error: true})};
    save.call({recordform: {current: form}, customwidget: {current: form}, props: {},
      state: {recordInfo: {}, recordBase: {}}, setState: () => {loading++;}, getDraftParams: data => data}, {draftType: 'save'});
    assert.equal(writes, 0, relative);
    assert.equal(loading, 0, relative);
  }
});
