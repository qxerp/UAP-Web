const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
const jsdom = require('jsdom');
const esbuild = require('esbuild');
function fixture() {
 const document = jsdom.jsdom('<div id="root"></div>'); const window = document.defaultView;
 const previous = { window: global.window, document: global.document }; Object.assign(global, { window, document });
 const requests = [], dispatched = [];
 const ajax = { chatSessionItem() { const req = { done(cb) { this.success = cb; return this; }, fail(cb) { this.failure = cb; return this; }, state() { return 'pending'; }, abort() { this.failure({ statusText: 'abort' }); } }; requests.push(req); return req; } };
 const mocks = { react: React, 'react-redux': { connect: () => component => component }, lodash: require('lodash'), classnames: require('classnames'),
 'ming-ui/components/LoadDiv': () => React.createElement('span', { className: 'spinner' }, 'loading'),
 'ming-ui/decorators/withClickAway': {}, 'ming-ui/decorators/createDecoratedComponent': () => ({ children }) => React.createElement('div', null, children),
 './index.less': {}, '../../utils/ajax': ajax, '../../utils/socket': { Contact: { recordAction() {} } },
 '../../redux/actions': Object.fromEntries(['addCurrentSession', 'removeCurrentSession', 'removeMessages', 'updateSessionList', 'setNewCurrentSession', 'setVisible'].map(name => [name, payload => ({ type: name, payload })])),
 '../ChatPanelSession': ({ session }) => React.createElement('div', { className: 'session' }, session.fullname),
 '../../components/Inbox': { Inbox: () => null }, '../../components/Inbox/constants': { INBOXTYPES: {} } };
 const context = { exports: {}, window, alert() {}, _l: s => s, require: id => { if (!(id in mocks)) throw Error(id); return mocks[id]; } }; context.module = { exports: context.exports };
 vm.runInNewContext(esbuild.transformSync(fs.readFileSync('src/pages/chat/containers/ChatPanel/index.js', 'utf8'), { loader: 'jsx', format: 'cjs' }).code, context);
 const Component = context.module.exports.default; const root = document.getElementById('root'); let instance;
 const base = { currentSession: {}, currentSessionList: [], visible: true, dispatch: a => dispatched.push(a) };
 return { root, requests, dispatched, get instance() { return instance; }, render(props = {}) { act(() => { ReactDOM.render(React.createElement(Component, { ...base, ...props, ref: value => { instance = value; } }), root); }); }, cleanup() { ReactDOM.unmountComponentAtNode(root); window.close(); Object.assign(global, previous); } };
}
test('first chat completion removes loading without a second click and renders new session', () => {
 const f = fixture(); try { f.render(); const session = { value: 'user-17' }; f.render({ currentSession: session }); assert.ok(f.root.querySelector('.spinner'));
 act(() => f.requests[0].success({ accountId: 'user-17', fullname: 'Test', isContact: true })); assert.equal(f.root.querySelector('.spinner'), null);
 f.render({ currentSession: session, currentSessionList: [{ accountId: 'user-17', fullname: 'Test' }] }); assert.equal(f.root.querySelector('.session').textContent, 'Test');
 } finally { f.cleanup(); }
});
test('failed first request shows retry instead of an endless spinner', () => {
 const f = fixture(); try { f.render(); f.render({ currentSession: { value: 'user-17' } }); act(() => f.requests[0].failure({ status: 500 }));
 assert.equal(f.root.querySelector('.spinner'), null); assert.ok(f.root.querySelector('.ChatPanel-error'));
 act(() => f.instance.handleReset()); assert.equal(f.requests.length, 2); assert.ok(f.root.querySelector('.spinner'));
 } finally { f.cleanup(); }
});
test('non-contact canChat peer opens without caching a contact-based denial', () => {
 const f=fixture();try {
  f.render();f.render({currentSession:{value:'peer'}});
  act(()=>f.requests[0].success({accountId:'peer',fullname:'Peer',isContact:false,canChat:true}));
  assert.equal(f.dispatched.filter(a=>a.type==='updateSessionList' && a.payload.isContact===false).length,0);
 } finally {f.cleanup();}
});
test('switching chats ignores aborted or late results from the previous request', () => {
 const f = fixture(); try { f.render(); f.render({ currentSession: { value: 'a' } }); f.render({ currentSession: { value: 'b' } });
 act(() => f.requests[0].success({ accountId: 'a', isContact: true }));
 assert.ok(f.root.querySelector('.spinner')); assert.equal(f.dispatched.length, 0);
 act(() => f.requests[1].success({ accountId: 'b', isContact: true }));
 assert.equal(f.root.querySelector('.spinner'), null); assert.equal(f.dispatched.length, 1); assert.equal(f.dispatched[0].payload.accountId, 'b');
 } finally { f.cleanup(); }
});
