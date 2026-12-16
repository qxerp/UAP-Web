const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const babel = require('babel-core');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });
const helpers = require('../src/socket/chatAttachments');

function load(relative, imports, globals = {}) {
  const filename = path.join(__dirname, '..', relative);
  const code = babel.transform(fs.readFileSync(filename, 'utf8'), {
    babelrc: false, presets: [['env', { modules: 'commonjs' }], 'react', 'stage-2'], filename,
  }).code;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, require: name => {
      if (Object.prototype.hasOwnProperty.call(imports, name)) return imports[name];
      throw new Error(`Unexpected import: ${name}`);
    }, ...globals,
  }, { filename });
  return module.exports;
}

const wire = [{ id: 'mobile-image', from: 'user-1', type: 2,
  msg: { con: '', files: [{ fileId: 'stored-image', name: 'phone.png', size: 42, mimeType: 'image/png' }] } }];

test('history HTTP dataFilter converts native attachments before ImageMessage receives them', () => {
  let options;
  const api = load('src/pages/chat/utils/ajax.js', {
    'src/api/group': {}, 'src/api/user': {}, 'src/api/chat': {}, 'src/api/addressBook': {},
    'src/api/invitation': {}, 'src/api/post': {}, './constant': { SESSIONTYPE_USER: 1, SESSIONTYPE_GROUP: 2 },
    './config': { MSG_LENGTH_MORE: 20 }, 'src/util/pssId': { getPssId: () => 'test-token' },
    'src/socket/chatAttachments': helpers, './attachments': require('../src/pages/chat/utils/attachments'),
  }, { _: require('lodash'), window: {}, sessionStorage: { getItem: () => null }, $: { ajax: value => { options = value; return Promise.resolve([]); } } });
  api.getMessage({ type: 1, id: 'user-2' });
  const messages = JSON.parse(options.dataFilter(JSON.stringify(wire), 'json'));
  assert.equal(messages[0].msg.files.url, '/wwwapi/file/view?id=stored-image');
  assert.equal(Array.isArray(messages[0].msg.files), false);
});

test('actual ImageMessage renders a thumbnail for a native-uploaded file', async () => {
  const Component = load('src/pages/chat/components/Message/ImageMessage/index.js', {
    react: require('react'), classnames: require('classnames'), './index.less': {},
    '../../../utils/': { scrollEnd: () => {} }, '../MessageToolbar': { handleMessageFilePreview: () => {} },
    '../../../utils/attachments': require('../src/pages/chat/utils/attachments'),
    'src/components/previewAttachments/previewAttachments': () => {}, 'ming-ui/components/LoadDiv': () => null,
  }).default;
  const message = helpers.normalizeChatResponse(wire)[0];
  const view = new Component({ session: { id: 'peer' }, message });
  let loaded;
  view.handleLoadImage = url => { loaded = url; return Promise.resolve(); };
  view.setState = (update, callback) => { Object.assign(view.state, update); if (callback) callback(); };
  view.componentDidMount();
  await Promise.resolve();
  assert.equal(loaded, '/wwwapi/file/view?id=stored-image&imageView2/2/w/200/q/100');
  assert.equal(view.state.loading, true);
  const image = view.render().props.children[1];
  assert.equal(image.type, 'img');
  assert.equal(image.props.src, loaded);
  assert.equal(image.props.alt, 'phone.png');
  view.componentWillUnmount();
});
