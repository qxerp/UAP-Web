import { getPssId } from 'src/util/pssId';
import _ from 'lodash';
import deploymentAssetPath from 'src/util/deploymentAsset';
import { normalizeChatAttachments, normalizeChatFile } from 'src/pages/chat/utils/attachments';
import { legacyChatFile } from './chatAttachments';

const API_ROOT = '/api/chat';
const ACK_TIMEOUT = 15000;

const request = (path, options = {}) => {
  return fetch(deploymentAssetPath(`${API_ROOT}${path}`), {
    credentials: 'include',
    headers: {
      Authorization: getPssId() || '',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  }).then(response => response.json().catch(() => null).then(body => {
    if (!response.ok || (body && body.code && body.code !== 1 && body.code !== 0)) {
      const error = new Error((body && (body.msg || body.error_description)) || 'IM request failed');
      error.code = body && body.code;
      error.status = response.status;
      throw error;
    }
    return body && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
  }));
};

const getChatWebSocketBase = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const apiServer = _.get(window, ['__api_server__', 'main'], '');
  if (apiServer && apiServer.startsWith('http')) {
    return `${protocol}//${new URL(apiServer).host}`;
  }
  const { hostname, port } = window.location;
  if (
    (hostname === 'localhost' || hostname === '127.0.0.1') &&
    (port === '30001' || port === '30002')
  ) {
    return `${protocol}//127.0.0.1:8881`;
  }
  return `${protocol}//${window.location.host}${window.subPath || ''}`;
};

const messageType = param => {
  if (param.type === 2 || param.image || param.imageId) return 'image';
  if (param.file || param.files || param.fileId) return 'file';
  return 'text';
};

const attachments = param => {
  const files = param.files || (param.file ? [param.file] : []);
  return files.map(file => ({
    fileId: normalizeChatFile(file).url || file.fileId || file.id,
    name: file.name || file.originalName || '',
    size: normalizeChatFile(file).size,
    mimeType: file.mimeType || file.type || '',
  })).filter(file => file.fileId);
};

export const buildSendCommand = (param, conversation) => ({
  conversationId: conversation.conversationId,
  clientMessageId: param.waitingid,
  type: messageType(param),
  body: param.msg || '',
  attachments: attachments(param),
  replyMessageId: (param.refer && param.refer.msgid) || '',
});

export const legacyMessage = (message, conversation, waitingid) => normalizeChatAttachments({
  id: message.messageId,
  waitingid,
  from: message.senderId,
  uname: message.senderName || message.senderId,
  logo: '',
  to: conversation.type === 'group' ? conversation.groupId : conversation.peerAccountId,

  type: message.type === 'image' ? 2 : message.type === 'file' ? 4 : message.type === 'card' ? 5 : 1,
  msg: { con: message.body || '', files: legacyChatFile(message.attachments, message.senderId) },
  card: message.card,
  time: message.createdAt,
  isGroup: conversation.type === 'group',
  sequence: message.sequence,
  clientMessageId: message.clientMessageId,
});

export default class ChatWebSocketAdapter {
  constructor() {
    this.connected = false;
    this.listeners = {};
    this.pending = {};
    this.conversations = {};
    this.memberPreferences = {};
    this.localMessageIds = {};
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.connecting = false;
    this.closed = false;
    this.unavailable = false;
  }

  on(event, handler) {
    this.listeners[event] = this.listeners[event] || [];
    this.listeners[event].push(handler);
    return this;
  }

  off(event, handler) {
    if (!handler) {
      delete this.listeners[event];
    } else {
      this.listeners[event] = (this.listeners[event] || []).filter(item => item !== handler);
    }
    return this;
  }

  dispatch(event, payload) {
    (this.listeners[event] || []).slice().forEach(handler => handler(payload));
  }

