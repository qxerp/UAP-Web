const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
function load(relative, overrides = {}) {
 const filename = path.resolve(__dirname, relative);
 const original = Module._load;
 try {
  Module._load = function(name, ...args) {
   if (Object.hasOwn(overrides, name)) return overrides[name];
   if (name === 'lodash' || name === 'moment') return original.call(this, name, ...args);
   return {};
  };
  const m = new Module(filename, module);
  m.filename = filename; m.paths = Module._nodeModulePaths(path.dirname(filename));
  m._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
  return m.exports.default;
 } finally { Module._load = original; }
}
const Adapter = load('../src/socket/chatAdapter.js');
const config = {};
const Gantt = load('../src/pages/task/containers/taskGantt/containers/taskGantt/taskGantt.jsx', {
 react: { Component: class { constructor(props) { this.props = props; } } },
 'react-dnd': { DragDropContext: () => value => value },
 'react-redux': { connect: () => value => value },
 '../../config/config': config,
 '../../redux/actions': { updateFolderSocketSource: data => ({ type: 'folder-update', data }) },
});
test('task Gantt mounts with the current chat adapter and releases only its own listener and timer', () => {
 global.IM = { socket: new Adapter() };
 global.md = { global: { Account: { accountId: 'account' } } };
 const other = () => {};
 IM.socket.on('subscribe message', other);
 let interval; let cleared;
 const set = global.setInterval; const clear = global.clearInterval;
 global.setInterval = callback => { interval = callback; return 123; };
 global.clearInterval = id => { cleared = id; };
 try {
  const actions = [];
  const gantt = new Gantt({ taskConfig: { folderId: 'folder', projectId: 'project' }, dispatch: action => actions.push(action) });
  assert.doesNotThrow(() => gantt.componentDidMount());
  assert.equal(typeof interval, 'function');
  gantt.socketMonitor();
  IM.socket.dispatch('subscribe message', { fid: 'folder', data: [] });
  assert.equal(actions.length, 1, 're-registering must not duplicate updates');
  gantt.componentWillUnmount();
  assert.equal(cleared, 123);
  assert.deepEqual(IM.socket.listeners['subscribe message'], [other]);
  IM.socket.dispatch('subscribe message', { fid: 'folder', data: [] });
  assert.equal(actions.length, 1, 'unmounted Gantt must stop receiving updates');
 } finally { global.setInterval = set; global.clearInterval = clear; delete global.IM; delete global.md; }
});
