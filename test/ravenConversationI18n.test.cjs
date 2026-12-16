const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const Builder = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
const hint = '在下方消息框描述你想搭建的应用，也可以添加 Excel 等需求资料。';
for (const lang of ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko']) {
  test(`idle builder prompt renders the active ${lang} translation`, () => {
    const ctx = {};
    vm.runInNewContext(fs.readFileSync(`locale/${lang}/mdTranslation.js`, 'utf8'), ctx);
    global._l = (key, ...args) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
    assert.ok(ctx.translations[hint]);
    global.md = { global: { Account: { accountId: 'test' } } };
    try {
      const html = renderToStaticMarkup(React.createElement(Builder, { initialMode: 'builder', disableAutoRestore: true, initialState: { state: 'IDLE' }, api: {} }));
      assert.ok(html.includes(ctx.translations[hint]), html);
    } finally { delete global.md; }
    for (const value of Object.values(ctx.translations)) {
      assert.doesNotMatch(value.replace(/https?:\/\/[^\s<>"']+|[\w.+-]+@[\w.-]+/gi, ''), /\bQXERP\b(?![.\w-])/);
    }
  });
}

test('only generated builder-history markers are translated; business messages stay intact', () => {
  const { getHelpMessageDisplayContent } = loadModule('src/components/Mingo/modules/HelpBot/intent.js');
  const translate = key => key === '应用需求与方案' ? 'App requirements and plan' : key;
  assert.equal(getHelpMessageDisplayContent({ role: 'assistant', content: '应用需求与方案', builderSessionId: 's' }, translate), 'App requirements and plan');
  assert.equal(getHelpMessageDisplayContent({ role: 'user', content: '应用需求与方案' }, translate), '应用需求与方案');
  assert.equal(getHelpMessageDisplayContent({ role: 'assistant', content: '客户的方案', builderSessionId: 's' }, translate), '客户的方案');
});
