const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const filename = path.resolve(__dirname, '../src/pages/integration/dataIntegration/TaskCon/batchSchedule.js');
const loaded = new Module(filename, module);
loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
const { isBatchFlow, intervalSchedule, readBatchSchedule } = loaded.exports;
test('enhanced flows expose scheduling regardless of source or destination', () => {
  assert.equal(isBatchFlow({ flowNodes: { a: { nodeType: 'JOIN' } } }), true);
  assert.equal(isBatchFlow({ flowNodes: { a: { nodeType: 'SOURCE_TABLE' } } }), false);
});
test('minute interval and manual config round trip without incremental pull fields', () => {
  const config = intervalSchedule(1);
  assert.deepEqual(config, { cronExpression: '0 */1 * * * *' });
  assert.deepEqual(readBatchSchedule({ captureRollPullConfig: config }), { mode: 'interval', minutes: 1 });
  assert.deepEqual(readBatchSchedule({}), { mode: 'manual', minutes: 1 });
  assert.deepEqual(intervalSchedule(60), { cronExpression: '0 0 * * * *' });
  assert.throws(() => intervalSchedule(0));
  assert.throws(() => intervalSchedule(45));
});
