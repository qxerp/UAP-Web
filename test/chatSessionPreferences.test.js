const assert = require('assert');
const path = require('path');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('regenerator-runtime/runtime');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const Adapter = require('../src/socket/chatAdapter').default;
global.window = { md: { global: { Account: { accountId: 1 } } } };
global.localStorage = { getItem: () => '' };
window.localStorage = global.localStorage;
window.getCookie = () => '';
(async () => {
  const adapter = new Adapter();
  adapter.rememberConversation({ conversationId: 'conv', type: 'direct', directKey: '1:2' });
  const calls = [], events = [];
  adapter.on('new sticky on top', data => events.push(['pin', data]));
  adapter.on('new silence message', data => events.push(['silent', data]));
  adapter.on('session removed', data => events.push(['hide', data]));
  global.fetch = async (url, options) => {
    calls.push([url, JSON.parse(options.body)]);
    return { ok: true, json: async () => ({ data: { pinned: true, silent: true, hidden: true } }) };
  };
  const emit = (event, param) => new Promise(resolve => adapter.emit(event, param, resolve));
  await emit('sticky on top', { type: 1, value: '2', isTop: true });
  assert.deepStrictEqual(calls[0], ['/api/chat/preferences', { conversationId: 'conv', pinned: true }]);
  assert.strictEqual(events[0][1].top_info.isTop, true);
  await emit('silence message', { type: 1, value: '2', isSilent: true });
  assert.deepStrictEqual(calls[1][1], { conversationId: 'conv', silent: true });
  assert.strictEqual(events[1][1].value, '2');
  await emit('remove session', { type: 1, id: '2' });
  assert.deepStrictEqual(calls[2][1], { conversationId: 'conv', hidden: true });
  assert.deepStrictEqual(events[2][1], { id: '2', type: 1 });
  let reopened, incoming;
  adapter.on('session preferences', value => { reopened = value; });
  adapter.on('new message', value => { incoming = value; });
  await emit('operate', { contact: { id: '2', type: 1 }, isopen: true });
  assert.deepStrictEqual(calls[3][1], { conversationId: 'conv', hidden: false });
  assert.ok(reopened, 'explicit reopen must emit persisted preferences to the UI');
  assert.strictEqual(reopened.top_info.isTop, true, 'explicit reopen must restore the persisted pin without reload');
  adapter.handleEnvelope({ type: 'message.created', conversationId: 'conv', sequence: 1,
    payload: { messageId: 'incoming', senderId: '2', type: 'text', body: 'hello' } });
  assert.strictEqual(incoming.top_info.isTop, true, 'incoming restore must preserve the persisted pin');
  assert.strictEqual(incoming.isSilent, true);
  const before = events.length;
  global.fetch = async () => ({ ok: false, status: 403, json: async () => ({ code: '403', msg: 'forbidden' }) });
  const error = await emit('sticky on top', { type: 1, value: '2', isTop: false });
  assert.strictEqual(error.status, 403);
  assert.strictEqual(events.length, before, 'failed persistence must not change the local UI');
  window.subPath = '/x-nocode';
  window.location = { protocol: 'https:', hostname: 'site.example', host: 'site.example', port: '' };
  const connectCalls = [];
  global.fetch = async url => {
    connectCalls.push(url);
    const data = url.endsWith('/readiness') ? { ready: true }
      : url.endsWith('/socket-ticket') ? { websocketPath: '/chat-ws', ticket: 'opaque' }
      : [];
    return { ok: true, json: async () => ({ data }) };
  };
  global.WebSocket = class {
    constructor(url) {
      this.url = url;
    }
  };
  const prefixedAdapter = new Adapter();
  await prefixedAdapter.connect();
  assert.deepStrictEqual(connectCalls, [
    '/x-nocode/api/chat/readiness',
    '/x-nocode/api/chat/conversations?limit=100',
    '/x-nocode/api/chat/socket-ticket',
  ]);
  assert.strictEqual(prefixedAdapter.ws.url, 'wss://site.example/x-nocode/chat-ws?ticket=opaque');
  console.log('chat session preference adapter regression passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
