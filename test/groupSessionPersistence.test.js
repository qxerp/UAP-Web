const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('regenerator-runtime/runtime');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const ChatWebSocketAdapter = require('../src/socket/chatAdapter').default;

(async () => {
  const adapter = new ChatWebSocketAdapter();
  global.localStorage = { getItem: () => '' };
  global.window = { localStorage: global.localStorage, getCookie: () => '' };
  global.fetch = async () => ({ ok: true, json: async () => ({ data: { hidden: false } }) });
  let ensuredConversation;
  adapter.ensureConversation = (isGroup, id) => {
    ensuredConversation = [isGroup, id];
    return Promise.resolve({ conversationId: 'conversation-1', groupId: id, type: 'group' });
  };

  const result = await new Promise(resolve => {
    adapter.emit('operate', { contact: { id: 'group-1', type: 2 }, isopen: true }, resolve);
  });

  assert.deepStrictEqual(ensuredConversation, [true, 'group-1']);
  assert.strictEqual(result.conversationId, 'conversation-1');
  console.log('group session persistence regression passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
