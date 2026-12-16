/**
 * Notice Redux Reducer Unit Tests
 * 
 * Tests:
 * - NOTICE_NEW_MESSAGE adds message and increments unread count
 * - NOTICE_UPDATE_CUSTOM_ACTION_STATUS updates customActionStatuses map
 * - NOTICE_MARK_READ marks messages as read and decrements count
 * - Deduplication by eventId
 */

import noticeReducer from '../reducers/notice';

describe('Notice Redux Reducer', () => {
  const initialState = {
    messages: [],
    unreadCount: 0,
    customActionStatuses: {},
  };

  const createTestEvent = (overrides = {}) => ({
    eventId: 'test-event-001',
    eventType: 'workflow',
    deliveryMode: 'persistent',
    accountId: 'user-001',
    projectId: 100,
    timestamp: Date.now(),
    source: {
      module: 'workflow',
      sourceId: 'process-001',
    },
    payload: {
      title: 'Test Event',
      content: 'Test Content',
      status: 'running',
    },
    ...overrides,
  });

  describe('messages reducer', () => {
    it('should return initial state', () => {
      const result = noticeReducer(undefined, { type: 'UNKNOWN' });
      expect(result.messages).toEqual([]);
    });

    it('should handle NOTICE_SET_MESSAGES', () => {
      const messages = [createTestEvent({ eventId: 'event-1' }), createTestEvent({ eventId: 'event-2' })];
      const action = { type: 'NOTICE_SET_MESSAGES', messages };
      const result = noticeReducer(initialState, action);
      expect(result.messages).toEqual(messages);
    });

    it('should handle NOTICE_NEW_MESSAGE - adds new message at beginning', () => {
      const existingState = {
        ...initialState,
        messages: [createTestEvent({ eventId: 'event-1' })],
      };
      const newEvent = createTestEvent({ eventId: 'event-2' });
      const action = { type: 'NOTICE_NEW_MESSAGE', event: newEvent };
      const result = noticeReducer(existingState, action);
      expect(result.messages.length).toBe(2);
      expect(result.messages[0].eventId).toBe('event-2');
      expect(result.messages[1].eventId).toBe('event-1');
    });

    it('should handle NOTICE_NEW_MESSAGE - deduplicates by eventId', () => {
      const existingEvent = createTestEvent({ eventId: 'event-1' });
      const existingState = {
        ...initialState,
        messages: [existingEvent],
      };
      const action = { type: 'NOTICE_NEW_MESSAGE', event: existingEvent };
      const result = noticeReducer(existingState, action);
      expect(result.messages.length).toBe(1);
    });

    it('should handle NOTICE_NEW_MESSAGE - ignores message without eventId', () => {
      const existingState = {
        ...initialState,
        messages: [createTestEvent({ eventId: 'event-1' })],
      };
      const action = { type: 'NOTICE_NEW_MESSAGE', event: { payload: {} } };
      const result = noticeReducer(existingState, action);
      expect(result.messages.length).toBe(1);
    });

    it('should handle NOTICE_MARK_READ - marks specific messages as read', () => {
      const existingState = {
        ...initialState,
        messages: [
          createTestEvent({ eventId: 'event-1', isRead: false }),
          createTestEvent({ eventId: 'event-2', isRead: false }),
          createTestEvent({ eventId: 'event-3', isRead: false }),
        ],
      };
      const action = { type: 'NOTICE_MARK_READ', eventIds: ['event-1', 'event-2'] };
      const result = noticeReducer(existingState, action);
      expect(result.messages[0].isRead).toBe(true);
      expect(result.messages[1].isRead).toBe(true);
      expect(result.messages[2].isRead).toBe(false);
    });

    it('should handle NOTICE_CLEAR_STATE - clears messages', () => {
      const existingState = {
        ...initialState,
        messages: [createTestEvent({ eventId: 'event-1' })],
      };
      const action = { type: 'NOTICE_CLEAR_STATE' };
      const result = noticeReducer(existingState, action);
      expect(result.messages).toEqual([]);
    });
  });

  describe('unreadCount reducer', () => {
    it('should return initial state', () => {
      const result = noticeReducer(undefined, { type: 'UNKNOWN' });
      expect(result.unreadCount).toBe(0);
    });

    it('should handle NOTICE_SET_UNREAD_COUNT', () => {
      const action = { type: 'NOTICE_SET_UNREAD_COUNT', count: 10 };
      const result = noticeReducer(initialState, action);
      expect(result.unreadCount).toBe(10);
    });

    it('should handle NOTICE_SET_UNREAD_COUNT - defaults to 0 for null/undefined', () => {
      const action1 = { type: 'NOTICE_SET_UNREAD_COUNT', count: null };
      const action2 = { type: 'NOTICE_SET_UNREAD_COUNT', count: undefined };
      expect(noticeReducer(initialState, action1).unreadCount).toBe(0);
      expect(noticeReducer(initialState, action2).unreadCount).toBe(0);
    });

    it('should handle NOTICE_NEW_MESSAGE - increments unread count', () => {
      const existingState = { ...initialState, unreadCount: 5 };
      const action = { type: 'NOTICE_NEW_MESSAGE', event: createTestEvent() };
      const result = noticeReducer(existingState, action);
      expect(result.unreadCount).toBe(6);
    });

    it('should handle NOTICE_MARK_READ - decrements unread count by number of eventIds', () => {
      const existingState = { ...initialState, unreadCount: 10 };
      const action = { type: 'NOTICE_MARK_READ', eventIds: ['event-1', 'event-2', 'event-3'] };
      const result = noticeReducer(existingState, action);
      expect(result.unreadCount).toBe(7);
    });

    it('should handle NOTICE_MARK_READ - does not go below 0', () => {
      const existingState = { ...initialState, unreadCount: 1 };
      const action = { type: 'NOTICE_MARK_READ', eventIds: ['event-1', 'event-2'] };
      const result = noticeReducer(existingState, action);
      expect(result.unreadCount).toBe(0);
    });

    it('should handle NOTICE_MARK_READ - handles empty eventIds', () => {
      const existingState = { ...initialState, unreadCount: 5 };
      const action = { type: 'NOTICE_MARK_READ', eventIds: [] };
      const result = noticeReducer(existingState, action);
      expect(result.unreadCount).toBe(5);
    });

    it('should handle NOTICE_CLEAR_STATE - resets unread count to 0', () => {
      const existingState = { ...initialState, unreadCount: 15 };
      const action = { type: 'NOTICE_CLEAR_STATE' };
      const result = noticeReducer(existingState, action);
      expect(result.unreadCount).toBe(0);
    });
  });

  describe('customActionStatuses reducer', () => {
    it('should return initial state', () => {
      const result = noticeReducer(undefined, { type: 'UNKNOWN' });
      expect(result.customActionStatuses).toEqual({});
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - adds status with actionId_recordId key', () => {
      const payload = {
        actionId: 'btn-001',
        recordId: 'rec-001',
        status: 'success',
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload };
      const result = noticeReducer(initialState, action);
      expect(result.customActionStatuses['btn-001_rec-001']).toEqual(payload);
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - uses only actionId when no recordId', () => {
      const payload = {
        actionId: 'btn-001',
        status: 'running',
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload };
      const result = noticeReducer(initialState, action);
      expect(result.customActionStatuses['btn-001']).toEqual(payload);
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - overwrites existing status', () => {
      const existingState = {
        ...initialState,
        customActionStatuses: {
          'btn-001_rec-001': {
            actionId: 'btn-001',
            recordId: 'rec-001',
            status: 'running',
          },
        },
      };
      const payload = {
        actionId: 'btn-001',
        recordId: 'rec-001',
        status: 'success',
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload };
      const result = noticeReducer(existingState, action);
      expect(result.customActionStatuses['btn-001_rec-001'].status).toBe('success');
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - ignores payload without actionId', () => {
      const existingState = {
        ...initialState,
        customActionStatuses: {
          'existing-key': { status: 'running' },
        },
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload: { status: 'success' } };
      const result = noticeReducer(existingState, action);
      expect(result.customActionStatuses).toEqual(existingState.customActionStatuses);
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - ignores null payload', () => {
      const existingState = {
        ...initialState,
        customActionStatuses: {
          'existing-key': { actionId: 'btn-001', status: 'running' },
        },
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload: null };
      const result = noticeReducer(existingState, action);
      expect(result.customActionStatuses).toEqual(existingState.customActionStatuses);
    });

    it('should handle NOTICE_CLEAR_STATE - clears customActionStatuses', () => {
      const existingState = {
        ...initialState,
        customActionStatuses: {
          'btn-001': { actionId: 'btn-001', status: 'success' },
          'btn-002': { actionId: 'btn-002', status: 'failure' },
        },
      };
      const action = { type: 'NOTICE_CLEAR_STATE' };
      const result = noticeReducer(existingState, action);
      expect(result.customActionStatuses).toEqual({});
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - stores result code and message', () => {
      const payload = {
        actionId: 'btn-001',
        recordId: 'rec-001',
        status: 'failure',
        result: {
          code: 500,
          message: 'Action failed',
        },
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload };
      const result = noticeReducer(initialState, action);
      expect(result.customActionStatuses['btn-001_rec-001'].result.code).toBe(500);
      expect(result.customActionStatuses['btn-001_rec-001'].result.message).toBe('Action failed');
    });

    it('should handle NOTICE_UPDATE_CUSTOM_ACTION_STATUS - stores progress info', () => {
      const payload = {
        actionId: 'btn-001',
        recordId: 'rec-001',
        status: 'running',
        progress: {
          current: 3,
          total: 10,
          message: 'Processing...',
        },
      };
      const action = { type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS', payload };
      const result = noticeReducer(initialState, action);
      expect(result.customActionStatuses['btn-001_rec-001'].progress.current).toBe(3);
      expect(result.customActionStatuses['btn-001_rec-001'].progress.total).toBe(10);
    });
  });

  describe('combined reducer', () => {
    it('should handle multiple actions in sequence', () => {
      let state = initialState;
      
      // Add messages
      state = noticeReducer(state, {
        type: 'NOTICE_SET_MESSAGES',
        messages: [createTestEvent({ eventId: 'event-1' })],
      });
      expect(state.messages.length).toBe(1);
      expect(state.unreadCount).toBe(0);

      // Add new message
      state = noticeReducer(state, {
        type: 'NOTICE_NEW_MESSAGE',
        event: createTestEvent({ eventId: 'event-2' }),
      });
      expect(state.messages.length).toBe(2);
      expect(state.unreadCount).toBe(1);

      // Update custom action status
      state = noticeReducer(state, {
        type: 'NOTICE_UPDATE_CUSTOM_ACTION_STATUS',
        payload: { actionId: 'btn-001', status: 'success' },
      });
      expect(state.customActionStatuses['btn-001'].status).toBe('success');

      // Mark as read
      state = noticeReducer(state, {
        type: 'NOTICE_MARK_READ',
        eventIds: ['event-2'],
      });
      expect(state.messages[0].isRead).toBe(true);
      expect(state.unreadCount).toBe(0);

      // Clear state
      state = noticeReducer(state, { type: 'NOTICE_CLEAR_STATE' });
      expect(state.messages).toEqual([]);
      expect(state.unreadCount).toBe(0);
      expect(state.customActionStatuses).toEqual({});
    });
  });
});