const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const { EventEmitter } = require('node:events');

test('chat disconnect notices expire and do not repeat during one outage', () => {
  const socket = new EventEmitter();
  const notices = [];
  const timers = [];
  const notify = { error: options => notices.push(options), success: options => notices.push(options), close() {} };
  const module = { exports: {} };
  const source = fs.readFileSync('src/pages/chat/utils/socketEvent.js', 'utf8');
  const code = esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code;
  vm.runInNewContext(code, {
    module, exports: module.exports, IM: { socket }, _l: text => text, _: require('lodash'),
    window: { config: {}, localStorage: { getItem: () => '' } },
    setTimeout: callback => { timers.push(callback); return timers.length; }, clearTimeout() {}, Date,
    require: name => {
      if (name === 'react') return require('react');
      if (name === 'ming-ui/functions/notify') return { __esModule: true, default: notify };
      if (name === './index') return { removeFlashTitle() {} };
      if (name === '../redux/actions') return { refresh: () => ({ type: 'refresh' }) };
      return {};
    },
  });
  module.exports.stateInit.call({ props: { dispatch() {} } });
  socket.emit('error', {});
  for (let i = 0; i < 5; i++) { socket.emit('error', {}); socket.emit('disconnect'); }
  timers.splice(0).forEach(callback => callback());
  assert.equal(notices.length, 1);
  assert.equal(notices[0].title, '聊天连接暂不可用，正在后台重连');
  assert.equal(notices[0].duration, 3);
  assert.ok(!notices[0].loading);
  socket.emit('reconnect_failed');
  assert.equal(notices.length, 1, 'retry exhaustion must not create another permanent notice');
  socket.emit('reconnect_failed');
  assert.equal(notices.length, 1);
  socket.emit('reconnecting');
  socket.emit('reconnect');
  assert.equal(notices.length, 2);
  assert.equal(notices[1].title, '聊天连接已恢复');
  assert.equal(notices[1].duration, 2);
  socket.emit('reconnect');
  assert.equal(notices.length, 2, 'recovery notice must appear only once');
});
