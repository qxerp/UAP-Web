const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

let openedSession;
global._l = value => value;
global.md = { global: { FileStoreConfig: { pictureHost: '/file/pic' } } };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const originalLoad = Module._load;
Module._load = function loadCreateGroupEntryDependency(request, parent, isMain) {
  if (request === 'styled-components') {
    return { __esModule: true, default: { div: () => 'div' } };
  }
  if (request === 'ming-ui') return { Icon: 'i' };
  if (request === 'src/pages/chat/redux/actions') return {};
  if (request === 'src/pages/chat/utils/group') return { createDiscussion: () => {} };
  if (request === 'src/pages/Group/createGroup') {
    return {
      __esModule: true,
      default: options =>
        options.callback &&
        options.callback({ groupId: 'group-1', groupName: '点点滴滴', groupAvatar: 'default.png' }),
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedCreateGroup = require('../src/pages/chat/containers/SessionListDrawer/CreateGroup').default;
const CreateGroup = ConnectedCreateGroup.WrappedComponent;
const tree = CreateGroup({
  addGroupSession: (...args) => {
    openedSession = args;
  },
});
const dropdown = tree.props.children;
const createGroupItem = dropdown.props.overlay.props.children[1];
createGroupItem.props.onClick();

assert.deepStrictEqual(openedSession, [
  'group-1',
  {
    count: 0,
    to: 'group-1',
    avatar: '/file/pic/GroupAvatar/default.png',
    groupname: '点点滴滴',
    msg: { con: '我：群组创建成功' },
  },
]);

console.log('created group session display regression passed');
