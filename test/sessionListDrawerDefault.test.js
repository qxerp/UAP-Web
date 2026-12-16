const assert = require('assert');
const path = require('path');
const Module = require('module');
const actualReact = require('react');

global._l = value => value;
global.md = { global: { SysSettings: { forbidSuites: [] }, Account: { projects: [{ projectId: '11111111111' }] } } };
global.localStorage = { removeItem: () => {}, setItem: () => {} };
global.alert = () => {};
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const SessionList = () => actualReact.createElement('session-list');
const EmptyComponent = () => actualReact.createElement('div');
const SearchMember = () => actualReact.createElement('search-member');
const CreateGroup = () => actualReact.createElement('create-group');
const Tooltip = props => actualReact.createElement('tooltip', { title: props.title }, props.children);
const socketCalls = { clearAllUnread: 0 };
const drawerClearCalls = [];
const originalLoad = Module._load;
Module._load = function loadSessionListDrawerDependency(request, parent, isMain) {
  if (request === 'react') {
    return Object.assign({}, actualReact, {
      useState: initialValue => [initialValue, () => {}],
      useEffect: callback => callback(),
    });
  }
  if (request === 'styled-components') {
    return { __esModule: true, default: { div: () => 'div' } };
  }
  if (request === 'ming-ui') return { BgIconButton: 'button', Icon: 'i', LoadDiv: 'load-div' };
  if (request === 'ming-ui/antd-components') return { Tooltip };
  if (request === 'src/pages/chat/components/SearchMember') return { __esModule: true, default: SearchMember };
  if (request === 'src/pages/chat/components/Inbox') return { Inbox: EmptyComponent };
  if (request === 'src/pages/chat/components/Inbox/constants') return { INBOXTYPES: {} };
  if (request === 'src/pages/chat/redux/actions') return {};
  if (request === 'src/pages/chat/redux/actions/notice') return {};
  if (request === 'src/pages/chat/redux/selectors/unifiedSessionList') return { selectUnifiedSessionList: () => [] };
  if (request === 'src/pages/chat/utils/group') {
    return {
      normalizeChatAccount: account => ({ ...account, accountId: String(account.userId || account.accountId) }),
    };
  }
  if (request === 'src/pages/chat/utils/socket') {
    return { Contact: { clearAllUnread: () => { socketCalls.clearAllUnread += 1; } } };
  }
  if (request === '../ChatList/Avatar' || request === '../ChatList/Toolbar/RenderAddressBook') {
    return { __esModule: true, default: EmptyComponent };
  }
  if (request === '../SessionList') {
    return {
      __esModule: true,
      default: SessionList,
      clearAllUnifiedUnread: (sessions, dependencies) => drawerClearCalls.push({ sessions, dependencies }),
    };
  }
  if (request === './CreateGroup') return { __esModule: true, default: CreateGroup };
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedSessionListDrawer = require('../src/pages/chat/containers/SessionListDrawer').default;
const SessionListDrawer = ConnectedSessionListDrawer.WrappedComponent;
function renderDrawer(socketState, setToolbarConfig = () => {}, extraProps = {}) {
  return SessionListDrawer({
    toolbarConfig: { sessionListActiveTab: null, sessionListFixing: false },
    socketState,
    setToolbarConfig,
    setShowAddressBook: () => {},
    addGroupSession: () => {},
    addUserSession: () => {},
    sessionList: [],
    clearAllChatUnread: () => {},
    clearNoticeCategoryUnread: () => {},
    markNoticeMessagesRead: () => {},
    markNoticeCategoryRead: () => {},
    ...extraProps,
  });
}

const tree = renderDrawer(0);

function containsComponent(node, type) {
  if (!node || typeof node !== 'object') return false;
  if (node.type === type) return true;
  return actualReact.Children.toArray(node.props && node.props.children).some(child => containsComponent(child, type));
}

assert.strictEqual(containsComponent(tree, SessionList), true, '默认消息侧栏应展示聊天会话列表');

function componentCount(node, type) {
  if (!node || typeof node !== 'object') return 0;
  return (
    (node.type === type ? 1 : 0) +
    actualReact.Children.toArray(node.props && node.props.children).reduce(
      (count, child) => count + componentCount(child, type),
      0,
    )
  );
}

function findComponent(node, type) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === type) return node;
  return actualReact.Children.toArray(node.props && node.props.children).reduce(
    (found, child) => found || findComponent(child, type),
    null,
  );
}

