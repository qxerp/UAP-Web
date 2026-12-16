const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

global._l = value => value;
global.md = { global: { Account: { accountId: 'account-1' } } };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const Passthrough = props => React.createElement('div', null, props.children);
const originalLoad = Module._load;
Module._load = function loadSessionListDependency(request, parent, isMain) {
  if (request === 'ming-ui/components/ScrollView') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/components/LoadDiv') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/components/Tooltip') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/decorators/withClickAway') return { __esModule: true, default: component => component };
  if (request === 'ming-ui/decorators/createDecoratedComponent') {
    return { __esModule: true, default: decorator => decorator(Passthrough) };
  }
  if (request === 'ming-ui') return { Icon: 'i' };
  if (request === '../../utils/ajax' || request === '../../utils/socket' || request === '../../utils/' || request === 'src/api/group') return {};
  if (request === '../../redux/actions') {
    return {
      sendSetSlience: payload => ({ type: 'SEND_SILENCE', payload }),
      setNewCurrentSession: session => {
        calls.setNewCurrentSession.push(session);
        calls.setCurrentChat.push(session);
        return { type: 'SET_CURRENT_SESSION', result: session };
      },
    };
  }
  if (request === '../../redux/actions/notice') {
    return {
      clearNoticeCategoryUnread: category => ({ type: 'NOTICE_CLEAR_CATEGORY_UNREAD', category }),
      markNoticeMessagesRead: eventIds => ({ type: 'NOTICE_MARK_READ', eventIds }),
    };
  }
  if (request === '../../utils/constant') {
    return { __esModule: true, default: { SESSIONTYPE_USER: 1, SESSIONTYPE_GROUP: 2, FILE_TRANSFER: { id: 'file' } } };
  }
  if (request === '../../redux/selectors/unifiedSessionList') return { selectUnifiedSessionList: () => [] };
  if (request === '../utils/' && parent && parent.filename.endsWith('/src/pages/chat/redux/reducers.js')) {
    return { filterSessionList: sessions => sessions, getToolbarConfig: () => ({}), setVisible: () => false };
  }
  if (request === '../../utils/noticeCategory') return { getNoticeCategory: () => null };
  return originalLoad.call(this, request, parent, isMain);
};

const { clearAllUnifiedUnread, openSession, setProjectedCurrentSession } = require('../src/pages/chat/containers/SessionList');
const SessionItem = require('../src/pages/chat/components/SessionItem').default;
const chatReducer = require('../src/pages/chat/redux/reducers').default;

const calls = {
  currentSession: [],
  setNewCurrentSession: [],
  setCurrentChat: [],
  noticeCategories: [],
  noticeEventIds: [],
  clearChatUnread: [],
  clearAllChatUnread: [],
  recordAction: [],
};
const dependencies = {
  dispatch: action => calls.currentSession.push(action.result),
  clearChatUnread: item => calls.clearChatUnread.push(item),
  clearAllChatUnread: sessions => calls.clearAllChatUnread.push(sessions),
  recordAction: action => calls.recordAction.push(action),
  markNoticeCategoryRead: category => calls.noticeCategories.push(category),
  clearNoticeCategoryUnread: () => {},
  markNoticeMessagesRead: eventIds => calls.noticeEventIds.push(eventIds),
};

openSession(
  {
    value: 'workflow',
    iconType: 'workflow',
    isFixedNotice: true,
    noticeCategory: 'workflow',
    count: 2,
    unreadEventIds: ['wf-1'],
  },
  dependencies,
);
assert.deepStrictEqual(calls.currentSession[0].value, 'workflow');
assert.strictEqual(calls.setNewCurrentSession.length, 0, 'notice selection must not invoke the chat transport action creator');
assert.strictEqual(calls.setCurrentChat.length, 0, 'notice selection must not call setCurrentChat/chat transport');
assert.strictEqual(
  chatReducer(undefined, setProjectedCurrentSession({ value: 'workflow', isFixedNotice: true })).currentSession.value,
  'workflow',
  'side-effect-free notice action must still update ChatPanel current-session state',
);
assert.deepStrictEqual(calls.noticeCategories, ['workflow']);
assert.deepStrictEqual(calls.noticeEventIds, [['wf-1']]);
assert.strictEqual(calls.clearChatUnread.length, 0);
assert.strictEqual(calls.recordAction.length, 0);

openSession({ value: 'group-1', type: 2, isGroup: true, count: 3, msg: { con: '' } }, dependencies);
assert.strictEqual(calls.clearChatUnread.length, 1);
assert.deepStrictEqual(calls.recordAction[0], { id: 'group-1', type: 2 });

