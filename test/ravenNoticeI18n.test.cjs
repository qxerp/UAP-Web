const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
const jsdom = require('jsdom');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const Builder = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;

test('English Raven localizes raw progress error notices at the rendering boundary', async () => {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), ctx);
  const previousTranslate = global._l;
  global._l = (key, ...args) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
  const document = jsdom.jsdom('<div id="root"></div>', { url: 'https://example.test' });
  const win = document.defaultView;
  Object.defineProperty(win, 'localStorage', { value: { getItem: () => '', setItem() {}, removeItem() {} } });
  delete global.navigator;
  Object.assign(global, { window: win, document, navigator: win.navigator, HTMLElement: win.HTMLElement, SVGElement: win.HTMLElement, Element: win.Element, Node: win.Node, requestAnimationFrame: cb => setTimeout(cb, 0), cancelAnimationFrame: clearTimeout });
  win.requestAnimationFrame = global.requestAnimationFrame;
  win.cancelAnimationFrame = clearTimeout;
  let stream;
  const api = { subscribeEvents: options => { stream = options; return () => {}; } };
  const root = document.getElementById('root');
  try {
    await act(async () => ReactDOM.render(React.createElement(Builder, { api, initialState: { sessionId: 'notice-test', revision: 1, state: 'IDLE', currentPlanVersion: 0, plans: [], activeJobId: '' } }), root));
    assert.ok(stream, 'the real component must subscribe to progress');
    for (const [raw, expected] of [
      ['进度事件未通过一致性校验，正在重新同步', 'Progress event failed consistency verification; resynchronizing'],
      ['进度位置保存失败，正在重新连接', 'Unable to save the progress cursor; reconnecting'],
      ['收到其他搭建会话的进度，已忽略', 'Ignored progress from another build session'],
    ]) {
      await act(async () => stream.onError(new Error(raw)));
      const text = root.querySelector('[aria-live="polite"]').textContent;
      assert.equal(text, expected);
    }
    await act(async () => stream.onError(new Error('HTTP 404')));
    assert.equal(root.querySelector('[aria-live="polite"]').textContent, 'HTTP 404');
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    win.close();
    for (const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame']) delete global[key];
    global._l = previousTranslate;
  }
});