function containsTooltipTitle(node, title) {
  if (!node || typeof node !== 'object') return false;
  if (node.type === Tooltip && node.props.title === title) return true;
  return actualReact.Children.toArray(node.props && node.props.children).some(child => containsTooltipTitle(child, title));
}

assert.strictEqual(componentCount(tree, SessionList), 1, '消息侧栏只能渲染一个会话列表');
assert.strictEqual(containsComponent(tree, CreateGroup), true, '消息侧栏应保留创建群组入口');
const searchMember = findComponent(tree, SearchMember);
assert.strictEqual(typeof searchMember.props.onOpenSession, 'function', '成员搜索应能打开会话');
assert.strictEqual(typeof searchMember.props.onHideSearch, 'function', '成员搜索应能隐藏搜索结果');
const openedDirectSessions = [];
const userTree = renderDrawer(0, () => {}, { addUserSession: id => openedDirectSessions.push(id) });
findComponent(userTree, SearchMember).props.onOpenSession({
  accountId: '26c51e23-9563-4438-a43b-a9ae2279ec58',
  userId: 1785473661033000,
  fullname: 'aaa',
});
assert.deepStrictEqual(openedDirectSessions, ['1785473661033000'], '搜索联系人发起聊天应使用 Go 用户 ID');
assert.strictEqual(containsTooltipTitle(renderDrawer(1), '正在连接...'), true, '重连时应显示正在连接状态');
assert.strictEqual(containsTooltipTitle(renderDrawer(2), '连接已断开'), true, '断开时应显示连接断开状态');

const buttonIcons = [];
function collectButtonIcons(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'button') buttonIcons.push(node.props.icon);
  actualReact.Children.toArray(node.props && node.props.children).forEach(collectButtonIcons);
}
collectButtonIcons(tree);
['set_top', 'clean', 'launch', 'close'].forEach(icon => {
  assert(buttonIcons.includes(icon), `聊天侧栏应恢复 ${icon} 操作按钮`);
});

function findButtonByIcon(node, icon) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === 'button' && node.props.icon === icon) return node;
  return actualReact.Children.toArray(node.props && node.props.children).reduce(
    (found, child) => found || findButtonByIcon(child, icon),
    null,
  );
}

const toolbarPatches = [];
const interactiveTree = renderDrawer(0, patch => toolbarPatches.push(patch));
findButtonByIcon(interactiveTree, 'set_top').props.onClick();
findButtonByIcon(interactiveTree, 'close').props.onClick();
assert.deepStrictEqual(toolbarPatches, [
  { sessionListFixing: true },
  { sessionListVisible: false, sessionListActiveTab: null },
]);

const unifiedClearCalls = { chat: 0, categories: [], eventIds: [], remoteCategories: [] };
const unreadSessions = [
  { value: 'workflow', isFixedNotice: true, count: 1, unreadEventIds: ['wf-drawer'] },
  { value: 'group-1', count: 2 },
];
const clearTree = renderDrawer(0, () => {}, {
  sessionList: unreadSessions,
  clearAllChatUnread: () => { unifiedClearCalls.chat += 1; },
  clearNoticeCategoryUnread: category => unifiedClearCalls.categories.push(category),
  markNoticeMessagesRead: eventIds => unifiedClearCalls.eventIds.push(eventIds),
  markNoticeCategoryRead: category => unifiedClearCalls.remoteCategories.push(category),
});
findButtonByIcon(clearTree, 'clean').props.onClick();
assert.strictEqual(socketCalls.clearAllUnread, 0, '抽屉全部已读不得调用 Go 适配器不支持的 chat clear-all');
assert.strictEqual(drawerClearCalls.length, 1, '抽屉全部已读应调用统一清理入口一次');
assert.strictEqual(drawerClearCalls[0].sessions, unreadSessions, '抽屉全部已读应传入统一会话投影');
drawerClearCalls[0].dependencies.clearAllChatUnread([]);
drawerClearCalls[0].dependencies.clearNoticeCategoryUnread('workflow');
drawerClearCalls[0].dependencies.markNoticeMessagesRead(['wf-drawer']);
drawerClearCalls[0].dependencies.markNoticeCategoryRead('workflow');
assert.deepStrictEqual(unifiedClearCalls, {
  chat: 1,
  categories: ['workflow'],
  eventIds: [['wf-drawer']],
  remoteCategories: ['workflow'],
}, '抽屉全部已读应把聊天和通知清理依赖完整传给统一入口');

console.log('session list drawer default regression passed');
