import _ from 'lodash';
import Constant from '../../utils/constant';
import { getNoticeCategory } from '../../utils/noticeCategory';

const DEFINITIONS = [
  { value: 'workflow', type: Constant.SESSIONTYPE_WORKFLOW, iconType: 'workflow', name: _l('工作流'), category: 'workflow', emptyRank: 3 },
  { value: 'system', type: Constant.SESSIONTYPE_SYSTEM, iconType: 'system', name: _l('系统'), category: 'system', emptyRank: 2 },
  { value: 'worksheet', type: Constant.SESSIONTYPE_WORKSHEET, iconType: 'worksheet', name: _l('应用'), category: 'worksheet', emptyRank: 1 },
];

const parseTimestamp = value => {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  return Date.parse(value || '') || 0;
};

const noticeTimestamp = message =>
  parseTimestamp(message.timestamp) ||
  parseTimestamp(message.createTime) ||
  parseTimestamp(message.createdAt) ||
  parseTimestamp(message.time);

const sessionTimestamp = session => parseTimestamp(session._time) || parseTimestamp(session.time);

const noticeSummary = message =>
  _.get(message, 'payload.title') ||
  _.get(message, 'payload.content') ||
  message.title ||
  _.get(message, 'Message.content') ||
  message.content ||
  '';

const isNoticeRead = message => message.isRead === true || message.isRead === 1 || message.isRead === '1' || message.isRead === 'true';

export const buildNoticeSessions = notice => DEFINITIONS.map(definition => {
  const messages = (notice.messages || [])
    .filter(message => getNoticeCategory(message) === definition.category)
    .sort((left, right) => noticeTimestamp(right) - noticeTimestamp(left));
  const latest = messages[0] || {};
  const countKey = definition.category === 'worksheet' ? 'app' : definition.category;
  const timestamp = noticeTimestamp(latest);
  return {
    value: definition.value,
    id: definition.value,
    type: definition.type,
    iconType: definition.iconType,
    name: definition.name,
    count: Number(_.get(notice, ['unreadByCategory', countKey], 0)) || 0,
    msg: { con: noticeSummary(latest) },
    time: timestamp ? new Date(timestamp).toISOString() : '',
    _time: timestamp,
    isPush: true,
    top_info: { isTop: false },
    isFixedNotice: true,
    noticeCategory: definition.category,
    emptyRank: definition.emptyRank,
    unreadEventIds: messages.filter(message => !isNoticeRead(message)).map(message => message.eventId).filter(Boolean),
  };
});

const cloneSession = session => ({
  ...session,
  msg: session.msg ? { ...session.msg } : session.msg,
  top_info: session.top_info ? { ...session.top_info } : session.top_info,
});

export const mergeUnifiedSessionList = (chatSessions, notice) => {
  const reservedValues = DEFINITIONS.map(definition => definition.value);
  const realSessions = (chatSessions || [])
    .filter(session => !reservedValues.includes(session.value))
    .map(cloneSession);

  return realSessions.concat(buildNoticeSessions(notice || {})).sort((left, right) => {
    const leftPinned = _.get(left, 'top_info.isTop') ? 1 : 0;
    const rightPinned = _.get(right, 'top_info.isTop') ? 1 : 0;
    if (rightPinned !== leftPinned) return rightPinned - leftPinned;

    const timeDifference = sessionTimestamp(right) - sessionTimestamp(left);
    if (timeDifference) return timeDifference;

    return (right.emptyRank || 0) - (left.emptyRank || 0);
  });
};

export const selectUnifiedSessionList = state => mergeUnifiedSessionList(_.get(state, 'chat.sessionList', []), _.get(state, 'chat.notice', {}));
