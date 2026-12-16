/**
 * Notice Redux Actions
 * 
 * Actions for Notice events (workflow/app/system notifications).
 * 
 * OUT OF SCOPE (gated):
 * - Chat/session/contact management
 * - Personal messaging, group messaging
 */

/**
 * Add a new Notice message to the inbox
 * @param {Object} event - Notice event envelope
 */
export const newNoticeMessage = event => ({
  type: 'NOTICE_NEW_MESSAGE',
  event,
});

/**
 * Update custom action status (ephemeral, for button local state)
 * @param {Object} payload - { actionId, recordId, status, result, progress }
 */
export const updateCustomActionStatus = payload => ({
  type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS',
  payload,
});

/**
 * Set Notice messages list (initial load from REST API)
 * @param {Array} messages - Array of Notice events
 */
export const setNoticeMessages = messages => ({
  type: 'NOTICE_SET_MESSAGES',
  messages,
});

/**
 * Set unread count
 * @param {number} count - Unread message count
 */
export const setNoticeUnreadCount = count => ({
  type: 'NOTICE_SET_UNREAD_COUNT',
  count,
});

export const setNoticeCategoryCounts = counts => ({
  type: 'NOTICE_SET_CATEGORY_COUNTS',
  counts,
});

export const clearNoticeCategoryUnread = category => ({
  type: 'NOTICE_CLEAR_CATEGORY_UNREAD',
  category,
});

/**
 * Clear Notice state on logout
 */
export const clearNoticeState = () => ({
  type: 'NOTICE_CLEAR_STATE',
});

/**
 * Mark Notice messages as read
 * @param {Array} eventIds - Array of event IDs to mark as read
 */
export const markNoticeMessagesRead = eventIds => ({
  type: 'NOTICE_MARK_READ',
  eventIds,
});
