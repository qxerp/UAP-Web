/**
 * Notice WebSocket Hook
 *
 * SEPARATE WebSocket connection for notice events (workflow/app/system notifications).
 * NOT to be confused with IM.socket which is for chat-only functionality.
 *
 * Uses STOMP.js to connect to backend /ws endpoint with STOMP protocol.
 *
 * OUT OF SCOPE (gated):
 * - Chat window, contact management, address book
 * - Session management, personal messaging
 * - Group messaging, message withdrawal
 */

import { Client } from '@stomp/stompjs';
import _ from 'lodash';
import store from 'src/redux/configureStore';
import deploymentAssetPath from 'src/util/deploymentAsset';
import { getPssId } from 'src/util/pssId';
import mdNotification from 'ming-ui/functions/notify';
import { notifyNewNotice, updateBrowserNoticeUnreadCount, disposeBrowserPreferences } from './browserPreferences';

/**
 * Get current projectId
 * Mirrors logic from src/util/index.js (getCurrentProject):
 * localStorage 'currentProjectId' takes precedence, then first available project
 */
const getCurrentProjectId = () => {
  const currentProjectId = localStorage.getItem('currentProjectId');
  if (currentProjectId) return currentProjectId;
  const projects = _.get(md, ['global', 'Account', 'projects']) || [];
  return _.get(projects[0], 'projectId');
};
import * as noticeActions from '../redux/actions/notice';

const PUSH_TYPES = {
  POP: 1,
  CREATE_RECORD: 2,
  OPEN_RECORD: 3,
  OPEN_VIEW: 4,
  OPEN_PAGE: 5,
  OPEN_LINK: 6,
  CARD: 7,
};

const getSubPath = () => window.subPath || '';

const normalizeInternalUrl = url => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.indexOf('/') === 0) return `${getSubPath()}${url}`;
  return `${getSubPath()}/${url}`;
};

const buildWorkflowPushUrl = payload => {
  const pushType = Number(payload.pushType);
  const appPkgId = payload.appPkgId || payload.appPackageId || payload.packageId || payload.relationId || '';
  const worksheetId = payload.worksheetId || payload.appId || '';
  const viewId = payload.viewId || '';
  const rowId = payload.rowId || payload.recordId || '';
  const pageId = payload.pageId || payload.appId || '';

  switch (pushType) {
    case PUSH_TYPES.CREATE_RECORD:
      return appPkgId && worksheetId ? `/app/${appPkgId}/newrecord/${worksheetId}/${viewId || ''}` : '';
    case PUSH_TYPES.OPEN_RECORD:
      return appPkgId && worksheetId && rowId ? `/app/${appPkgId}/${worksheetId}/${viewId || ''}/row/${rowId}` : '';
    case PUSH_TYPES.OPEN_VIEW:
      return appPkgId && worksheetId ? `/app/${appPkgId}/${worksheetId}/${viewId || ''}` : '';
    case PUSH_TYPES.OPEN_PAGE:
      return appPkgId && pageId ? `/app/${appPkgId}/${pageId}` : '';
    case PUSH_TYPES.OPEN_LINK:
      return payload.url || payload.content || '';
    default:
      return '';
  }
};

const openWorkflowPushUrl = payload => {
  const pushType = Number(payload.pushType);
  const openMode = Number(payload.openMode);
  if (pushType === PUSH_TYPES.CREATE_RECORD && openMode !== 2) {
    import('worksheet/common/newRecord/addRecord').then(({ default: addRecord }) => {
      addRecord({
        appId: payload.appPkgId,
        worksheetId: payload.worksheetId || payload.appId,
        viewId: payload.viewId,
      });
    });
    return;
  }
  if (pushType === PUSH_TYPES.OPEN_RECORD && (openMode === 3 || openMode === 4)) {
    import('worksheet/common/recordInfo').then(({ openRecordInfo }) => {
      openRecordInfo({
        appId: payload.appPkgId,
        worksheetId: payload.worksheetId || payload.appId,
        viewId: payload.viewId,
        recordId: payload.rowId || payload.recordId,
        projectId: payload.projectId,
      });
    });
    return;
  }

  const url = buildWorkflowPushUrl(payload);
  if (!url) return;
  const targetUrl = normalizeInternalUrl(url);
  if (openMode === 2) {
    window.open(targetUrl);
  } else {
    window.location.href = targetUrl;
  }
};

