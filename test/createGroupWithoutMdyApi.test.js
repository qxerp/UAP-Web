const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

const effects = [];
let renderedDialog;
let createdGroup;
let closeCount = 0;
const groupResponse = { groupId: 'group-1', groupName: '巡检群', groupAvatar: 'default.png' };

global._l = value => value;
global.md = { global: { Account: { projects: [] }, FileStoreConfig: { pictureHost: '' } } };
global.localStorage = { getItem: () => '' };
global.$ = { api: () => Promise.resolve(true) };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const originalLoad = Module._load;
Module._load = function loadCreateGroupDependency(request, parent, isMain) {
  if (request === 'react') return Object.assign({}, React, { useEffect: effect => effects.push(effect) });
  if (request === 'react-use') return { useSetState: initial => [{ ...initial, name: '巡检群' }, () => {}] };
  if (request === 'styled-components') {
    const styled = baseComponent => () => baseComponent || 'div';
    styled.div = () => 'div';
    return { __esModule: true, default: styled };
  }
  if (request === 'ming-ui') {
    return { Avatar: 'div', Dialog: 'div', Dropdown: 'div', Icon: 'i', Input: 'input', Radio: 'input', Switch: 'input' };
  }
  if (request === 'ming-ui/antd-components') return { Tooltip: 'div' };
  if (request === 'ming-ui/components/FunctionWrap') {
    return {
      __esModule: true,
      default: (Component, props) => {
        renderedDialog = Component(props);
        effects.splice(0).forEach(effect => effect());
      },
    };
  }
  if (request === 'ming-ui/functions') return { dialogSelectDept: () => {} };
  if (request === 'src/api/group') {
    return {
      __esModule: true,
      default: {
        addGroup: () => ({
          then: success => {
            success(groupResponse);
            return {};
          },
        }),
      },
    };
  }
  if (request === 'src/components/upgradeVersion') return { expireDialogAsync: () => Promise.resolve() };
  if (request === 'src/pages/Admin/enum') return { PERMISSION_ENUM: { GROUP_MANAGE: 10500 } };
  if (request === 'src/utils/common') return { getStringBytes: value => String(value).length };
  if (request === 'src/utils/project') return { getCurrentProject: () => ({ projectId: 'project-1' }) };
  if (request === './SelectAvatarTrigger') return { __esModule: true, default: 'div' };
  return originalLoad.call(this, request, parent, isMain);
};

const createGroup = require('../src/pages/Group/createGroup').default;
assert.doesNotThrow(() =>
  createGroup({
    visible: true,
    projectId: 'project-1',
    onClose: () => {
      closeCount += 1;
    },
    callback: group => {
      createdGroup = group;
    },
  }),
);
assert.ok(renderedDialog, 'the group creation dialog should render');
assert.doesNotThrow(() => renderedDialog.props.onOk());
assert.deepStrictEqual(createdGroup, groupResponse);
assert.strictEqual(closeCount, 1);

console.log('create group without mdyAPI regression passed');
