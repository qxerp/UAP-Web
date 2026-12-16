function isChatWebSocketPath(url = '') {
  return url.split('?', 1)[0] === '/chat-ws';
}

module.exports = { isChatWebSocketPath };
