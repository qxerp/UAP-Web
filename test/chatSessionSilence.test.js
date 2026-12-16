const assert = require('assert');
const path = require('path');
const Module = require('module');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
global._l = v => v;
global.md = { global: { Account: { accountId: '1' } } };
global.localStorage = { getItem: () => null };
global.window = { localStorage: global.localStorage };
const load = Module._load;
Module._load = function (id, parent, main) {
  if (id === 'src/util') return { htmlDecodeReg: v => v };
  if (id === 'src/components/emotion/emotion') return { parse: v => v };
  return load.call(this, id, parent, main);
};
const utils = require('../src/pages/chat/utils');
const actions = require('../src/pages/chat/redux/actions');
let sounds = 0, titles = 0;
utils.playReceiveAudio = () => sounds++;
utils.flashTitle = () => titles++;
utils.sessionListScrollTop = () => {};
for (const group of [false, true]) for (const silent of [true, false]) {
  sounds = 0; titles = 0;
  const state = { chat: { currentSession: {}, currentSessionList: [], messages: {}, isWindow: false,
    sessionList: [{ value: '2', name: 'Peer', count: 0, isSilent: silent, msg: { con: '' }, top_info: {} }] } };
  const output = [];
  const dispatch = action => typeof action === 'function' ? action(dispatch, () => state) : output.push(action);
  const action = group ? actions.newGroupMessage : actions.newUserMessage;
  dispatch(action({ id: 'incoming', from: '2', to: group ? '2' : '1', uname: 'Peer', isPush: true, msg: { con: 'hello' }, time: new Date().toISOString() }));
  const update = output.find(action => action.type === 'SET_SESSION_LIST');
  assert.strictEqual(update.result[0].count, 1, 'silent messages still increment unread counts');
  assert.strictEqual(update.result[0].msg.con, 'Peer: hello');
  assert.strictEqual(sounds, silent ? 0 : 1);
  assert.strictEqual(titles, silent ? 0 : 1);
}
console.log('chat silence preserves unread delivery without sound regression passed');
