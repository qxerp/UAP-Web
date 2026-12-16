const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('application creation exposes Excel and removes AI creation', () => {
  const menu = read('src/pages/AppHomepage/AppCenter/components/AddAppItem.jsx');
  const first = read('src/pages/AppHomepage/AppCenter/components/CreateFirstApp.jsx');

  assert.match(menu, /id: 'importExcelCreateApp'/);
  assert.doesNotMatch(menu, /id: 'aiCreate'/);
  assert.doesNotMatch(menu, /title=\{_l\('AI创建'\)\}/);
  assert.match(menu, /createType="app"/);
  assert.match(first, /type: 'excel_create'/);
  assert.match(first, /createType="app"/);
});

test('Excel preview uses each inferred column type', () => {
  const dialog = read('src/pages/worksheet/components/DialogImportExcelCreate/index.js');

  assert.match(dialog, /DEFAULT_DATA\[enumWidgetType\[it\.type\]\]/);
  assert.doesNotMatch(dialog, /DEFAULT_DATA\[enumWidgetType\[item\.type\]\]/);
  assert.match(dialog, /defaultData\.options = it\.inferredOptions/);
});

test('Excel application creation extracts appId and preserves it for additional sheets', () => {
  const dialog = read('src/pages/worksheet/components/DialogImportExcelCreate/index.js');

  assert.match(dialog, /_.isObject\(res\.data\) \? res\.data\.appId \|\| res\.data\.id : res\.data/);
  assert.match(dialog, /this\.importMore\(appId\)/);
  assert.match(dialog, /appId: createdAppId \|\| appInfo\.appId/);
  assert.doesNotMatch(dialog, /updateAppInfo\(\{ \.\.\.this\.props\.appInfo, appId: res\.data \}\)/);
});
