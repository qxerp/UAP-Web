const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});
global._l = text => text;

const { getFilterText } = require('../src/pages/workflow/WorkflowSettings/utils');

assert.strictEqual(getFilterText({ enumDefault: 1 }, '33'), '是其中一个%03079');
assert.strictEqual(getFilterText({ type: 29, enumDefault: '1' }, 34), '不是任何一个%03077');
assert.strictEqual(getFilterText({ type: 29, enumDefault: 0 }, '33'), '包含其中一个%03082');
assert.strictEqual(getFilterText({}, '34'), '不包含任何一个%03083');
