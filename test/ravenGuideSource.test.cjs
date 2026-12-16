const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const { jsdom } = require('jsdom');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const GuideSource = loadReactModule('src/components/Mingo/modules/HelpBot/GuideSource.jsx').default;

test('reading a guide sends no app context; checking it again discards revoked configuration', async () => {
  const doc = jsdom('<div id="root"></div>', { url: 'https://example.test' });
  const root = doc.getElementById('root');
  global.window = doc.defaultView;
  global.document = doc;
  const calls = [];
  let allowed = true;
  global.$ = { api: async (controller, action, args) => {
    calls.push(args);
    return { article: '操作原文', facts: allowed ? { status: 'verified', name: '销售管理', roles: ['销售员'] } : { status: 'unavailable' } };
  } };
  const click = async label => {
    const button = [...root.querySelectorAll('button')].find(el => el.textContent === label);
    await act(async () => { Simulate.click(button); });
  };
  try {
    await act(async () => { ReactDOM.render(React.createElement(GuideSource, {
      source: { guide: 'permission', time: '2026-12-03T00:00:00Z', label: '编辑角色' }, appId: 'app1', projectId: '7', question: '权限',
    }), root); });
    await click('查看操作原文');
    assert.deepEqual(calls[0], { guide: 'permission' });
    assert.equal(root.querySelector('article').textContent, '操作原文');
    await click('检查当前应用');
    assert.equal(calls[1].appId, 'app1');
    assert.match(root.textContent, /销售员/);
    allowed = false;
    await click('检查当前应用');
    assert.doesNotMatch(root.textContent, /销售员/);
    assert.equal(root.querySelector('a'), null);
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    window.close();
    delete global.$;
  }
});

test('opening the role answer reads the selected app immediately and reports real counts', async () => {
  const doc = jsdom('<div id="root"></div>', { url: 'https://example.test' });
  global.window = doc.defaultView;
  global.document = doc;
  const root = doc.getElementById('root');
  const calls = [];
  global.$ = {
    Deferred: () => ({ resolve: value => Promise.resolve(value) }),
    api: async (controller, action, args) => {
      calls.push({ action, args });
      return { facts: { status: 'verified', name: '测试库存',
        roleDetails: [{ name: '库存员', roleType: 0, directMembers: 3 }, { name: '管理员', roleType: 100, directMembers: 1 }] } };
    },
  };
  const render = appId => ReactDOM.render(React.createElement(GuideSource, {
    source: { guide: 'permission.inventory', appId: 'stock' }, appId, projectId: '7',
  }), root);
  try {
    await act(async () => { render('stock'); });
    assert.deepEqual(calls, [{ action: 'ReadHelpGuide', args: { guide: 'permission.inventory', projectId: '7', appId: 'stock' } }]);
    assert.match(root.textContent, /组织内角色（2）/);
    assert.match(root.textContent, /库存员自定义角色3/);
    assert.match(root.textContent, /外部门户角色.*未启用/);
    await act(async () => { render('other'); });
    assert.doesNotMatch(root.textContent, /库存员/);
    assert.equal(calls.length, 1);
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    window.close();
    delete global.$;
  }
});
