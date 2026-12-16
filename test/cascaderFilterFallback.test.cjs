const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
function harness(filters, topFilters = []) {
  const calls = [];
  const original = Module._load;
  const mocks = {
    'src/api/worksheet': { getFilterRows(args) { calls.push(args); return { then() {}, abort() {} }; } },
    'src/pages/worksheet/common/WorkSheetFilter/util': { getFilter: ({ filterKey }) => filterKey === 'topfilters' ? topFilters : filters },
    'worksheet/util': { checkCellIsEmpty: value => !value },
    'src/pages/worksheet/components/CellControls/renderText': () => '',
    'ming-ui': {}, 'antd': {}, 'antd-mobile': {}, '../../tools/config': {},
    'src/util': {}, 'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js': {},
  };
  global.safeParse = value => JSON.parse(value || '[]');
  try {
    Module._load = function(name, ...args) { return Object.hasOwn(mocks, name) ? mocks[name] : original.call(this, name, ...args); };
    const filename = path.resolve(__dirname, '../src/components/newCustomFields/widgets/Cascader/index.jsx');
    const mod = new Module(filename, module);
    mod.paths = Module._nodeModulePaths(path.dirname(filename));
    mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
    const widget = new mod.exports.default({ value: '', dataSource: 'places', advancedSetting: { topshow: '3' } });
    widget.setState = update => Object.assign(widget.state, update);
    return { widget, calls };
  } finally { Module._load = original; }
}
test('unresolved cascader filters never become an unrestricted request', () => {
  for (const [filters, top] of [[false, []], [[], false]]) {
    const { widget, calls } = harness(filters, top);
    widget.loadData();
    assert.equal(calls.length, 0);
    assert.deepEqual(widget.state.options, []);
  }
});
test('resolved parent filter is sent unchanged', () => {
  const filter = [{ controlId: 'parent', filterType: 51, values: ['hainan'] }];
  const { widget, calls } = harness(filter);
  widget.loadData();
  assert.deepEqual(calls[0].filterControls, filter);
});
