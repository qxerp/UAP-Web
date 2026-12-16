const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

function loadSettings() {
  const filename = path.resolve(__dirname, '../src/pages/widgetConfig/util/setting.js');
  const original = Module._load;
  try {
    // Only lodash is used by this boundary. Unrelated widget/DOM dependencies
    // are not initialized, while the real settings module and export execute.
    Module._load = function(name, ...args) {
      if (name === 'lodash') return original.call(this, name, ...args);
      return {};
    };
    const loaded = new Module(filename, module);
    loaded.filename = filename;
    loaded.paths = Module._nodeModulePaths(path.dirname(filename));
    loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
    return loaded.exports;
  } finally {
    Module._load = original;
  }
}

const { getAdvanceSetting } = loadSettings();
const events = [{ eventType: '1', eventActions: [{ actions: [{ actionType: '13', dataSource: 'ocr-flow' }] }] }];

test('saved array-shaped events remain visible after reload', () => {
  assert.deepEqual(getAdvanceSetting({ advancedSetting: { custom_event: events } }, 'custom_event'),
    [{ eventType: '1', eventActions: [{ actions: [{ actionType: '13', dataSource: 'ocr-flow' }] }] }]);
});

test('parsed request mapping objects retain attachment value references', () => {
  const value = { requestmap: [{ id: 'ocr', defsource: [{ cid: 'attachment' }] }] };
  assert.deepEqual(getAdvanceSetting({ advancedSetting: { mapping: value } }, 'mapping'),
    { requestmap: [{ id: 'ocr', defsource: [{ cid: 'attachment' }] }] });
});

test('legacy JSON strings and malformed/missing settings keep their contract', () => {
  assert.deepEqual(getAdvanceSetting({ advancedSetting: { custom_event: JSON.stringify(events) } }, 'custom_event'), events);
  assert.equal(getAdvanceSetting({ advancedSetting: { custom_event: 'broken' } }, 'custom_event'), '');
  assert.equal(getAdvanceSetting({}, 'custom_event'), '');
  assert.equal(getAdvanceSetting({ advancedSetting: { enabled: '0' } }, 'enabled'), 0);
});