  async connect() {
    if (this.connecting || this.connected || this.unavailable) return;

    this.closed = false;
    this.connecting = true;
    try {
      const readiness = await request('/readiness');
      if (!readiness || !readiness.ready) {
        throw new Error('IM service is not ready');
      }
      const sessions = await request('/conversations?limit=100');
      (sessions || []).forEach(session => this.rememberSession(session));
      const ticket = await request('/socket-ticket', { method: 'POST', body: '{}' });
      this.ws = new WebSocket(`${getChatWebSocketBase()}${ticket.websocketPath}?ticket=${encodeURIComponent(ticket.ticket)}`);
      this.ws.onopen = () => {
        const reconnected = this.reconnectAttempts > 0;
        this.connecting = false;
        this.connected = true;
        this.reconnectAttempts = 0;
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
        window.IM_READY = true;
        window.dispatchEvent(new CustomEvent('qxerp-im-readiness', { detail: true }));
        this.dispatch(reconnected ? 'reconnect' : 'connect');
      };
      this.ws.onmessage = event => this.handleEnvelope(JSON.parse(event.data));
      this.ws.onerror = error => this.dispatch('error', error);
      this.ws.onclose = () => {
        this.connecting = false;
        this.connected = false;
        this.dispatch('disconnect');
        if (!this.closed) this.reconnect();
      };
    } catch (error) {
      this.connecting = false;
      // Free editions intentionally do not expose the IM endpoints. Treat a
      // missing readiness endpoint as an unsupported capability rather than a
      // transient network failure, so the dashboard stays quiet and does not
      // retry forever.
      if (error && error.status === 404) {
        this.unavailable = true;
        this.closed = true;
        window.IM_DISABLED = true;
        window.IM_READY = false;
        return;
      }
      window.IM_READY = false;
      window.dispatchEvent(new CustomEvent('qxerp-im-readiness', { detail: false }));
      this.dispatch('error', error);
      if (!this.closed) this.reconnect();
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    if (this.ws) this.ws.close();
  }

  reconnect() {
    if (this.closed || this.reconnectTimer) return;

    this.reconnectAttempts += 1;
    if (this.reconnectAttempts > 100) {
      this.dispatch('reconnect_failed');
      return;
    }
    this.dispatch('reconnecting');
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, Math.min(1000 * this.reconnectAttempts, 10000));
  }

  rememberSession(session) {
    if (session.member && session.conversation) this.memberPreferences[session.conversation.conversationId] = session.member;
    return this.rememberConversation(session.conversation);
  }

  rememberConversation(conversation) {
    if (!conversation) return conversation;
    const normalized = { ...conversation };
    if (normalized.type === 'direct') {
      const self = String(_.get(window, 'md.global.Account.accountId', ''));
      const members = String(normalized.directKey || '').split(':').filter(Boolean);
      normalized.peerAccountId = members.includes(self) ? members.find(id => id !== self) : normalized.peerAccountId;
    }
    this.conversations[normalized.conversationId] = normalized;
    if (normalized.groupId) this.conversations[`group:${normalized.groupId}`] = normalized;
    if (normalized.peerAccountId) this.conversations[`user:${normalized.peerAccountId}`] = normalized;
    return normalized;
  }

  ensureConversation(group, id) {
    id = id === undefined || id === null ? '' : String(id).trim();
    if (!id || (!group && id === String(_.get(window, 'md.global.Account.accountId', '')))) {
      return Promise.reject(new Error('Invalid chat recipient'));
    }
    const key = `${group ? 'group' : 'user'}:${id}`;
    if (this.conversations[key]) return Promise.resolve(this.conversations[key]);
    return request(group ? '/group' : '/direct', {
      method: 'POST',
      body: JSON.stringify(group ? { groupId: id } : { peerAccountId: id }),
    }).then(conversation => this.rememberConversation(conversation));
  }

