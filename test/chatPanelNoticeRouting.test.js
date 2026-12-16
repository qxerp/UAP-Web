const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

global._l = value => value;
global.window = { innerHeight: 900 };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

let chatSessionItemCalls = 0;
const transportCalls = { setCurrentChat: 0, recordAction: 0 };
const Inbox = () => React.createElement('inbox');
const ChatPanelSession = () => React.createElement('chat-panel-session');
const ClickAwayable = 'click-awayable';
const originalLoad = Module._load;
Module._load = function loadChatPanelDependency(request, parent, isMain) {
  if (request === 'react-redux') {
    return {
      connect: () => Component => {
        const Connected = () => null;
        Connected.WrappedComponent = Component;
        return Connected;
      },
      Provider: () => null,
    };
  }
  if (request === 'ming-ui/components/LoadDiv') return () => React.createElement('load-div');
  if (request === 'ming-ui/decorators/withClickAway') return Component => Component;
  if (request === 'ming-ui/decorators/createDecoratedComponent') return () => ClickAwayable;
  if (request === '../../redux/actions') {
    return {
      setNewCurrentSession: result => {
        transportCalls.setCurrentChat += 1;
        return { type: 'SET_CURRENT_SESSION', result };
      },
      setVisible: visible => ({ type: 'SET_VISIBLE', visible }),
    };
  }
  if (request === '../../utils/ajax') {
    return {
      chatSessionItem: () => {
        chatSessionItemCalls += 1;
        return { state: () => 'resolved', done: () => ({ fail: () => {} }) };
      },
    };
  }
  if (request === '../../utils/socket') {
    return { Contact: { recordAction: () => { transportCalls.recordAction += 1; } } };
  }
  if (request === '../ChatPanelSession') return { __esModule: true, default: ChatPanelSession };
  if (request === '../../components/Inbox') return { Inbox };
  if (request === '../../components/Inbox/constants') return { INBOXTYPES: { SYSTEM: 'system' } };
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedChatPanel = require('../src/pages/chat/containers/ChatPanel').default;
const ChatPanel = ConnectedChatPanel.WrappedComponent;

function containsComponent(node, type) {
  if (!node || typeof node !== 'object') return false;
  if (node.type === type) return true;
  return React.Children.toArray(node.props && node.props.children).some(child => containsComponent(child, type));
}

['workflow', 'system', 'worksheet'].forEach(iconType => {
  const dispatched = [];
  const notice = { value: iconType, iconType, count: 4 };
  const panel = new ChatPanel({
    currentSession: notice,
    currentSessionList: [],
    visible: true,
    dispatch: action => dispatched.push(action),
  });

  const tree = panel.render();
  assert.strictEqual(containsComponent(tree, Inbox), true, `${iconType} 通知应在底部面板渲染 Inbox`);
  panel.componentWillReceiveProps({
    currentSession: notice,
    currentSessionList: [],
    visible: true,
    dispatch: action => dispatched.push(action),
  });
  assert.strictEqual(chatSessionItemCalls, 0, `${iconType} 通知不应走聊天会话 AJAX`);
});

const workflowPanel = new ChatPanel({
  currentSession: { value: 'workflow', iconType: 'workflow', count: 4 },
  currentSessionList: [],
  visible: true,
  dispatch: () => {},
});
assert.strictEqual(
  workflowPanel.shouldComponentUpdate(
    {
      currentSession: { value: 'workflow', iconType: 'workflow', count: 5 },
      currentSessionList: [],
      visible: true,
      dispatch: () => {},
    },
    workflowPanel.state,
  ),
  true,
  '同一通知的未读数变化应重渲染底部面板',
);

const groupPanel = new ChatPanel({
  currentSession: { value: 'group-1' },
  currentSessionList: [{ id: 'group-1', groupId: 'group-1' }],
  visible: true,
  dispatch: () => {},
});
assert.strictEqual(containsComponent(groupPanel.render(), ChatPanelSession), true, '群聊仍应在底部面板渲染 ChatPanelSession');

const nonContactPanel = new ChatPanel({
  currentSession: { value: 'user-1', type: 1, isContact: true },
  currentSessionList: [],
  visible: true,
  dispatch: () => {},
});
assert.doesNotThrow(() =>
  nonContactPanel.shouldComponentUpdate(
    {
      currentSession: { value: 'user-1', type: 1, isContact: false },
      currentSessionList: [],
      visible: true,
      dispatch: () => {},
    },
    nonContactPanel.state,
  ),
  '非联系人会话刷新不得读取未声明的 currentContact 变量',
);
assert.strictEqual(
  nonContactPanel.shouldComponentUpdate(
    {
      currentSession: { value: 'user-1', type: 1, isContact: false },
      currentSessionList: [],
      visible: true,
      dispatch: () => {},
    },
    nonContactPanel.state,
  ),
  true,
  '非联系人会话应允许重新渲染并重新拉取资料',
);

const noticeCloseActions = [];
const noticeClosePanel = new ChatPanel({
  currentSession: { value: 'workflow', iconType: 'workflow' },
  currentSessionList: [],
  visible: true,
  dispatch: action => noticeCloseActions.push(action),
});
noticeClosePanel.handleClosePanel();
assert.strictEqual(transportCalls.setCurrentChat, 0, '关闭通知面板不得调用聊天 setNewCurrentSession 传输动作');
assert.strictEqual(transportCalls.recordAction, 0, '关闭通知面板不得发送聊天 recordAction');
assert.deepStrictEqual(noticeCloseActions, [
  { type: 'SET_CURRENT_SESSION', result: {} },
  { type: 'SET_VISIBLE', visible: false },
]);

const chatCloseActions = [];
const chatClosePanel = new ChatPanel({
  currentSession: { value: 'group-1', type: 2 },
  currentSessionList: [],
  visible: true,
  dispatch: action => chatCloseActions.push(action),
});
chatClosePanel.handleClosePanel();
assert.strictEqual(transportCalls.setCurrentChat, 1, '关闭真实聊天面板应保留 setNewCurrentSession 行为');
assert.strictEqual(transportCalls.recordAction, 1, '关闭真实聊天面板应保留 recordAction 行为');
assert.deepStrictEqual(chatCloseActions.map(action => action.type), ['SET_CURRENT_SESSION', 'SET_VISIBLE']);

console.log('chat panel notice routing regression passed');
