const assert = require('assert');

const { isChatWebSocketPath } = require('../CI/chatWebSocketPaths');

assert.strictEqual(isChatWebSocketPath('/chat-ws'), true);
assert.strictEqual(isChatWebSocketPath('/chat-ws?ticket=opaque'), true);
assert.strictEqual(isChatWebSocketPath('/notice-ws'), false);
assert.strictEqual(isChatWebSocketPath('/chat-ws-extra'), false);

console.log('chat websocket proxy path regression passed');
