const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const filename = path.resolve(__dirname, '../src/pages/integration/dataIntegration/TaskCon/TaskCanvas/aggregateFunctions.js');
const loaded = new Module(filename, module);
loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
const { aggregateFunctions } = loaded.exports;

test('numeric and text columns expose counts while star only counts rows', () => {
  assert.deepEqual(aggregateFunctions(3, false, [12], [3]), ['SUM', 'MAX', 'MIN', 'AVG', 'COUNT', 'DISTINCT_COUNT']);
  assert.deepEqual(aggregateFunctions(12, false, [12], [3]), ['MAX', 'MIN', 'COUNT', 'DISTINCT_COUNT']);
  assert.deepEqual(aggregateFunctions(null, true, [12], [3]), ['COUNT']);
});
