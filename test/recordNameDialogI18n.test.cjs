const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadModule } = require('./raven-builder-go/load-module.cjs');

function dialogFixture(language, entityName) {
  const catalog = {};
  vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), catalog);
  const translate = key => catalog.translations[key] || key;
  global._l = translate;
  const helper = loadModule('src/utils/worksheetI18n.js');
  const calls = [];
  const worksheetApi = { updateEntityName: args => {
    calls.push(args);
    return { then: callback => { callback(true); return { fail: () => {} }; } };
  } };
  const loaded = { exports: {} };
  const filename = 'src/pages/worksheet/common/SheetSetName/SheetSetName.jsx';
  const dependencies = {
    'src/utils/worksheetI18n': helper,
    'src/api/worksheet': worksheetApi,
    'ming-ui': { Dialog: props => React.createElement('div', null, props.children) },
    'ming-ui/components/Input': props => React.createElement('input', { value: props.value, readOnly: true }),
  };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module: loaded, exports: loaded.exports, _l: translate, alert: () => {},
    require: name => Object.prototype.hasOwnProperty.call(dependencies, name) ? dependencies[name] : name.endsWith('.less') ? {} : require(name),
  });
  const props = { entityName, worksheetId: 'sheet', projectId: 'org', visible: true, onHide: () => {}, updateSheetInfo: () => {} };
  return { dialog: new loaded.exports.default(props), props, calls };
}

test('English record-name dialog displays Record for saved Chinese default and empty metadata', () => {
  for (const value of ['记录', '', undefined]) {
    const { dialog, props, calls } = dialogFixture('en', value);
    assert.equal(dialog.state.entityName, 'Record');
    assert.match(renderToStaticMarkup(dialog.render()), /value="Record"/);
    assert.equal(props.entityName, value);
    assert.equal(calls.length, 0);
  }
});

test('record-name dialog preserves custom Chinese and English business names', () => {
  for (const value of ['客户', 'Inspection']) {
    const { dialog } = dialogFixture('en', value);
    assert.equal(dialog.state.entityName, value);
  }
});

test('confirming the unchanged localized default does not rewrite historical metadata', () => {
  const { dialog, calls } = dialogFixture('en', '记录');
  dialog.handleSave();
  assert.equal(calls.length, 0);
});

test('explicitly editing the name still saves the custom value', () => {
  const { dialog, calls } = dialogFixture('en', '记录');
  dialog.state.entityName = 'Customer';
  dialog.handleSave();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].entityName, 'Customer');
  assert.equal(calls[0].worksheetId, 'sheet');
});
