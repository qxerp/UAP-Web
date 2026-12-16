const assert = require('assert');
const path = require('path');
const Module = require('module');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const {
  createHomeSettingSaveQueue,
  isDisplayAppEnabled,
  reduceHomeSettingRequest,
  UPDATE_HOME_SETTING_FAILURE,
  UPDATE_HOME_SETTING_OPTIMISTIC,
  UPDATE_HOME_SETTING_SUCCESS,
} = require('../src/pages/AppHomepage/AppCenter/homeSettingReducer');

assert.strictEqual(isDisplayAppEnabled({}), true, 'the bottom application area must remain visible by default');
assert.strictEqual(isDisplayAppEnabled({ displayApp: false }), false, 'an explicit application-area switch off must be preserved');

const createState = homeSetting => ({ origin: { homeSetting }, homeSettingRequestVersions: {} });

const createDeferred = () => {
  let done;
  let failed;
  return {
    then(callback) {
      done = callback;
      return this;
    },
    fail(callback) {
      failed = callback;
      return this;
    },
    resolve(data) {
      done(data);
    },
    reject() {
      failed();
    },
  };
};

const saveCalls = [];
const saveRequests = [];
const saveResults = [];
const saveQueue = createHomeSettingSaveQueue((projectId, values) => {
  saveCalls.push({ projectId, values });
  const request = createDeferred();
  saveRequests.push(request);
  return request;
});
saveQueue.syncConfirmed('project-1', { chartCollect: true });
saveQueue.enqueue('project-1', {
  values: { chartCollect: false },
  onSuccess: () => saveResults.push('success-a'),
  onFailure: () => saveResults.push('failure-a'),
});
assert.deepStrictEqual(saveCalls, [
  { projectId: 'project-1', values: { chartCollect: false } },
]);
saveRequests[0].reject();
assert.deepStrictEqual(saveResults, ['failure-a']);

const migratedSaveCalls = [];
const migratedSaveRequests = [];
const migratedSaveQueue = createHomeSettingSaveQueue((projectId, values) => {
  migratedSaveCalls.push({ projectId, values });
  const request = createDeferred();
  migratedSaveRequests.push(request);
  return request;
});
migratedSaveQueue.syncConfirmed('project-migrated', {
  chartCollect: true,
  chartCollectScope: 1,
  rowCollect: true,
});
migratedSaveQueue.enqueue('project-migrated', {
  values: { todoDisplay: 1 },
  onSuccess: () => {},
  onFailure: () => {},
});
assert.deepStrictEqual(
  migratedSaveCalls,
  [{ projectId: 'project-migrated', values: { chartCollect: true, rowCollect: true, todoDisplay: 1 } }],
  'a later setting edit must never resend chartCollectScope from a migrated confirmed baseline',
);
migratedSaveRequests[0].resolve(true);

const migratedBaseline = reduceHomeSettingRequest(
  createState({ chartCollect: false }),
  {
    type: 'REPLACE_HOME_SETTING_BASELINE',
    value: { chartCollect: true, chartCollectScope: 1, rowCollect: true },
  },
);
assert.deepStrictEqual(migratedBaseline.origin.homeSetting, { chartCollect: true, rowCollect: true });
assert.deepStrictEqual(
  migratedBaseline.confirmedHomeSetting,
  { chartCollect: true, rowCollect: true },
  'server-loaded and confirmed settings must share the stripped migration baseline',
);

let state = createState({ chartCollect: false });
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: true },
  versions: { chartCollect: 1 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: false },
  versions: { chartCollect: 2 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_SUCCESS,
  values: { chartCollect: false },
  versions: { chartCollect: 2 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_FAILURE,
  previousValues: { chartCollect: false },
  versions: { chartCollect: 1 },
});
assert.strictEqual(
  state.origin.homeSetting.chartCollect,
  false,
  'an older failed request must not roll back a newer successful update to the same field',
);

state = createState({ chartCollect: true, rowCollect: false });
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: false },
  versions: { chartCollect: 3 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { rowCollect: true },
  versions: { rowCollect: 4 },
});
const beforeFirstSuccess = state;
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_SUCCESS,
  values: { chartCollect: false },
  versions: { chartCollect: 3 },
});
assert.notStrictEqual(state, beforeFirstSuccess, 'each successful field request must produce a state update');
assert.deepStrictEqual(state.origin.homeSetting, { chartCollect: false, rowCollect: true });
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_SUCCESS,
  values: { rowCollect: true },
  versions: { rowCollect: 4 },
});
assert.deepStrictEqual(state.origin.homeSetting, { chartCollect: false, rowCollect: true });
assert.deepStrictEqual(state.homeSettingRequestVersions, {});

state = {
  ...createState({ chartCollect: true, rowCollect: false }),
  confirmedHomeSetting: { chartCollect: true, rowCollect: false },
};
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: false },
  versions: { chartCollect: 5 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { rowCollect: true },
  versions: { rowCollect: 6 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_FAILURE,
  previousValues: { chartCollect: true },
  versions: { chartCollect: 5 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_SUCCESS,
  values: { rowCollect: true },
  versions: { rowCollect: 6 },
});
assert.deepStrictEqual(state.origin.homeSetting, { chartCollect: true, rowCollect: true });
assert.deepStrictEqual(state.confirmedHomeSetting, { chartCollect: true, rowCollect: true });

state = {
  ...createState({ chartCollect: false }),
  confirmedHomeSetting: { chartCollect: false },
};
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: true },
  versions: { chartCollect: 7 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_OPTIMISTIC,
  values: { chartCollect: false },
  versions: { chartCollect: 8 },
});
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_SUCCESS,
  values: { chartCollect: true },
  versions: { chartCollect: 7 },
});
assert.strictEqual(state.origin.homeSetting.chartCollect, false, 'older success must not overwrite newer optimistic UI');
assert.strictEqual(state.confirmedHomeSetting.chartCollect, true, 'every success must advance confirmed server state');
state = reduceHomeSettingRequest(state, {
  type: UPDATE_HOME_SETTING_FAILURE,
  previousValues: { chartCollect: true },
  versions: { chartCollect: 8 },
});
assert.strictEqual(state.origin.homeSetting.chartCollect, true);
assert.strictEqual(state.confirmedHomeSetting.chartCollect, true);

console.log('app home setting reducer contracts passed');
