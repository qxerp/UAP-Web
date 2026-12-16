const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { jsdom } = require('jsdom');

test('clicking the Raven revision input must not close the assistant; outside clicks still close it', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../src/pages/chat/containers/ChatList/index.js'), 'utf8');
  const body = source.split('this._onDocClick = e => {')[1].split("document.addEventListener('mousedown'")[0].replace(/};\s*$/, '');
  const document = jsdom('<div class="ravenBuilderGo__revisionModal"><textarea></textarea><button>取消</button></div><main></main><div class="ant-modal"><input></div>');
  document.defaultView.Element.prototype.closest = function(selector) {
    for (let element = this; element; element = element.parentElement) {
      if (element.matches(selector)) return element;
    }
    return null;
  };
  const dispatched = [];
  const handler = new Function('actions', `return function(e) { ${body} };`)({ setToolbarConfig: value => value }).bind({ props: { toolbarConfig: { mingoVisible: true }, dispatch: value => dispatched.push(value) } });
  handler({ target: document.querySelector('textarea') });
  handler({ target: document.querySelector('button') });
  assert.equal(dispatched.length, 0, 'Raven portal interactions must preserve the assistant');
  handler({ target: document.querySelector('main') });
  handler({ target: document.querySelector('input') });
  assert.equal(dispatched.length, 2, 'unrelated page and modal clicks retain outside-close behavior');
  assert.equal(dispatched[0].mingoVisible, false);
  document.defaultView.close();
});

test('body-portaled workspace navigation and its close control are inside Raven', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../src/pages/chat/containers/ChatList/index.js'), 'utf8');
  const body = source.split('this._onDocClick = e => {')[1].split("document.addEventListener('mousedown'")[0].replace(/};\s*$/, '');
  const document = jsdom('<main id="dashboard"></main><aside class="ant-drawer" id="chat"></aside><section class="ravenBuilderGo ravenBuilderGo__appWorkspace"><nav><button type="button" id="roles"><span>角色与权限</span></button></nav><div id="content">应用概览</div><button type="button" id="close">关闭搭建助手</button></section>');
  document.defaultView.Element.prototype.closest = function(selector) {
    for (let element = this; element; element = element.parentElement) if (element.matches(selector)) return element;
    return null;
  };
  const dispatched = [];
  const handler = new Function('actions', `return function(e) { ${body} };`)({ setToolbarConfig: value => value }).bind({ props: { toolbarConfig: { mingoVisible: true }, dispatch: value => {
    dispatched.push(value);
    for (const el of Array.from(document.querySelectorAll('#chat, .ravenBuilderGo__appWorkspace'))) el.parentElement.removeChild(el);
  } } });
  document.addEventListener('mousedown', handler, true);
  const mouseDown = target => target.dispatchEvent(new document.defaultView.MouseEvent('mousedown', { bubbles: true }));
  document.querySelector('#roles').onclick = () => { document.querySelector('#content').textContent = '销售代表、销售主管'; };
  mouseDown(document.querySelector('#roles span'));
  assert.equal(dispatched.length, 0, 'capture listener must not unmount Raven before chapter onClick');
  document.querySelector('#roles').click();
  assert.match(document.querySelector('#content').textContent, /销售代表/);
  mouseDown(document.querySelector('.ravenBuilderGo__appWorkspace'));
  assert.equal(dispatched.length, 0, 'workspace background also belongs to Raven');
  const close = document.querySelector('#close');
  close.onclick = () => { const workspace = document.querySelector('.ravenBuilderGo__appWorkspace'); workspace.parentElement.removeChild(workspace); };
  mouseDown(close);
  close.click();
  assert.ok(document.querySelector('#chat'), 'explicit left close keeps the right chat open');
  mouseDown(document.querySelector('#dashboard'));
  assert.equal(dispatched.length, 1, 'real outside clicks still close the drawer');
  document.defaultView.close();
});