const showWorkflowPushPop = payload => {
  const content = payload.content || payload.title || '';
  if (!content) return;
  alert(content, Number(payload.promptType) || 4);
};

const showWorkflowPushCard = payload => {
  const promptType = Number(payload.promptType) || 4;
  const notifyType = {
    1: 'success',
    2: 'error',
    3: 'warning',
    4: 'info',
  }[promptType] || 'info';
  const notify = mdNotification[notifyType] || mdNotification.info || mdNotification.success;
  const buttons = Array.isArray(payload.buttons) ? payload.buttons : [];
  notify({
    title: payload.title || payload.processName || _l('工作流通知'),
    description: payload.content || '',
    content: payload.content || '',
    duration: _.isNumber(payload.duration) ? payload.duration : Number(_.isUndefined(payload.duration) ? 5 : payload.duration),
    btnList: buttons.map(button => ({
      text: button.name || _l('查看'),
      onClick: () => executeWorkflowPushAction(button),
    })),
  });
};

function executeWorkflowPushAction(payload = {}) {
  const pushType = Number(payload.pushType);
  if (pushType === PUSH_TYPES.POP) {
    showWorkflowPushPop(payload);
    return;
  }
  if (pushType === PUSH_TYPES.CARD) {
    showWorkflowPushCard(payload);
    return;
  }
  openWorkflowPushUrl(payload);
}

/**
 * @typedef {Object} NoticeEvent
 * @property {string} eventId - UUID
 * @property {'workflow'|'app'|'system'|'customActionStatus'} eventType
 * @property {'persistent'|'ephemeral'|'both'} deliveryMode
 * @property {string} accountId
 * @property {number} projectId
 * @property {number} timestamp
 * @property {Object} source - { module: 'workflow'|'worksheet'|'system', sourceId: string }
 * @property {Object} payload - subtype-specific
 */

class NoticeSocket {
  constructor() {
    this.client = null;
    this.connected = false;
    this.subscription = null;
    this.userSubscription = null;
    this.reconnectDelay = 5000;
    this.currentAccountId = null;
    this.currentProjectId = null;
    this.handledEventIds = new Set();
  }

  /**
   * Get WebSocket URL based on environment
   */
  getWebSocketUrl() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const apiServer = _.get(window, ['__api_server__', 'main'], '');
    const { hostname, host, port } = window.location;

    // Use API server if available (production)
    if (apiServer && apiServer.startsWith('http')) {
      const url = new URL(apiServer);
      return `${protocol}//${url.host}/notice-ws`;
    }

    // Dev fallback: connect directly to backend on port 8881 (NOT frontend dev server port).
    // In deployed environments, use the current host and let nginx proxy /notice-ws to backend.
    if (
      (hostname === 'localhost' || hostname === '127.0.0.1') &&
      (port === '30001' || port === '30002')
    ) {
      return `${protocol}//localhost:8881/notice-ws`;
    }

