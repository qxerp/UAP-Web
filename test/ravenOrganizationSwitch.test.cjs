const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { EventEmitter } = require('node:events');
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
const esbuild = require('esbuild');
const jsdom = require('jsdom');
const { loadModule } = require('./raven-builder-go/load-module.cjs');

test('Changing organization remounts Raven with selected scope and releases the old session', async () => {
  const document = jsdom.jsdom('<div id="root"></div>', { url: 'https://example.test' });
  const win = document.defaultView;
  let selected = '22';
  Object.defineProperty(win, 'localStorage', { value: { getItem: () => selected } });
  global.window = win;
  global.document = document;
  const events = new EventEmitter();
  const scopes = [];
  const released = [];
  function BuilderBoundary({ base }) {
    React.useEffect(() => {
      scopes.push(base.projectId);
      return () => released.push(base.projectId);
    }, []);
    return React.createElement('div', null, base.projectId);
  }
  const source = fs.readFileSync('src/components/Mingo/Entry.jsx', 'utf8');
  const code = esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code;
  const module = { exports: {} };
  const requireDependency = name => {
    if (name === 'react') return React;
    if (name === 'src/util') return { emitter: events };
    if (name === './ChatBot/enum') return { MINGO_TASK_TYPE: { MINGDAO_HELP_ASSISTANT: 'help' } };
    if (name === './ravenBuilderGate') return { isRavenBuilderGoEnabled: () => true };
    if (name.endsWith('/organizationScope')) return loadModule('src/components/Mingo/modules/RavenBuilderGo/organizationScope.js');
    if (name === './modules/RavenBuilderGo') return { default: BuilderBoundary, __esModule: true };
    return { default: () => null, __esModule: true };
  };
  vm.runInNewContext(code, { module, exports: module.exports, require: requireDependency, window: win, md: { global: { Config: {}, SysSettings: {} } }, location: win.location });
  const Entry = module.exports.default;
  const root = document.getElementById('root');
  try {
    await act(async () => ReactDOM.render(React.createElement(Entry, { taskType: 'help', base: { projectId: '7' } }), root));
    assert.equal(root.textContent, '22');
    selected = '33';
    await act(async () => events.emit('CHANGE_CURRENT_PROJECT', { projectId: '33' }));
    assert.equal(root.textContent, '33');
    assert.deepEqual(scopes, ['22', '33']);
    assert.deepEqual(released, ['22']);
    await act(async () => ReactDOM.unmountComponentAtNode(root));
    assert.equal(events.listenerCount('CHANGE_CURRENT_PROJECT'), 0);
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    win.close();
    delete global.window;
    delete global.document;
  }
});
