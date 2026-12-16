const assert = require('assert');
require('regenerator-runtime/runtime');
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

const ChatAdapter = require('../src/socket/chatAdapter').default;
global.window.md = global.md;
global.$ = () => ({ data: () => true });
utils.scrollEnd = () => {};
const adapter = new ChatAdapter();
adapter.rememberConversation({ conversationId: 'conversation-1', type: 'group', groupId: 'group-1' });
const state = { chat: { currentSession: { value: 'group-1' }, currentSessionList: [], isWindow: false,
  messages: { 'group-1': [] }, sessionList: [{ value: 'group-1', name: 'Discussion', isSilent: false, msg: { con: '' }, top_info: {} }] } };
const output = [];
const dispatch = action => typeof action === 'function' ? action(dispatch, () => state) : output.push(action);
adapter.on('new group message', message => dispatch(actions.newGroupMessage(message)));
for (const id of ['message-1', 'message-2']) {
  adapter.handleEnvelope({ type: 'message.created', conversationId: 'conversation-1', sequence: output.length + 1,
    payload: { messageId: id, senderId: '2', clientMessageId: id, type: 'text', body: 'incoming '+id, createdAt: '2026-11-10T15:00:00Z' } });
}
const additions = output.filter(action => action.type === 'ADD_MESSAGE');
assert.strictEqual(additions.length, 2, 'each pushed message must reach the open conversation');
assert.deepStrictEqual(additions.map(action => action.result.id), ['message-1','message-2']);
assert.ok(additions.every(action => action.id === 'group-1'));
assert.strictEqual(additions[1].result.msg.con, 'incoming message-2');
console.log('Realtime envelopes update open group history without refresh');
