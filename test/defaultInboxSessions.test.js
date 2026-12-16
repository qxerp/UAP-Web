const assert = require('assert');
const path = require('path');
const Module = require('module');

global._l = value => value;
global.md = { global: { Account: { accountId: 'account-1' } } };
global.localStorage = { getItem: () => null };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const originalLoad = Module._load;
Module._load = function loadChatActionsDependency(request, parent, isMain) {
  if (request === '../utils/ajax' || request === '../utils/socket') return {};
  if (request === '../utils/config') return {};
  if (request === 'src/util') return { htmlDecodeReg: value => value };
  if (request === 'src/components/emotion/emotion') return { parse: value => value };
  return originalLoad.call(this, request, parent, isMain);
};

const { setSessionList } = require('../src/pages/chat/redux/actions');
const action = setSessionList([
  {
    value: 'group-1',
    type: 2,
    name: '巡检群',
    logo: '',
    count: 0,
    isSilent: false,
    isPush: true,
    top_info: { isTop: false },
    msg: { con: '' },
    time: '2026-08-12 07:23:45.123',
  },
]);

assert.deepStrictEqual(
  action.result.map(item => item.value),
  ['group-1'],
  '聊天会话列表只应包含服务端返回的真实会话',
);

console.log('real chat sessions regression passed');
