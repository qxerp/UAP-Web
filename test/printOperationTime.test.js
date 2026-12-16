const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});
const { formatOperationTime } = require('../src/pages/Print/format');

assert.strictEqual(formatOperationTime('2026-08-01T03:41:22.123Z'), '2026-08-01 11:41:22');
assert.strictEqual(formatOperationTime(1785555682123), '2026-08-01 11:41:22');
assert.strictEqual(formatOperationTime(''), '');
assert.strictEqual(formatOperationTime('not-a-date'), 'not-a-date');

console.log('print operation time formatting regression passed');
