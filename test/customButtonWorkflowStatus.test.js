const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2'],
});

const {
  CUSTOM_BUTTON_STATUS_TIMEOUT,
  attachCustomButtonRequestHandlers,
  canHandleCustomButtonStatus,
  getCustomButtonRecordRefreshDelays,
  createCustomButtonPushUniqueId,
  releaseCustomButtonDisabledState,
  shouldReleaseCustomButton,
} = require('../src/pages/worksheet/common/recordInfo/RecordForm/customButtonStatus');

assert.strictEqual(shouldReleaseCustomButton('running'), false);
assert.strictEqual(shouldReleaseCustomButton('accepted'), true);
assert.strictEqual(shouldReleaseCustomButton('success'), true);
assert.strictEqual(shouldReleaseCustomButton('failure'), true);
assert.strictEqual(canHandleCustomButtonStatus('running', 'accepted'), true);
assert.strictEqual(canHandleCustomButtonStatus('accepted', 'success'), true);
assert.strictEqual(canHandleCustomButtonStatus('accepted', 'failure'), true);
assert.strictEqual(canHandleCustomButtonStatus(undefined, 'success'), false);
assert.deepStrictEqual(getCustomButtonRecordRefreshDelays('accepted'), [500, 1500, 3000, 6000, 12000]);
assert.deepStrictEqual(getCustomButtonRecordRefreshDelays('success'), [0]);
assert.deepStrictEqual(getCustomButtonRecordRefreshDelays('failure'), []);
assert.ok(CUSTOM_BUTTON_STATUS_TIMEOUT > 0 && CUSTOM_BUTTON_STATUS_TIMEOUT <= 30000);
assert.strictEqual(
  createCustomButtonPushUniqueId('browser-1__{"old":true}', 'request-1'),
  'browser-1__{"customButtonRequestId":"request-1"}',
);
assert.deepStrictEqual(
  releaseCustomButtonDisabledState({ 'button-1': true, 'button-2': true }, 'button-1'),
  { 'button-2': true },
);

let succeeded = false;
let failed = false;
const legacyDeferred = {
  then(onSuccess, onFailure) {
    assert.strictEqual(typeof onFailure, 'function');
    onSuccess(true);
    return { legacyThenResult: true };
  },
};
assert.doesNotThrow(() =>
  attachCustomButtonRequestHandlers(
    legacyDeferred,
    () => {
      succeeded = true;
    },
    () => {
      failed = true;
    },
  ),
);
assert.strictEqual(succeeded, true);
assert.strictEqual(failed, false);

console.log('custom button workflow status regression passed');
