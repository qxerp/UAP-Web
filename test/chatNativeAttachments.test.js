const assert = require('assert');
const path = require('path');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('regenerator-runtime/runtime');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const { legacyMessage } = require('../src/socket/chatAdapter');

const image = legacyMessage({ messageId: 'image-1', senderId: 'account-1', type: 'image',
  attachments: [{ fileId: 'file-id', name: 'phone.png', size: 42, mimeType: 'image/png' }] },
{ type: 'direct', peerAccountId: 'account-2' });
assert.strictEqual(Array.isArray(image.msg.files), false, 'web ImageMessage requires one file object, not an array');
assert.strictEqual(image.msg.files.url, '/wwwapi/file/view?id=file-id');
assert.strictEqual(image.msg.files.id, 'file-id');
assert.strictEqual(image.msg.files.aid, 'account-1');
assert.strictEqual(image.msg.files.name, 'phone.png');
const { legacyChatFile, normalizeChatResponse, previewChatMessages } = require('../src/socket/chatAttachments');
for (const fileId of ['/wwwapi/file/view?id=native-id', '/wwwapi/file/mdoc/pic/project/image.png']) {
  assert.strictEqual(legacyChatFile({ fileId, name: 'image.png' }, 'sender').url, fileId,
    'PC-compatible file paths must not be wrapped in a second file/view lookup');
}
const attachment = { fileId: 'file &/#?', name: 'phone.png', size: 42, mimeType: 'image/png' };
const history = [{ id: 'history-1', type: 2, from: 'account-1', msg: { con: '', files: [attachment] } }];
const normalized = normalizeChatResponse(history);
assert.strictEqual(normalized[0].msg.files.url, '/wwwapi/file/view?id=file%20%26%2F%23%3F');
assert.strictEqual(normalized[0].msg.files.size, 42);
assert.ok(Array.isArray(history[0].msg.files), 'normalization must not mutate the server response');
const legacy = { id: 'old', aid: 'sender', name: 'old.png', size: 12, url: '/existing/image.png' };
assert.deepStrictEqual(legacyChatFile(legacy, 'account-1'), legacy, 'preserve existing PC upload URLs');
assert.deepStrictEqual(normalizeChatResponse({ code: 1, data: history }).data, normalized);
assert.deepStrictEqual(previewChatMessages(undefined, history[0]), normalized, 'missing context endpoint still previews the current image');
assert.deepStrictEqual(previewChatMessages([], history[0]), normalized, 'empty context still previews the current image');
assert.deepStrictEqual(previewChatMessages([{ id: 'text', type: 1, msg: { con: 'hello' } }, ...history], history[0]), normalized);
assert.deepStrictEqual(legacyChatFile([], 'sender'), {});
const { canFallbackAttachmentPreview } = require('../src/socket/chatAttachments');
assert.strictEqual(canFallbackAttachmentPreview({ status: 404 }), true);
assert.strictEqual(canFallbackAttachmentPreview({ status: 501 }), true);
assert.strictEqual(canFallbackAttachmentPreview({ status: 401 }), false);
assert.strictEqual(canFallbackAttachmentPreview({ status: 403 }), false);
global.window = { subPath: '/x-nocode' };
for (const url of ['/wwwapi/file/view?id=native-id', '/nocode/wwwapi/file/view?id=native-id', '/x-nocode/wwwapi/file/view?id=native-id']) {
  assert.strictEqual(legacyChatFile({ fileId: url }, 'sender').url, '/x-nocode/wwwapi/file/view?id=native-id');
}
assert.strictEqual(legacyChatFile({ fileId: 'native-id' }, 'sender').url, '/x-nocode/wwwapi/file/view?id=native-id');
assert.strictEqual(legacyChatFile({ url: 'https://cdn.example/image.png' }, 'sender').url, 'https://cdn.example/image.png');
delete global.window;
console.log('native attachment realtime contract passed');
