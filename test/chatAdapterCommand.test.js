const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('regenerator-runtime/runtime');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const { buildSendCommand, legacyMessage } = require('../src/socket/chatAdapter');

const conversation = { conversationId: 'conversation-1' };
const first = buildSendCommand({ waitingid: 'retry-key', msg: 'hello' }, conversation);
const retry = buildSendCommand({ waitingid: 'retry-key', msg: 'hello' }, conversation);
assert.deepStrictEqual(first, retry);
assert.strictEqual(first.clientMessageId, 'retry-key');
assert.strictEqual(first.type, 'text');

const file = buildSendCommand({
  waitingid: 'file-key',
  msg: 'attachment',
  file: { id: 'file-1', name: 'report.pdf', size: 10, mimeType: 'application/pdf' },
  refer: { msgid: 'message-1' },
}, conversation);
assert.strictEqual(file.type, 'file');
assert.strictEqual(file.attachments[0].fileId, 'file-1');
assert.strictEqual(file.replyMessageId, 'message-1');

const image = buildSendCommand({
  waitingid: 'paste-key', type: 2, msg: '[图片]',
  file: { id: 'plupload-temp', key: 'uploads/screenshot.png', serverName: '/wwwapi/file/mdpic/', name: 'screenshot.png', size: 42 },
}, conversation);
assert.strictEqual(image.type, 'image', 'pasted pictures must remain image messages');
assert.strictEqual(image.attachments[0].fileId, '/wwwapi/file/mdpic/uploads/screenshot.png', 'persist storage identity, not the browser upload id');
const restored = legacyMessage({ messageId: 'image-1', type: 'image', attachments: image.attachments }, conversation);
assert.strictEqual(restored.msg.files.url, '/wwwapi/file/mdpic/uploads/screenshot.png', 'socket echo must restore the image URL');
assert.strictEqual(restored.msg.files.name, 'screenshot.png');

const card = legacyMessage(
  {
    messageId: 'message-card',
    senderId: 'account-1',
    type: 'card',
    body: '',
    card: { md: 'kcfile', entityid: 'file-1', title: '巡检.xlsx' },
  },
  { type: 'direct', peerAccountId: 'account-2' },
);
assert.strictEqual(card.type, 5);
assert.deepStrictEqual(card.card, { md: 'kcfile', entityid: 'file-1', title: '巡检.xlsx' });

console.log('chat adapter command regression passed');

const namedMessage = legacyMessage({messageId:'named', senderId:'4688496868311056', senderName:'李建潮', type:'text',body:'hello'}, {type:'group',groupId:'g'});
assert.strictEqual(namedMessage.uname, '李建潮');
assert.strictEqual(namedMessage.from, '4688496868311056');

const fullPath = '/wwwapi/file/mdoc/pic/111/20261111/screenshot.png';
const completeUpload = buildSendCommand({ type: 2, file: { id: 'tmp', key: fullPath, serverName: '/wwwapi/file/mdoc/', name: 'screenshot.png' } }, conversation);
assert.strictEqual(completeUpload.attachments[0].fileId, fullPath, '上传返回完整 key 时不得再次拼接存储前缀');
const { normalizeChatFile } = require('../src/pages/chat/utils/attachments');
assert.strictEqual(normalizeChatFile({ fileId: '/wwwapi/file/mdoc/' + fullPath.slice(1) }).url, fullPath, '历史重复前缀应恢复真实预览地址');
assert.strictEqual(normalizeChatFile({ key: fullPath, serverName: '/wwwapi/file/mdoc/' }).url, fullPath);

for (const asset of ['/staticfiles/images/emotion/bear/01.gif', '/staticfiles/images/emotion/aru/06.png']) {
  const sticker = buildSendCommand({waitingid: 'sticker', type: 2, msg: '[表情]', file: {key: asset, name: '[表情]', isEmotion: true}}, conversation);
  assert.strictEqual(sticker.type, 'image');
  assert.strictEqual(sticker.attachments.length, 1);
  assert.strictEqual(sticker.attachments[0].fileId, asset);
  assert.strictEqual(legacyMessage({messageId:'sticker',type:'image',attachments:sticker.attachments}, conversation).msg.files.url, asset,
    'stored sticker must restore its static URL after echo or reload');
}
