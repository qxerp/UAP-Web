const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const window = require('jsdom').jsdom('<div id="root"></div>').defaultView;
window.NodeList.prototype.forEach = Array.prototype.forEach;
global.window = window; global.document = window.document;
global.navigator = { userAgent: 'node' };
global._l = text => text;
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;
// React 16's browser scheduler otherwise leaves a Node MessagePort open.
const nativeMessageChannel = global.MessageChannel;
global.MessageChannel = undefined;
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
global.MessageChannel = nativeMessageChannel;
function compile(relative, mocks) {
 const filename = path.resolve(__dirname, relative);
 const original = Module._load;
 try {
  Module._load = function(name, ...args) {
   if (Object.hasOwn(mocks, name)) return mocks[name];
   return original.call(this, name, ...args);
  };
  const m = new Module(filename, module); m.filename = filename; m.paths = Module._nodeModulePaths(path.dirname(filename));
  m._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
  return m.exports;
 } finally { Module._load = original; }
}
const utils = compile('../src/pages/AppHomepage/Dashboard/ChartFavorites/utils.js', {});
test('React 16 asynchronous favorite list observes cards after the loading skeleton is replaced', async t => {
 let resolveList;
 const list = new Promise(resolve => { resolveList = resolve; });
 const observed = [];
 let visibilityCallback;
 global.IntersectionObserver = class { constructor(callback) { visibilityCallback = callback; } observe(node) { observed.push(node); } disconnect() {} };
 const Favorites = compile('../src/pages/AppHomepage/Dashboard/ChartFavorites/index.jsx', {
  'styled-components': { section: () => props => React.createElement('section', null, props.children) },
  'ming-ui': { Icon: () => null },
  'react-grid-layout': { Responsive: () => null, WidthProvider: () => props => React.createElement('div', null, props.children) },
  'react-grid-layout/css/styles.css': {},
  'src/api/favorite': { getAllFavorites: () => list },
  'router/navigateTo': {},
  'src/pages/Statistics/Card': () => React.createElement('div', null, 'chart'),
  './utils': utils,
 }).default;
 const root = document.getElementById('root');
 t.after(() => { ReactDOM.unmountComponentAtNode(root); window.close(); });
 act(() => { ReactDOM.render(React.createElement(Favorites, { projectId: 'p1' }), root); });
 await act(async () => {
  resolveList([{favoriteId:'f1',reportId:'r1'}, {favoriteId:'f2',reportId:'r2'}]);
  await list;
 });
 assert.equal(root.querySelectorAll('[data-favorite-id]').length, 2);
 assert.deepEqual(observed.map(node => node.getAttribute('data-favorite-id')), ['f1', 'f2']);
 act(() => { visibilityCallback(observed.map(target => ({ target, isIntersecting: true }))); });
 assert.equal(root.textContent.match(/chart/g).length, 2, 'visible cards must mount after observer notification');
 act(() => { ReactDOM.unmountComponentAtNode(root); });
 delete global.IntersectionObserver;
 window.close();
});
