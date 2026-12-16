const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const EmptyComponent = () => React.createElement('div');
const originalLoad = Module._load;
Module._load = function loadDrawerDependency(request, parent, isMain) {
  if (request === 'antd') return { Drawer: EmptyComponent };
  if (request === 'styled-components') {
    return { __esModule: true, default: { div: () => 'div' } };
  }
  if (request === 'worksheet/common/DragMask') return { __esModule: true, default: EmptyComponent };
  if (
    request === 'src/pages/chat/containers/FavoriteDrawer' ||
    request === 'src/pages/chat/containers/MingoDrawer' ||
    request === 'src/pages/chat/containers/SessionListDrawer'
  ) {
    return { __esModule: true, default: EmptyComponent };
  }
  if (request === 'src/pages/chat/redux/actions') return {};
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedDrawerWrap = require('../src/pages/chat/containers/ChatList/Toolbar/Drawer').default;
const DrawerWrap = ConnectedDrawerWrap.WrappedComponent;
const tree = DrawerWrap({
  toolbarConfig: {},
  setToolbarConfig: () => {},
});
const sessionDrawer = React.Children.toArray(tree.props.children)[1];

assert.strictEqual(sessionDrawer.props.width, 250, '聊天会话抽屉应使用与 230px 列表匹配的 250px 宽度');

console.log('chat drawer layout regression passed');
