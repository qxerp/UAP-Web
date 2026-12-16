const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const files = [
  'src/pages/worksheet/common/Sheet/SheetMoreOperate.jsx',
  'src/pages/worksheet/common/Sheet/SheetHeader.jsx',
  'src/pages/worksheet/common/SheetSetName/SheetSetName.jsx',
];
for (const language of ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko']) {
  test(`worksheet header and menus have complete ${language} translations`, () => {
    const context = {};
    vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), context);
    for (const file of files) {
      for (const match of fs.readFileSync(file, 'utf8').matchAll(/_l\('([^']+)'/g)) assert.ok(context.translations[match[1]], `${language}: ${match[1]}`);
    }
    global._l = key => context.translations[key] || key;
    const { getWorksheetRecordName } = loadModule('src/utils/worksheetI18n.js');
    assert.equal(getWorksheetRecordName('记录'), context.translations['记录']);
    assert.equal(getWorksheetRecordName(''), context.translations['记录']);
    assert.equal(getWorksheetRecordName('验收单'), '验收单');
    assert.equal(getWorksheetRecordName('记录', 'Inspection'), 'Inspection');
    if (language === 'en') {
      assert.equal(context.translations['查看工作流'], 'View workflows');
      assert.equal(context.translations['共0行'], '0 rows in total');
    }
  });
}