    return `${protocol}//${host}${deploymentAssetPath('/notice-ws')}`;
  }

  getSockJsUrl() {
    return this.getWebSocketUrl().replace(/^ws:/, 'http:').replace(/^wss:/, 'https:');
  }

  /**
   * Connect to Notice WebSocket with STOMP protocol
   */
  connect() {
    // Skip if already connected or no global account
    if (this.connected || !md || !md.global || !md.global.Account) {
      return;
    }

    const accountId = md.global.Account.accountId;
    const projectId = getCurrentProjectId();

    console.log('[NoticeSocket] connect - accountId:', accountId, 'projectId:', projectId);

    if (!accountId || !projectId) {
      console.log('[NoticeSocket] connect skipped - missing accountId or projectId');
      return;
    }

    // Avoid reconnection with same params
    if (this.currentAccountId === accountId && this.currentProjectId === projectId) {
      return;
    }

    this.currentAccountId = accountId;
    this.currentProjectId = projectId;

    // Disconnect existing connection if params changed
    if (this.client && this.client.connected) {
      this.disconnect();
    }

    this.client = new Client({
      brokerURL: this.getWebSocketUrl(),
      connectHeaders: this.getAuthHeaders(),
      reconnectDelay: this.reconnectDelay,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: str => {
        if (process.env.NODE_ENV === 'development') {
          console.log('[NoticeSocket STOMP]', str);
        }
      },
      onConnect: () => {
        this.connected = true;
        this.subscribe(accountId, projectId);
        this.fetchInitialState(accountId, projectId);
      },
      onStompError: frame => {
        console.error('[NoticeSocket STOMP Error]', frame.headers, frame.body);
      },
      onWebSocketClose: event => {
        this.connected = false;
        console.log('[NoticeSocket WebSocket closed]', event.code, event.reason);
      },
      onWebSocketError: event => {
        console.error('[NoticeSocket WebSocket error]', event);
      },
    });

    this.client.activate();
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect() {
    disposeBrowserPreferences();
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = null;
    }
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
      this.userSubscription = null;
    }

    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }

    this.connected = false;
    this.currentAccountId = null;
    this.currentProjectId = null;
  }

  /**
   * Subscribe to user's Notice events topic
   * Topic format: /topic/user/{accountId}/project/{projectId}
   */
  subscribe(accountId, projectId) {
    if (!this.client || !this.client.connected) {
      return;
    }

    const destination = `/topic/user/${accountId}/project/${projectId}`;
    const userDestination = `/topic/user/${accountId}`;

    this.subscription = this.client.subscribe(destination, message => {
      try {
        const event = JSON.parse(message.body);
        this.handleEvent(event);
      } catch (error) {
        console.error('[NoticeSocket] Failed to parse event:', error);
      }
    });

    this.userSubscription = this.client.subscribe(userDestination, message => {
      try {
        const event = JSON.parse(message.body);
        this.handleEvent(event);
      } catch (error) {
        console.error('[NoticeSocket] Failed to parse user event:', error);
      }
    });
  }

  /**
   * Handle incoming Notice event based on eventType
   * @param {NoticeEvent} event
   */
  handleEvent(event) {
    if (event && event.eventId) {
      if (this.handledEventIds.has(event.eventId)) return;
      this.handledEventIds.add(event.eventId);
      setTimeout(() => this.handledEventIds.delete(event.eventId), 60000);
    }
    const { eventType, payload, deliveryMode } = event;

    switch (eventType) {
      case 'workflow':
      case 'app':
      case 'system':
        // Persistent events - update inbox store
        if (deliveryMode === 'persistent' || deliveryMode === 'both') {
          store.dispatch(noticeActions.newNoticeMessage(event));
          notifyNewNotice(event);
          this.fetchUnreadCount(event.projectId || this.currentProjectId);
          this.fetchUnreadCounts(event.projectId || this.currentProjectId);
        }
        break;

      case 'customActionStatus':
        // Ephemeral events - update button local state only
        // NOT stored in widget history
        store.dispatch(noticeActions.updateCustomActionStatus(payload));
        break;

      case 'workflowPush':
        // Ephemeral workflow UI push: toast/card/navigation, not stored in inbox
        executeWorkflowPushAction(payload);
        break;

      default:
        console.warn('[NoticeSocket] Unknown eventType:', eventType);
    }
  }

  /**
   * Fetch initial state via REST API on connect
   */
  fetchInitialState(accountId, projectId) {
    // Fetch unread count
    this.fetchUnreadCount(projectId);
    this.fetchUnreadCounts(projectId);

    // Fetch recent messages
    this.fetchRecentMessages(projectId, 20);
  }

  async fetchUnreadCounts(projectId) {
    try {
      const response = await fetch(deploymentAssetPath(`/api/inbox/unread-counts?projectId=${projectId}`), { headers: this.getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        store.dispatch(noticeActions.setNoticeCategoryCounts(_.get(data, 'data', {})));
      }
    } catch (error) {
      console.error('[NoticeSocket] Failed to fetch category unread counts:', error);
    }
  }

  async markCategoryRead(category, projectId = this.currentProjectId) {
    if (!category || !projectId) return;
    const backendCategory = category === 'worksheet' ? 'app' : category;
    try {
      await fetch(deploymentAssetPath('/api/inbox/mark-category-read'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...this.getAuthHeaders() },
        body: JSON.stringify({ category: backendCategory, projectId: Number(projectId) }),
      });
      await this.fetchUnreadCounts(projectId);
      await this.fetchUnreadCount(projectId);
    } catch (error) {
      console.error('[NoticeSocket] Failed to mark category read:', error);
    }
  }

  /**
   * Get authentication headers for API requests
   */
  getAuthHeaders() {
    const accountId = md.global.Account && md.global.Account.accountId ? md.global.Account.accountId : '';
    const projectId = getCurrentProjectId() || '';
    return {
      Authorization: getPssId(),
      AccountId: accountId,
      'X-Account-Id': accountId,
      'X-Project-Id': projectId,
    };
  }

  /**
   * Fetch unread count from REST API
   */
  async fetchUnreadCount(projectId) {
    try {
      console.log('[NoticeSocket] fetchUnreadCount - projectId:', projectId);
      const response = await fetch(deploymentAssetPath(`/api/inbox/unread-count?projectId=${projectId}`), {
        headers: this.getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        // Backend returns { code: 200, msg: "操作成功", data: { count: N } }
        const count = Number(_.get(data, 'data.count', data.count || 0)) || 0;
        console.log('[NoticeSocket] fetchUnreadCount - result:', count, 'raw data:', data);
        store.dispatch(noticeActions.setNoticeUnreadCount(count));
        updateBrowserNoticeUnreadCount(count);
      } else {
        console.error('[NoticeSocket] fetchUnreadCount - HTTP error:', response.status);
      }
    } catch (error) {
      console.error('[NoticeSocket] Failed to fetch unread count:', error);
    }
  }

  /**
   * Fetch recent Notice messages from REST API
   */
  async fetchRecentMessages(projectId, limit = 20) {
    try {
      const response = await fetch(deploymentAssetPath(`/api/inbox/recent?projectId=${projectId}&limit=${limit}`), {
        headers: this.getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        // Backend returns { code: 200, msg: "操作成功", data: { items: [...] } }
        const items = (data.data && data.data.items) || [];
        store.dispatch(noticeActions.setNoticeMessages(items));
      }
    } catch (error) {
      console.error('[NoticeSocket] Failed to fetch recent messages:', error);
    }
  }

  /**
   * Mark Notice events as read via REST API
   * @param {string[]} eventIds - Array of event IDs to mark as read
   */
  async markRead(eventIds) {
    if (!eventIds || eventIds.length === 0) return;
    try {
      const response = await fetch(deploymentAssetPath('/api/inbox/mark-read'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({ eventIds }),
      });
      if (response.ok) {
        const data = await response.json();
        console.log('[NoticeSocket] Marked events as read:', eventIds, data);
      }
    } catch (error) {
      console.error('[NoticeSocket] Failed to mark events as read:', error);
    }
  }
}

// Singleton instance
const noticeSocket = new NoticeSocket();

// Attach to window for global access (e.g., from the right sidebar's message drawer)
if (typeof window !== 'undefined') {
  window.noticeSocket = noticeSocket;
}

export default noticeSocket;

/**
 * Initialize Notice socket connection
 * Call this on app initialization after user authentication
 */
export const initNoticeSocket = () => {
  noticeSocket.connect();
};

/**
 * Disconnect Notice socket
 * Call this on logout
 */
export const disconnectNoticeSocket = () => {
  noticeSocket.disconnect();
};
