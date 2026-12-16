const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const jsdom = require('jsdom');

for (const result of [1, 13, 14, 'error']) {
  test(`second factor handles result ${result} without authenticating a reset state`, () => {
    const document = jsdom.jsdom('<div id="root"></div>');
    const window = document.defaultView;
    const previous = { window: global.window, document: global.document };
    Object.assign(global, { window, document });
    const redirects = []; const sessions = []; const alerts = [];
    const source = fs.readFileSync('src/pages/account/container/twofactor.jsx', 'utf8');
    const code = esbuild.transformSync(source, { loader: 'jsx', format: 'cjs' }).code;
    const mocks = {
      react: React, classnames: require('classnames'), lodash: require('lodash'), '../config': {},
      '../util': { inputFocusFn() {}, inputBlurFn() {}, getDataByFilterXSS: s => s },
      'src/util': { getRequest: () => ({ ReturnUrl: '/app/test?a=1' }) },
      'src/util/pssId': { setPssId: s => sessions.push(s) },
      'src/api/login': { mDTwofactorLogin(args) { assert.equal(args.verifyCode, '123456'); return { then(ok, fail) { if (result === 'error') fail(); else ok({ accountResult: result, sessionId: 'session', state: 'change-state' }); } }; } },
      '../components/message.less': {},
    };
    const context = { exports: {}, require: id => mocks[id], _l: s => s, alert: s => alerts.push(s),
      window: { subPath: '', location: { replace: s => redirects.push(s) } }, location: { replace: s => redirects.push(s) }, navigator: window.navigator,
      setInterval, clearInterval, $: () => ({ removeClass() {} }),
    };
    context.module = { exports: context.exports }; vm.runInNewContext(code, context);
    const root = document.getElementById('root');
    try {
      act(() => { ReactDOM.render(React.createElement(context.module.exports.default, { type: 2, state: 'factor-state', updataState() {}, sendFn() {} }), root); });
      act(() => Simulate.change(root.querySelector('.txtLoginCode'), { target: { value: '123456' } }));
      act(() => Simulate.click(root.querySelector('.btnForLogin')));
      if (result === 1) { assert.deepEqual(sessions, ['session']); assert.deepEqual(redirects, ['/app/test?a=1']); }
      else if (result === 'error') { assert.equal(alerts.length, 1); assert.equal(root.querySelector('.btnForLogin').textContent, '确认'); }
      else { assert.equal(sessions.length, 0); assert.equal(redirects[0], `/resetPassword.htm?state=change-state&type=${result === 13 ? 1 : 2}&ReturnUrl=%2Fapp%2Ftest%3Fa%3D1`); }
    } finally { ReactDOM.unmountComponentAtNode(root); window.close(); Object.assign(global, previous); }
  });
}
