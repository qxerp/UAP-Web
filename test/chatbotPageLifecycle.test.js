const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const documentFixture = require('jsdom').jsdom('<div id="root"></div>');
global.window = documentFixture.defaultView;
global.document = documentFixture;
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;
Object.defineProperty(global, 'navigator', { value: window.navigator, configurable: true });
global._l = value => value;
// React 16's browser scheduler retains Node's MessageChannel ports.
global.MessageChannel = undefined;
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
const calls = [];
const api = { getPage: args => new Promise((resolve, reject) => calls.push({ args, resolve, reject })) };
const source = fs.readFileSync(path.join(__dirname, '../src/pages/Chatbot/Page.jsx'), 'utf8')
  .replace("import React, { useEffect, useState } from 'react';", 'const { useEffect, useState } = React;')
  .replace("import { LoadDiv } from 'ming-ui';", 'const LoadDiv = () => React.createElement("div", null, "loading");')
  .replace("import chatbotPageApi from 'src/api/chatbotPage';", 'const chatbotPageApi = api;')
  .replace('export default function', 'return function');
const compiled = require('babel-core').transform(source, { babelrc: false, plugins: ['transform-react-jsx'], parserOpts: { allowReturnOutsideFunction: true } }).code;
const Page = new Function('React', 'api', compiled)(React, api);
const root = document.getElementById('root');
const render = (appId, chatbotId) => act(() => { ReactDOM.render(React.createElement(Page, { appId, chatbotId }), root); });
const config = name => ({ name, description: '<script>unsafe</script>', welcomeMessage: '欢迎', presetQuestions: ['帮助'] });

test('page ignores obsolete requests, clears prior app content, and handles denial', async () => {
  render('app-a', 'bot');
  render('app-b', 'bot');
  assert.deepEqual(calls.map(call => call.args), [{ appId: 'app-a', chatbotId: 'bot' }, { appId: 'app-b', chatbotId: 'bot' }]);
  await act(async () => { calls[0].resolve(config('旧页面')); });
  assert.equal(root.textContent, 'loading');
  await act(async () => { calls[1].resolve(config('新页面')); });
  assert.match(root.textContent, /新页面/);
  assert.equal(root.querySelector('script'), null);
  assert.match(root.textContent, /<script>unsafe<\/script>/);
  render('app-b', 'other');
  assert.equal(root.textContent, 'loading');
  await act(async () => { calls[2].reject(new Error('private backend details')); });
  assert.match(root.querySelector('[role="alert"]').textContent, /无权访问/);
  assert.doesNotMatch(root.textContent, /private backend/);
  render('app-b', 'last');
  act(() => { ReactDOM.unmountComponentAtNode(root); });
  await act(async () => { calls[3].resolve(config('卸载后')); });
  assert.equal(root.textContent, '');
  window.close();
});
