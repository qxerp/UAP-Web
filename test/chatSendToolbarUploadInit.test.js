const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

let legacyUploadTokenCalls = 0;
let uploadInitializations = 0;
let uploadOptions;
let emotionOptions;

global.navigator = { userAgent: 'test' };
global.md = { global: { Account: { accountId: '1' }, FileStoreConfig: { uploadHost: '/file/upload' } } };
global.$ = () => ({
  plupload: options => {
    uploadInitializations += 1;
    uploadOptions = options;
  },
});
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const originalLoad = Module._load;
Module._load = function loadSendToolbarDependency(request, parent, isMain) {
  if (request === 'react') return React;
  if (request === 'classnames') return () => '';
  if (request === '../../utils/config' || request === '../../utils' || request === '../../utils/ajax') return {};
  if (request === '../../utils/socket') {
    return {
      fetchUploadToken: () => {
        legacyUploadTokenCalls += 1;
        return Promise.resolve({ token: 'legacy-token', key: 'legacy-key' });
      },
    };
  }
  if (request === '../../utils/constant') return {};
  if (request === '../fileConfirm/fileConfirm') return () => {};
  if (request === 'rc-trigger') return function Trigger() {};
  if (request === 'src/api/group' || request === 'src/api/chat') return {};
  if (request === '../../lib/mentionInput/js/mentionInput') return {};
  if (request === 'src/util') return { setCaretPosition: () => {}, getToken: () => Promise.resolve([]) };
  if (request === 'src/components/UploadFiles') return { errorCode: {} };
  if (request === 'src/util/expression') return { isVideo: () => false };
  if (request === 'src/components/emotion/emotion') return function Emotion(element, options) { emotionOptions = options; };
  return originalLoad.call(this, request, parent, isMain);
};

const SendToolbar = require('../src/pages/chat/components/SendToolbar').default;
const toolbar = new SendToolbar({ session: { id: 'user-2', isGroup: false } });
const browseElement = { id: 'file-user-2' };
toolbar.uploadFile = browseElement;
toolbar.initEmotion = () => {};
toolbar.setState = () => {};
toolbar.componentDidMount();

assert.strictEqual(legacyUploadTokenCalls, 0, '聊天工具栏初始化不得再请求旧 Socket.IO upload token 事件');
assert.strictEqual(uploadInitializations, 1, '聊天工具栏应直接初始化并在选中文件后通过 REST 获取真实令牌');
assert.strictEqual(uploadOptions.browse_button, browseElement, '本地文件菜单项必须是 Plupload 的文件选择触发器');

const delayed = new SendToolbar({ session: { id: 'user-3', isGroup: false } });
delayed.initEmotion = () => {};
delayed.setState = () => {};
delayed.componentDidMount();
assert.strictEqual(uploadInitializations, 1, '未生成菜单节点时不得初始化空上传器');
delayed.bindUploadElement({ id: 'file-user-3' });
assert.strictEqual(uploadInitializations, 2, '弹出菜单节点生成后必须绑定上传器');
delayed.bindUploadElement(delayed.uploadFile);
assert.strictEqual(uploadInitializations, 2, '同一节点重复 ref 回调不得重复绑定上传或粘贴事件');

global.File = { GetExt: () => 'png', isPicture: ext => ext === '.png' };
global.window = { config: { FilePath: '/wrong-legacy-bucket/' } };
const pendingUpload = { settings: {} };
uploadOptions.method.BeforeUpload(pendingUpload, {
  id: 'local-paste', token: 'short-lived-test-token', key: 'uploads/paste.png',
  serverName: '/wwwapi/file/mdpic/', fileName: 'paste.png', name: 'paste.png',
});
assert.strictEqual(pendingUpload.settings.multipart_params['x:serverName'], '/wwwapi/file/mdpic/', '必须保留上传令牌的真实存储路径，不得覆盖成旧 FilePath');

console.log('chat send toolbar upload initialization regression passed');

let failedFile;
global._l = value => value;
global.alert = () => {};
window.chatUploadErrorlocalPaste = () => { failedFile = 'localPaste'; };
uploadOptions.method.Error({}, { code: -200, file: { id: 'localPaste' } });
assert.strictEqual(failedFile, 'localPaste', 'HTTP 上传失败必须通知对应的待发送文件卡片');

failedFile = undefined;
uploadOptions.method.FileUploaded({}, { id: 'localPaste' }, { response: '{"code":500,"msg":"storage failed"}' });
assert.strictEqual(failedFile, 'localPaste', '无效成功响应不得发送空附件，必须显示失败');
failedFile = undefined;
uploadOptions.method.FileUploaded({}, { id: 'localPaste' }, { response: '<html>Bad Gateway</html>' });
assert.strictEqual(failedFile, 'localPaste', '非 JSON 响应不得抛异常后卡住进度');

let sent = 0;
delayed.props.onSendFileMsg = payload => {
  sent += 1;
  assert.strictEqual(payload.file.key, '/wwwapi/file/mdpic/paste.png');
};
failedFile = undefined;
uploadOptions.method.FileUploaded({}, { id: 'localPaste', name: 'paste.png' }, {
  response: JSON.stringify({ key: '/wwwapi/file/mdpic/paste.png', fileExt: '.png' }),
});
assert.strictEqual(sent, 1, '有效上传成功后必须只发送一次');
assert.strictEqual(failedFile, undefined, '有效成功不得显示失败');
uploadOptions.method.FileUploaded({}, { id: 'localPaste' }, { response: '{"code":500}' });
assert.strictEqual(sent, 1, '上传失败不得发送附件消息');

const stickerToolbar = new SendToolbar({session: {id: 'peer'}, onSendEmotionPicMsg: payload => {
  assert.strictEqual(payload.file.key, '/staticfiles/images/emotion/bear/01.gif', 'sticker must carry its complete static asset identity');
}});
stickerToolbar.initEmotion();
emotionOptions.onMDBearSelect('嗨', 'bear/01.gif', '/staticfiles/images/emotion/bear/01.gif');
