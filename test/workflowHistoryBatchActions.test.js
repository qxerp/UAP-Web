const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }]],
});
const {
  getRetryableBatchIds,
  runBatchRetry,
} = require('../src/pages/workflow/WorkflowSettings/History/historyBatchActions');

const selected = [
  { id: 'stopped-1', status: 3, cause: 7777 },
  { id: 'stopped-2', status: 3, cause: 7777 },
  { id: 'failed-1', status: 4, cause: 40001 },
  { id: 'running-1', status: 1, cause: 0 },
  { id: 'archived-1', status: 3, archived: true },
  { id: 'readonly-1', status: 4, readOnly: true },
];

assert.deepStrictEqual(getRetryableBatchIds(selected), ['stopped-1', 'stopped-2', 'failed-1']);

let request;
let refreshed = false;
runBatchRetry(
  selected,
  payload => {
    request = payload;
    return Promise.resolve();
  },
  () => {
    refreshed = true;
  },
).then(() => {
  assert.deepStrictEqual(request, { sources: ['stopped-1', 'stopped-2', 'failed-1'] });
  assert.strictEqual(refreshed, true);
  console.log('workflow history batch retry regression passed');
});
