const assert = require('assert');
const path = require('path');
const Module = require('module');
const actualReact = require('react');

global._l = value => value;
global.window = global;
global.window.IM_READY = false;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
global.localStorage = { setItem: () => {} };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const Icon = () => actualReact.createElement('i');
const EmptyComponent = () => actualReact.createElement('div');
const Tooltip = props => actualReact.createElement('tooltip', null, props.children);
const originalLoad = Module._load;
Module._load = function loadToolbarDependency(request, parent, isMain) {
  if (request === 'react') {
    return Object.assign({}, actualReact, {
      useState: initialValue => [initialValue, () => {}],
      useEffect: () => {},
    });
  }
  if (request === 'styled-components') {
    return { __esModule: true, default: { div: () => 'div' } };
  }
  if (request === 'ming-ui') return { Icon };
  if (request === 'ming-ui/antd-components') return { Tooltip };
  if (request === 'src/pages/chat/components/Inbox/constants') {
    return { INBOXTYPES: { SYSTEM: 'system', WORKSHEET: 'worksheet', WORKFLOW: 'workflow' } };
  }
  if (request === 'src/pages/chat/redux/actions' || request === 'src/pages/chat/redux/actions/notice') return {};
  if (request === 'src/pages/chat/utils/noticeCategory') return { getNoticeCategory: () => '' };
  if (request === 'src/pages/PageHeader/components/GlobalSearch') return { __esModule: true, default: () => {} };
  if (request === 'src/utils/app') return { getAppFeaturesVisible: () => ({ ss: false, ac: false }) };
  if (request === '../Avatar' || request === './RenderAddressBook') {
    return { __esModule: true, default: EmptyComponent };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedToolbar = require('../src/pages/chat/containers/ChatList/Toolbar').default;
const Toolbar = ConnectedToolbar.WrappedComponent;

function renderToolbar(sessionListVisible, socketState) {
  return Toolbar({
    sessionList: [],
    socketState,
    toolbarConfig: {
      sessionListVisible,
      isOpenMingoAI: false,
      isOpenSearch: false,
      isShowToolName: false,
      isOpenMessageList: false,
    },
    setToolbarConfig: () => {},
  });
}

function firstIconName(sessionListVisible) {
  const tree = renderToolbar(sessionListVisible, 0);
  let iconName;
  function visit(node) {
    if (!node || typeof node !== 'object' || iconName) return;
    if (node.type === Icon) iconName = node.props.icon;
    actualReact.Children.toArray(node.props && node.props.children).forEach(visit);
  }
  visit(tree);
  return iconName;
}

assert.strictEqual(firstIconName(false), firstIconName(true), '消息按钮打开前后不应切换图标');

function collectClasses(node, classes = []) {
  if (!node || typeof node !== 'object') return classes;
  if (node.props && node.props.className) classes.push(node.props.className);
  actualReact.Children.toArray(node.props && node.props.children).forEach(child => collectClasses(child, classes));
  return classes;
}

const connectedClasses = collectClasses(renderToolbar(false, 0));
const disconnectedClasses = collectClasses(renderToolbar(false, 2));
const messageEntryCount = disconnectedClasses.filter(value => /(^|\s)sessionList(\s|$)/.test(value)).length;
const quickEntryCount = disconnectedClasses.filter(value => /(^|\s)quickEntry(\s|$)/.test(value)).length;
const errorIndicatorCountWhenConnected = connectedClasses.filter(value => /(^|\s)errorIcon(\s|$)/.test(value)).length;
const errorIndicatorCountWhenDisconnected = disconnectedClasses.filter(value => /(^|\s)errorIcon(\s|$)/.test(value)).length;

assert.strictEqual(messageEntryCount, 1, 'IM 未就绪时也应保留聊天入口');
assert.strictEqual(quickEntryCount, 0, '聊天工具栏不应混入通知快捷入口');
assert.strictEqual(firstIconName(false), firstIconName(true), '消息按钮打开前后不应切换图标');
assert.strictEqual(errorIndicatorCountWhenConnected, 0, '连接正常时不应显示错误标识');
assert.strictEqual(errorIndicatorCountWhenDisconnected, 1, '连接断开时应显示错误标识');

console.log('chat toolbar message icon regression passed');
process.exit(0);
