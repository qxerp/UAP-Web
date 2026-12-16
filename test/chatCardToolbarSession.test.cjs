const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const path = require('node:path');
const file = path.resolve(__dirname, '../src/pages/chat/components/CardToolbar/index.js');
const moduleObject = { exports: {} };
vm.runInNewContext(esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
  module: moduleObject, exports: moduleObject.exports,
  require: name => {
    if (name.endsWith('.less')) return {};
    if (name === '../../utils/constant') return { SESSIONTYPE_GROUP: 2, SESSIONTYPE_USER: 1 };
    if (['../../utils/config', '../../utils/cardSender', 'src/api/taskCenter', 'src/api/calendar'].includes(name)) return {};
    if (name === 'rc-trigger') return () => null;
    return require(name);
  },
});
const CardToolbar = moduleObject.exports.default;

test('new discussion group with flat projectId renders without a nested project object', () => {
  const session = { id: 'group-1', isGroup: true, projectId: 'org-1', avatar: 'group.png' };
  const toolbar = new CardToolbar({ session });
  assert.equal(toolbar.acceptor.projectId, 'org-1');
  assert.equal(toolbar.acceptor.id, 'group-1');
  assert.equal(toolbar.acceptor.type, 2);
  assert.match(renderToStaticMarkup(React.createElement(CardToolbar, { session })), /ChatPanel-addToolbar/);
});

test('card recipient supports legacy nested project and personal sessions', () => {
  const legacy = new CardToolbar({ session: { id: 'group-2', isGroup: true, project: { projectId: 'legacy-org' } } });
  assert.equal(legacy.acceptor.projectId, 'legacy-org');
  const user = new CardToolbar({ session: { id: 'user-1', isGroup: false } });
  assert.equal(user.acceptor.projectId, '');
  assert.equal(user.acceptor.type, 1);
});

test('flat organization identity takes precedence over a legacy nested value', () => {
  const toolbar = new CardToolbar({ session: { id: 'group-3', isGroup: true, projectId: 'org-current', project: { projectId: 'org-old' } } });
  assert.equal(toolbar.acceptor.projectId, 'org-current');
});
