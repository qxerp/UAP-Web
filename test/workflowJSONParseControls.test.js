const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});
global._l = text => text;

const { normalizeJSONParseControls } = require('../src/pages/workflow/WorkflowSettings/utils');

assert.strictEqual(typeof normalizeJSONParseControls, 'function');
assert.deepStrictEqual(normalizeJSONParseControls(null), []);
assert.deepStrictEqual(normalizeJSONParseControls(undefined), []);
assert.deepStrictEqual(normalizeJSONParseControls([{ controlId: 'field-1' }]), [{ controlId: 'field-1', dataSource: '' }]);
assert.deepStrictEqual(
  normalizeJSONParseControls([{ controlId: 'field-1', jsonPath: '$.a', dataSource: '' }]),
  [{ controlId: 'field-1', jsonPath: '$.a', dataSource: '' }],
);

console.log('workflow JSON parse controls regression passed');
