const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');
const test = require('node:test');

const documentFixture = require('jsdom').jsdom('<div id="root"></div>');
global.window = documentFixture.defaultView;
global.document = documentFixture;
Object.defineProperty(global, 'navigator', { value: window.navigator, configurable: true });
global.MessageChannel = undefined;
global._l = value => value;
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
let gridProps;
let resolveFavorites;
const Grid = props => {
  gridProps = props;
  return React.createElement('div', null, props.children);
};
const originalLoad = Module._load;
Module._load = function loadDependency(request, parent, isMain) {
  if (request === 'styled-components') return { section: () => 'section' };
  if (request === 'ming-ui') return { Icon: () => null };
  if (request === 'react-grid-layout') return { Responsive: Grid, WidthProvider: component => component };
  if (request === 'react-grid-layout/css/styles.css') return {};
  if (request === 'src/api/favorite') return { getAllFavorites: () => new Promise(resolve => { resolveFavorites = resolve; }) };
  if (request === 'router/navigateTo') return { navigateTo: () => {} };
  if (request === 'src/pages/Statistics/Card') return () => null;
  return originalLoad.call(this, request, parent, isMain);
};
let ChartFavorites;
try {
  ChartFavorites = require('../src/pages/AppHomepage/Dashboard/ChartFavorites').default;
} finally {
  Module._load = originalLoad;
}

const root = document.getElementById('root');
const ids = () => gridProps.children.map(child => child.key);
const render = (order, onOrderChange) => act(() => {
  ReactDOM.render(React.createElement(ChartFavorites, { projectId: 'p1', chartCollectOrder: order, onOrderChange }), root);
});

test('favorite grid restores saved order, appends new charts and persists row-major drag order', async () => {
  const savedOrder = ['missing', 'f1', 'f3'];
  const savedChanges = [];
  const onOrderChange = order => savedChanges.push(order);
  const favorites = [
    { favoriteId: 'f1', createTime: '2026-08-01T00:00:00Z' },
    { favoriteId: 'f2', createTime: '2026-08-02T00:00:00Z' },
    { favoriteId: 'f3', createTime: '2026-08-03T00:00:00Z' },
    { favoriteId: 'f4', createTime: '2026-08-04T00:00:00Z' },
  ];
  const originalFavorites = favorites.slice();
  try {
    render(savedOrder, onOrderChange);
    await act(async () => { resolveFavorites(favorites); });
    assert.deepEqual(ids(), ['f1', 'f3', 'f4', 'f2']);
    assert.deepEqual(gridProps.layouts.lg, [
      { i: 'f1', x: 0, y: 0, w: 1, h: 1 },
      { i: 'f3', x: 1, y: 0, w: 1, h: 1 },
      { i: 'f4', x: 0, y: 1, w: 1, h: 1 },
      { i: 'f2', x: 1, y: 1, w: 1, h: 1 },
    ]);
    assert.deepEqual(gridProps.layouts.sm.map(item => [item.i, item.x, item.y]), [
      ['f1', 0, 0], ['f3', 0, 1], ['f4', 0, 2], ['f2', 0, 3],
    ]);
    const dragLayout = [
      { i: 'f4', x: 1, y: 1 },
      { i: 'f3', x: 1, y: 0 },
      { i: 'f1', x: 0, y: 1 },
      { i: 'f2', x: 0, y: 0 },
    ];
    const beforeDrag = dragLayout.slice();
    act(() => { gridProps.onDragStop(dragLayout); });
    assert.deepEqual(savedChanges, [['f2', 'f3', 'f1', 'f4']]);
    assert.deepEqual(ids(), savedChanges[0], 'the visible order must update immediately after drag');
    assert.deepEqual(dragLayout, beforeDrag, 'drag layout input must remain unchanged');
    assert.deepEqual(favorites, originalFavorites, 'sorting must not mutate the server response');
    assert.deepEqual(savedOrder, ['missing', 'f1', 'f3'], 'saved settings must remain unchanged');
    render(['f4', 'f2', 'f3', 'f1'], onOrderChange);
    assert.deepEqual(ids(), ['f4', 'f2', 'f3', 'f1'], 'a refreshed settings prop must reconcile the visible order');
    assert.equal(savedChanges.length, 1, 'loading settings must not write them back');
  } finally {
    act(() => { ReactDOM.unmountComponentAtNode(root); });
    window.close();
  }
});
