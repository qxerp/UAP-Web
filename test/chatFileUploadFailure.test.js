const assert = require('assert');
const path = require('path');
const Module = require('module');
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
require.extensions['.less'] = () => {};
const load = Module._load;
Module._load = function (id, parent, main) {
  if (id === '../MessageToolbar') return { handleMessageFilePreview: () => {} };
  if (id === 'src/components/previewAttachments/previewAttachments') return () => {};
  if (id === 'src/util') return { formatFileSize: () => '', getClassNameByExt: () => '' };
  return load.call(this, id, parent, main);
};
global.File = { GetExt: () => 'png' };
global.window = {};
global._l = value => value;
const FileMessage = require('../src/pages/chat/components/Message/FileMessage').default;
const card = new FileMessage({ message: { isPrepare: true, msg: { files: { id: 'paste', name: 'paste.png' } } } });
card.setState = (update, cb) => { Object.assign(card.state, update); if (cb) cb(); };
card.componentDidMount();
window.chatUploadProgresspaste(100);
assert.strictEqual(typeof window.chatUploadErrorpaste, 'function', '待发送文件必须监听上传失败');
window.chatUploadErrorpaste();
const tree = JSON.stringify(card.render());
assert.ok(tree.includes('上传失败'), '失败必须显示明确错误');
assert.ok(!tree.includes('Message-fileProgress'), '失败后不得继续显示 100% 进度条');
card.componentWillUnmount();
for (const prefix of ['chatBeforeUpload', 'chatUploadProgress', 'chatUploadError']) {
  assert.strictEqual(window[`${prefix}paste`], undefined, '卸载必须清理文件回调');
}
console.log('chat file upload failure regression passed');
