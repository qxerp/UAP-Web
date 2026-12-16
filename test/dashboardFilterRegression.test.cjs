const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const esbuild = require('esbuild');

function loadComponent(relative, mocks) {
  const filename = path.resolve(__dirname, '../src', relative);
  const original = Module._load;
  try {
    Module._load = function (name, ...args) {
      return Object.hasOwn(mocks, name) ? mocks[name] : original.call(this, name, ...args);
    };
    const mod = new Module(filename, module);
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), {
      loader: 'jsx',
      format: 'cjs',
      jsx: 'transform',
    }).code, filename);
    return mod.exports.default;
  } finally {
    Module._load = original;
  }
}

test('embedded text filter renders with absent or null advanced settings', () => {
  global._l = text => text;
  const Text = loadComponent('pages/worksheet/common/Sheet/QuickFilter/Inputs/Text.jsx', {
    'ming-ui': { Input: ({ placeholder }) => React.createElement('input', { placeholder }) },
    antd: { Tooltip: ({ children }) => children },
    'src/pages/widgetConfig/config/widget': { WIDGETS_TO_API_TYPE_ENUM: {} },
    'worksheet/common/WorkSheetFilter/enum': { FILTER_CONDITION_TYPE: { START: 1, END: 2 } },
    '../PasteDialog': () => null,
  });
  for (const advancedSetting of [undefined, null, {}, { limit: '4' }]) {
    const html = renderToStaticMarkup(React.createElement(Text, { filterType: 1, advancedSetting }));
    assert.match(html, /placeholder=/);
  }
});

test('editing an option chart filter updates the configuration without looking up a saved filter', () => {
  const Filter = loadComponent('pages/Statistics/components/ChartSetting/components/Filter.js', {
    'ming-ui': {},
    'react-dnd-latest': {},
    'src/pages/worksheet/common/WorkSheetFilter/common/SingleFilter': () => null,
    'src/pages/worksheet/common/WorkSheetFilter/util': {},
    'statistics/common': { isTimeControl: () => false },
    'src/api/worksheet': { getWorksheetFilterById() { throw new Error('Unsaved filter must not use the saved-filter endpoint'); } },
  });
  let changed;
  const filter = new Filter({ filterItem: [], worksheetInfo: {}, onChangeFilterItem: (...args) => { changed = args; } });
  filter.setState = value => Object.assign(filter.state, value);
  filter.saveFilter([{ controlId: 'state', dataType: 11, spliceType: 1, filterType: 2, values: ['accepted'], folded: true }]);
  assert.deepEqual(changed[1], [{ controlId: 'state', dataType: 11, spliceType: 1, filterType: 2, values: ['accepted'] }]);
});