  handleEnvelope(envelope) {
    if (envelope.type === 'ack') {
      const pending = this.pending[envelope.id];
      if (!pending) return;
      clearTimeout(pending.timer);
      delete this.pending[envelope.id];
      if (envelope.ok) pending.callback(null, pending.format(envelope.data));
      else pending.callback(envelope.error || { code: 'IM_ERROR' });
      return;
    }
    if (envelope.type === 'message.created') {
      const conversation = this.conversations[envelope.conversationId];
      if (!conversation) {
        request('/conversations?limit=100').then(sessions => {
          (sessions || []).forEach(session => this.rememberSession(session));
          if (this.conversations[envelope.conversationId]) this.handleEnvelope(envelope);
        }).catch(error => this.dispatch('error', error));
        return;
      }
      conversation.sequence = Math.max(conversation.sequence || 0, envelope.sequence || 0);
      const message = legacyMessage(envelope.payload, conversation);
      const preference = this.memberPreferences[conversation.conversationId] || {};
      message.isSilent = !!preference.silent;
      message.isPush = !preference.silent;
      message.top_info = { isTop: !!preference.pinned };
      const isOwnMessage = String(envelope.payload.senderId) === String(_.get(window, 'md.global.Account.accountId'));
      if (isOwnMessage && this.localMessageIds[envelope.payload.clientMessageId]) {
        delete this.localMessageIds[envelope.payload.clientMessageId];
        return;
      }
      this.dispatch(conversation.type === 'group' ? 'new group message' : 'new message', message);
    }
  }

  send(type, payload, callback, format = data => data, attempt = 0) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      callback({ code: 'IM_DISCONNECTED' });
      return;
    }
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const timer = setTimeout(() => {
      delete this.pending[id];
      if (attempt < 1 && this.connected) {
        this.send(type, payload, callback, format, attempt + 1);
      } else {
        callback({ code: 'ACK_TIMEOUT' });
      }
    }, ACK_TIMEOUT);
    this.pending[id] = { callback, format, timer };
    this.ws.send(JSON.stringify({ v: 1, id, type, payload }));
  }

  emit(event, param = {}, callback = () => {}) {
    if (['sticky on top', 'silence message', 'remove session'].includes(event)) {
      const id = param.value || param.id;
      const group = Number(param.type) === 2;
      const preference = event === 'sticky on top' ? { pinned: !!param.isTop }
        : event === 'silence message' ? { silent: !!param.isSilent } : { hidden: true };
      this.ensureConversation(group, id).then(conversation => request('/preferences', {
        method: 'POST', body: JSON.stringify({ conversationId: conversation.conversationId, ...preference }),
      }).then(member => {
        this.memberPreferences[conversation.conversationId] = member;
        if (event === 'sticky on top') this.dispatch('new sticky on top', { value: String(id), top_info: { isTop: !!member.pinned } });
        else if (event === 'silence message') this.dispatch('new silence message', { value: String(id), isSilent: !!member.silent });
        else this.dispatch('session removed', { id: String(id), type: Number(param.type) });
        callback(member);
      })).catch(error => callback(error));
      return this;
    }
    if (event === 'send message' || event === 'send group message') {
      const group = event === 'send group message';
      const target = group ? param.togroup : param.touser;
      this.ensureConversation(group, target).then(conversation => {
        const command = buildSendCommand(param, conversation);
        this.localMessageIds[command.clientMessageId] = true;
        this.send('send_message', command, callback, result => {
          const socket = legacyMessage(result.message, conversation, param.waitingid);
          return { ...socket, socket };
        });
      }).catch(error => callback(error));
      return this;
    }
    if (event === 'clear unread') {
      const group = Number(param.type) === 2;
      this.ensureConversation(group, param.id).then(conversation => {
        this.send('mark_read', { conversationId: conversation.conversationId, sequence: conversation.sequence }, callback);
      }).catch(error => callback(error));
      return this;
    }
    if (event === 'operate') {
      const contact = param.contact || {};
      if (!param.isopen || !contact.id) {
        callback({});
        return this;
      }
      this.ensureConversation(Number(contact.type) === 2, contact.id)
        .then(conversation => request('/preferences', {
          method: 'POST', body: JSON.stringify({ conversationId: conversation.conversationId, hidden: false }),
        }).then(member => {
          this.memberPreferences[conversation.conversationId] = member;
          this.dispatch('session preferences', {
            value: String(contact.id), top_info: { isTop: !!member.pinned }, isSilent: !!member.silent,
          });
          callback(conversation);
        }))
        .catch(error => callback(error));
      return this;
    }
    callback({ code: 'IM_UNSUPPORTED', message: `${event} is not supported` });
    return this;
  }
}