openSession({ value: 'group-from-go', type: 2, count: 0, msg: { con: '' } }, dependencies);
assert.deepStrictEqual(
  calls.recordAction[1],
  { id: 'group-from-go', type: 2 },
  'Go chat_list groups must not be routed to /api/chat/direct when legacy isGroup is absent',
);

openSession({ value: 'user-1', type: 1, count: 0, showBadge: 2, msg: { con: '' } }, dependencies);
assert.deepStrictEqual(calls.recordAction[2], { id: 'user-1', type: 1, showBadge: 0 });

clearAllUnifiedUnread([{ value: 'workflow', isFixedNotice: true, count: 2, unreadEventIds: ['wf-2'] }], dependencies);
assert.strictEqual(calls.clearAllChatUnread.length, 0, 'notice-only unread must not invoke chat clear-all');
assert.deepStrictEqual(calls.noticeCategories.slice(1), ['workflow', 'system', 'worksheet']);
assert.deepStrictEqual(calls.noticeEventIds[1], ['wf-2']);

const unreadChatSessions = [
  { value: 'group-2', type: 2, count: 4 },
  { value: 'user-2', type: 1, weak_count: 1 },
];
clearAllUnifiedUnread(
  unreadChatSessions.concat([{ value: 'system', isFixedNotice: true, count: 1, unreadEventIds: ['system-1'] }]),
  dependencies,
);
assert.deepStrictEqual(calls.clearAllChatUnread[0], unreadChatSessions, '统一全部已读应把真实未读会话传给受支持的逐会话清理入口');
assert.deepStrictEqual(calls.noticeEventIds[2], ['system-1'], '统一全部已读应同步通知事件已读');

const item = { value: 'workflow', name: '工作流', msg: { con: '' }, top_info: { isTop: false } };
const fixedHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(SessionItem, { item, visible: true, removable: false }));
const chatHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(SessionItem, { item, visible: true }));
assert.ok(!fixedHtml.includes('class="delete ThemeColor9"'), 'fixed notice must omit the remove control');
assert.ok(chatHtml.includes('class="delete ThemeColor9"'), 'chat sessions must remain removable by default');

console.log('unified session interaction regression passed');

// The collapsed bell must open an unread session, even when that session is already visible.
const SessionListComponent = require('../src/pages/chat/containers/SessionList').default.WrappedComponent;
const mutedSession = { value: 'muted', count: 7, isSilent: true };
const unreadNotice = { value: 'workflow', count: 2, isFixedNotice: true };
const unreadChat = { value: 'chat-next', count: 1 };
const list = new SessionListComponent({ visible: false, sessionList: [mutedSession, unreadNotice, unreadChat] });
list.state.chatCount = 3;
const opened = [];
list.handleOpenPanel = session => opened.push(session);
list.renderClearAllCount().props.onClick();
assert.deepStrictEqual(opened, [unreadNotice], 'bell should open the first eligible unread notice through the existing panel handler');
unreadNotice.count = 0;
list.renderClearAllCount().props.onClick();
assert.deepStrictEqual(opened, [unreadNotice, unreadChat], 'subsequent click should open the next unread chat');
unreadChat.count = 0;
list.renderClearAllCount().props.onClick();
assert.strictEqual(opened.length, 2, 'read or muted sessions must not be opened by the unread bell');

const menuActions = [], activityLinks = [];
const menu = new SessionListComponent({ dispatch: action => menuActions.push(action) });
menu.handleClickAway = () => {};
menu.state.hoverItem = { type: 1, value: 'peer-2', isSilent: false };
menu.handleUpdatePushNotice();
assert.deepStrictEqual(menuActions[0].payload, { type: 1, value: 'peer-2', isSilent: true }, 'private mute must target the selected peer, not the current account');
menu.state.hoverItem = { type: 2, value: 'group-2', isPush: false, isSilent: true };
menu.handleUpdatePushNotice();
assert.deepStrictEqual(menuActions[1].payload, { type: 2, value: 'group-2', isSilent: false }, 'group unmute must use the same persisted preference API');
global.window = { open: (...args) => activityLinks.push(args) };
menu.state.hoverItem = { type: 1, value: 'peer&other=1' };
menu.handleOpenFeed();
assert.deepStrictEqual(activityLinks[0], ['/feed?accountId=peer%26other%3D1', '_blank', 'noopener,noreferrer']);
menu.state.hoverItem = { type: 2, value: 'group/2' };
menu.handleOpenFeed();
assert.deepStrictEqual(activityLinks[1], ['/feed?groupId=group%2F2', '_blank', 'noopener,noreferrer']);
