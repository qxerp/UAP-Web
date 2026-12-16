/**
 * Notice Redux Reducer
 * 
 * Handles Notice events (workflow/app/system notifications).
 * 
 * OUT OF SCOPE (gated):
 * - Chat/session/contact management
 * - Personal messaging, group messaging
 */

import _ from 'lodash';
import { getNoticeCategory } from '../../utils/noticeCategory';

/**
 * Initial state for Notice store
 */
const initialState = {
  /** @type {Array} List of Notice messages */
  messages: [],
  /** @type {number} Unread message count */
  unreadCount: 0,
  unreadByCategory: { system: 0, app: 0, workflow: 0 },
  /** @type {Object} Custom action statuses by actionId+recordId */
  customActionStatuses: {},
};

const noticeUnreadByCategory = (state = initialState.unreadByCategory, action) => {
  switch (action.type) {
    case 'NOTICE_SET_CATEGORY_COUNTS':
      return {
        system: Number(_.get(action, 'counts.system', 0)) || 0,
        app: Number(_.get(action, 'counts.app', 0)) || 0,
        workflow: Number(_.get(action, 'counts.workflow', 0)) || 0,
      };
    case 'NOTICE_NEW_MESSAGE': {
      const category = getNoticeCategory(action.event);
      return category ? { ...state, [category === 'worksheet' ? 'app' : category]: (state[category === 'worksheet' ? 'app' : category] || 0) + 1 } : state;
    }
    case 'NOTICE_CLEAR_CATEGORY_UNREAD': {
      const category = action.category === 'worksheet' ? 'app' : action.category;
      return category && Object.prototype.hasOwnProperty.call(state, category) ? { ...state, [category]: 0 } : state;
    }
    case 'NOTICE_CLEAR_STATE':
      return initialState.unreadByCategory;
    default:
      return state;
  }
};

/**
 * Notice messages reducer
 * @param {Object} state
 * @param {Object} action
 */
const noticeMessages = (state = initialState.messages, action) => {
  switch (action.type) {
    case 'NOTICE_SET_MESSAGES':
      return action.messages || [];
    
    case 'NOTICE_NEW_MESSAGE':
      // Add new message at the beginning, deduplicate by eventId
      if (!action.event || !action.event.eventId) {
        return state;
      }
      const exists = state.some(msg => msg.eventId === action.event.eventId);
      if (exists) {
        return state;
      }
      return [action.event, ...state];
    
    case 'NOTICE_MARK_READ':
      // Mark specific messages as read
      const readEventIds = action.eventIds || [];
      return state.map(msg => 
        readEventIds.includes(msg.eventId) 
          ? { ...msg, isRead: true } 
          : msg
      );
    
    case 'NOTICE_CLEAR_STATE':
      return [];
    
    default:
      return state;
  }
};

/**
 * Notice unread count reducer
 * @param {Object} state
 * @param {Object} action
 */
const noticeUnreadCount = (state = initialState.unreadCount, action) => {
  switch (action.type) {
    case 'NOTICE_SET_UNREAD_COUNT':
      return action.count || 0;
    
    case 'NOTICE_NEW_MESSAGE':
      // Increment unread count for new persistent message
      return state + 1;
    
    case 'NOTICE_MARK_READ':
      const readCount = (action.eventIds || []).length;
      return Math.max(0, state - readCount);
    
    case 'NOTICE_CLEAR_STATE':
      return 0;
    
    default:
      return state;
  }
};

/**
 * Custom action statuses reducer
 * Stores real-time status updates for custom buttons
 * Key format: `${actionId}_${recordId}`
 * @param {Object} state
 * @param {Object} action
 */
const customActionStatuses = (state = initialState.customActionStatuses, action) => {
  switch (action.type) {
    case 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS':
      const { payload } = action;
      if (!payload || !payload.actionId) {
        return state;
      }
      const key = payload.recordId 
        ? `${payload.actionId}_${payload.recordId}` 
        : payload.actionId;
      return {
        ...state,
        [key]: payload,
      };
    
    case 'NOTICE_CLEAR_STATE':
      return {};
    
    default:
      return state;
  }
};

export default function noticeReducer(state = initialState, action) {
  if (action.type === 'NOTICE_NEW_MESSAGE') {
    const exists = action.event && action.event.eventId && (state.messages || []).some(msg => msg.eventId === action.event.eventId);
    if (exists) {
      return state;
    }
  }
  return {
    messages: noticeMessages(state.messages, action),
    unreadCount: noticeUnreadCount(state.unreadCount, action),
    unreadByCategory: noticeUnreadByCategory(state.unreadByCategory, action),
    customActionStatuses: customActionStatuses(state.customActionStatuses, action),
  };
}
