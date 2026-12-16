const assert = require('assert');
const path = require('path');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('regenerator-runtime/runtime');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const Adapter = require('../src/socket/chatAdapter').default;

(async () => {
  for (const self of [1, '1']) {
    global.window = { md: { global: { Account: { accountId: self } } } };
    const adapter = new Adapter();
    const conversation = adapter.rememberConversation({ conversationId: 'conv', type: 'direct', directKey: '1:2', sequence: 5 });
    assert.equal(conversation.peerAccountId, '2');
    global.fetch = () => { throw new Error('cached peer must not create a new direct conversation'); };
    let marked;
    adapter.send = (event, body, callback) => { marked = body; callback(null, true); };
    await new Promise((resolve, reject) => adapter.emit('clear unread', { type: 1, id: '2' }, err => err ? reject(err) : resolve()));
    assert.equal(marked.conversationId, 'conv');
  }
  delete global.window; delete global.fetch;
  console.log('Direct identity numeric/string read receipt regression passed');
})().catch(err => { console.error(err); process.exitCode = 1; });
