const assert = require('assert');
const path = require('path');
const Module = require('module');

let dialogOptions;

global._l = value => value;
global.md = {
  global: {
    Account: {
      accountId: '1',
      projectId: '11111111111',
      projects: [
        { projectId: 'stale-java-project', companyName: '旧环境' },
        { projectId: '11111111111', companyName: 'QXERP' },
      ],
    },
  },
};
global.localStorage = {
  getItem: key => (key === 'currentProjectId' ? 'stale-java-project' : null),
};

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const originalLoad = Module._load;
Module._load = function loadChatTenantSelectionDependency(request, parent, isMain) {
  if (request === 'src/components/dialogSelectUser/dialogSelectUser') {
    return {
      __esModule: true,
      default: options => {
        dialogOptions = options;
      },
    };
  }
  if (request === 'src/util') return { existAccountHint: () => {} };
  if (request === './ajax') return {};
  return originalLoad.call(this, request, parent, isMain);
};

let selectedAccounts;
const { createDiscussion } = require('../src/pages/chat/utils/group');
createDiscussion(undefined, accounts => {
  selectedAccounts = accounts;
});

assert.strictEqual(dialogOptions.SelectUserSettings.projectId, '11111111111');
assert.strictEqual(dialogOptions.SelectUserSettings.filterAll, true);
assert.strictEqual(dialogOptions.SelectUserSettings.filterFriend, true);
assert.strictEqual(dialogOptions.SelectUserSettings.filterOtherProject, true);
dialogOptions.SelectUserSettings.callback([
  {
    accountId: '26c51e23-9563-4438-a43b-a9ae2279ec58',
    userId: 1785473661033000,
    fullname: 'aaa',
  },
]);
assert.strictEqual(selectedAccounts[0].accountId, '1785473661033000');

console.log('chat tenant selection regression passed');
