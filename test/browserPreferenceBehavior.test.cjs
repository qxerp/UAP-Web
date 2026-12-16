const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');

function environment() {
  const callbacks = new Map(); const timers = new Map(); let id = 0; let plays = 0;
  const audio = { play: () => { plays++; return Promise.reject(new Error('autoplay blocked')); }, pause() {} };
  const document = { title: 'Workplace', hidden: true, body: { appendChild() {} }, getElementById: () => null, createElement: () => audio,
    addEventListener: (name, fn) => callbacks.set(name, fn), removeEventListener: name => callbacks.delete(name) };
  const window = { document, Event: class { constructor(type) { this.type = type; } }, subPath: '',
    setInterval: fn => { timers.set(++id, fn); return id; }, clearInterval: key => timers.delete(key),
    addEventListener: (name, fn) => callbacks.set(name, fn), removeEventListener: name => callbacks.delete(name), dispatchEvent() {} };
  window.top = window; window.self = window;
  const load = (file, dependencies = {}) => {
    const module = { exports: {} };
    const code = esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code;
    vm.runInNewContext(code, { module, exports: module.exports, window, document, _l: s => s, md: { global: { Account: { accountId: '1' } } },
      setTimeout: () => 1, clearTimeout() {}, fetch: async () => ({ ok: true, json: async () => ({ data: { items: [], count: 0 } }) }),
      require: name => dependencies[name] || {}, console });
    return module.exports;
  };
  return { window, document, callbacks, timers, audio, load, plays: () => plays };
}
const file = 'src/pages/chat/utils/browserPreferences.js';

test('saved preferences restore false values and homepage mode; sound/flash are independent', async () => {
  const e = environment(); const p = e.load(file);
  p.applyBrowserPreferences({});
  assert.equal(e.window.isOpenMessageSound, false); assert.equal(e.window.isOpenMessageTwinkle, false);
  p.applyBrowserPreferences({ isOpenMessageSound: '0', isOpenMessageTwinkle: '1', backHomepageWay: '2' });
  assert.equal(e.window.isOpenMessageSound, false); assert.equal(e.window.backHomepageWay, 2);
  p.notifyNewNotice({ eventId: 'one', eventType: 'workflow', deliveryMode: 'persistent' });
  assert.equal(e.plays(), 0); assert.equal(e.timers.size, 1);
  [...e.timers.values()][0](); assert.match(e.document.title, /新消息/);
  p.applyBrowserPreferences({ isOpenMessageSound: true, isOpenMessageTwinkle: false, backHomepageWay: 1 });
  assert.equal(e.timers.size, 0); assert.equal(e.document.title, 'Workplace');
  p.notifyNewNotice({ eventId: 'two', eventType: 'app', deliveryMode: 'both' });
  await Promise.resolve(); await Promise.resolve();
  assert.equal(e.plays(), 1); assert.equal(e.timers.size, 0);
  p.disposeBrowserPreferences();
});

test('duplicate/history/ephemeral events do not repeat prompts; focus and zero unread clear title', async () => {
  const e = environment(); const p = e.load(file);
  p.applyBrowserPreferences({ isOpenMessageSound: true, isOpenMessageTwinkle: true });
  const event = { eventId: 'one', eventType: 'system', deliveryMode: 'persistent' };
  p.notifyNewNotice(event); p.notifyNewNotice(event);
  p.notifyNewNotice({ ...event, eventId: 'ephemeral', deliveryMode: 'ephemeral' });
  await Promise.resolve(); await Promise.resolve(); assert.equal(e.plays(), 1);
  [...e.timers.values()][0](); e.callbacks.get('focus')();
  assert.equal(e.document.title, 'Workplace'); assert.equal(e.timers.size, 0);
  p.notifyNewNotice({ ...event, eventId: 'next' }); p.updateBrowserNoticeUnreadCount(0);
  assert.equal(e.timers.size, 0);
  p.disposeBrowserPreferences(); assert.equal(e.callbacks.size, 0);
});

test('actual notice socket prompts live events once but never restored history', async () => {
  const e = environment(); const p = e.load(file); p.applyBrowserPreferences({ isOpenMessageSound: true, isOpenMessageTwinkle: true });
  const actions = { newNoticeMessage: event => ({ type: 'new', event }), setNoticeMessages: items => ({ type: 'history', items }) };
  const notices = [];
  const socket = e.load('src/pages/chat/utils/noticeSocket.js', {
    '@stomp/stompjs': { Client: class {} }, lodash: require('lodash'),
    'src/redux/configureStore': { dispatch: action => notices.push(action) }, 'src/util/pssId': { getPssId: () => '' },
    '../redux/actions/notice': actions, './browserPreferences': p,
  }).default;
  socket.fetchUnreadCount = () => {}; socket.fetchUnreadCounts = () => {};
  await socket.fetchRecentMessages(7); assert.equal(e.plays(), 0);
  const event = { eventId: 'live', eventType: 'workflow', deliveryMode: 'persistent', projectId: 7 };
  socket.handleEvent(event); socket.handleEvent(event);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(e.plays(), 1); assert.equal(notices.filter(x => x.type === 'new').length, 1);
  socket.disconnect(); assert.equal(e.timers.size, 0);
});

test('application homepage button honors direct and hover modes without overwriting preference', () => {
  const source = fs.readFileSync('src/pages/PageHeader/AppPkgHeader/AppDetail/index.jsx', 'utf8');
  const snippet = source.slice(source.indexOf('    const renderHomepageIconWrap = () => {'), source.indexOf('    const renderAppDetailWrap ='));
  const code = esbuild.transformSync(`module.exports=function(){${snippet};return renderHomepageIconWrap();}`, { loader: 'jsx', format: 'cjs' }).code;
  const e = environment(); const module = { exports: {} }; let navigations = 0; let side = 0;
  vm.runInNewContext(code, { module, React, window: e.window, navigateTo: () => navigations++, Icon: () => null, HomepageIcon: () => null, clearTimeout() {} });
  e.window.backHomepageWay = 1; module.exports.call({}).props.onClick(); assert.equal(navigations, 1);
  e.window.backHomepageWay = 2;
  const node = module.exports.call({ changeIndexVisible: () => side++ });
  assert.equal(e.window.backHomepageWay, 2); node.props.onMouseEnter(); assert.equal(side, 1);
});
