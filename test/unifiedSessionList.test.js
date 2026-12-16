const assert = require('assert');
const path = require('path');
const Module = require('module');

global._l = value => value;
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const {
  mergeUnifiedSessionList,
  selectUnifiedSessionList,
} = require('../src/pages/chat/redux/selectors/unifiedSessionList');

const notice = {
  unreadByCategory: { workflow: 2, system: 1, app: 0 },
  messages: [
    {
      eventId: 'wf-new',
      eventType: 'workflow',
      timestamp: 1786500060000,
      isRead: false,
      payload: { title: '审批：采购申请', content: '请处理采购申请' },
    },
    {
      eventId: 'system-old',
      eventType: 'system',
      timestamp: 1786400000000,
      isRead: false,
      payload: { content: '系统维护通知' },
    },
  ],
};
const chatSessions = [
  { value: 'group-1', type: 2, name: '点点滴滴', count: 0, msg: { con: '群组创建成功' }, time: '2026-08-12 07:03:00' },
  { value: 'workflow', type: 2, name: '真实但冲突的会话', count: 0, msg: { con: '应被排除' }, time: '2026-08-12 08:03:00' },
];
const originalChatSessions = JSON.parse(JSON.stringify(chatSessions));
const result = mergeUnifiedSessionList(chatSessions, notice);

assert.deepStrictEqual(result.map(item => item.value), ['workflow', 'group-1', 'system', 'worksheet']);
assert.strictEqual(result.find(item => item.value === 'workflow').count, 2);
assert.strictEqual(result.find(item => item.value === 'workflow').msg.con, '审批：采购申请');
assert.strictEqual(result.find(item => item.value === 'worksheet').isFixedNotice, true);
assert.strictEqual(result.find(item => item.value === 'workflow').isFixedNotice, true);
assert.deepStrictEqual(chatSessions, originalChatSessions, 'selector must not mutate chat state');
assert.deepStrictEqual(
  selectUnifiedSessionList({ chat: { sessionList: chatSessions, notice } }),
  result,
  'state selector should return the same projection',
);

const persistedNotice = {
  unreadByCategory: { workflow: 1, system: 0, app: 0 },
  messages: [
    {
      eventId: 'wf-persisted-unread',
      inboxType: '48',
      createTime: 1786500200000,
      isRead: '0',
      title: '持久化审批标题',
      Message: { content: '持久化审批正文' },
    },
    {
      eventId: 'wf-persisted-read',
      inboxType: '48',
      createTime: 1786500100000,
      isRead: '1',
      Message: { content: '已读审批正文' },
    },
    {
      eventId: 'system-persisted',
      inboxType: '1',
      createTime: 1786500000000,
      isRead: '0',
      Message: { content: '系统持久化正文' },
    },
  ],
};
const persistedResult = mergeUnifiedSessionList([], persistedNotice);
const persistedWorkflow = persistedResult.find(item => item.value === 'workflow');
const persistedSystem = persistedResult.find(item => item.value === 'system');
assert.strictEqual(persistedWorkflow.msg.con, '持久化审批标题', 'Go recent 顶层 title 应作为通知摘要');
assert.strictEqual(persistedWorkflow._time, 1786500200000, 'Go recent createTime 应作为排序时间');
assert.deepStrictEqual(persistedWorkflow.unreadEventIds, ['wf-persisted-unread'], 'Go recent 字符串 isRead=0 才应进入未读列表');
assert.strictEqual(persistedSystem.msg.con, '系统持久化正文', 'Go recent Message.content 应作为摘要兜底');

const datedChat = {
  value: 'dated-chat',
  type: 2,
  name: '日期字符串聊天',
  count: 0,
  msg: { con: '最近聊天' },
  _time: '2026-08-12T08:05:00.000Z',
};
const datedNotice = {
  unreadByCategory: { workflow: 0, system: 0, app: 0 },
  messages: [
    { eventId: 'wf-before-chat', eventType: 'workflow', timestamp: Date.parse('2026-08-12T08:00:00.000Z'), isRead: true },
    { eventId: 'system-after-chat', eventType: 'system', timestamp: Date.parse('2026-08-12T08:10:00.000Z'), isRead: true },
  ],
};
assert.deepStrictEqual(
  mergeUnifiedSessionList([datedChat], datedNotice).map(item => item.value),
  ['system', 'dated-chat', 'workflow', 'worksheet'],
  '格式化后的真实聊天 _time 日期字符串应按 Date.parse 参与交错排序',
);

console.log('unified session selector regression passed');
