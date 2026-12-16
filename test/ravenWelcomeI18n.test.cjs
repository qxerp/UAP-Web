const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const Welcome = loadReactModule('src/components/Mingo/modules/HelpBot/HelpWelcome.jsx').default;
const Header = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/BuilderHeader.jsx').default;
test('English preset buttons submit the displayed English request, not a hidden Chinese template', () => {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), ctx);
  const prior = global._l;
  global._l = key => ctx.translations[key] || key;
  let submitted;
  try {
    const document = require('jsdom').jsdom('<div id="root"></div>');
    global.window = document.defaultView;
    global.document = document;
    const ReactDOM = require('react-dom');
    const { act, Simulate } = require('react-dom/test-utils');
    const root = document.getElementById('root');
    const onAsk = value => { submitted = value; };
    let built;
    act(() => { ReactDOM.render(React.createElement(Welcome, { onAsk, onBuild: value => { built = value; } }), root); });
    const displayed = () => Array.from(root.querySelectorAll('.question'), el => el.textContent);
    const first = displayed();
    Simulate.click(root.querySelector('.question'));
    assert.equal(submitted, first[0]);
    assert.doesNotMatch(submitted, /[\u3400-\u9fff]/);
    act(() => { Simulate.click(root.querySelector('button[title]')); });
    assert.ok(displayed().every(text => !first.includes(text)));
    act(() => { Simulate.click(root.querySelectorAll('nav button')[1]); });
    Simulate.click(root.querySelector('.question'));
    assert.equal(built, displayed()[0]);
    assert.doesNotMatch(built, /[\u3400-\u9fff]/);
    act(() => { ReactDOM.unmountComponentAtNode(root); });
    document.defaultView.close();
  } finally { global._l = prior; }
});
for (const lang of ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko']) {
  test(`Raven welcome and header use the active ${lang} catalog`, () => {
    const ctx = {};
    vm.runInNewContext(fs.readFileSync(`locale/${lang}/mdTranslation.js`, 'utf8'), ctx);
    global._l = (key, ...values) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => values[n]);
    const html = renderToStaticMarkup(React.createElement(Welcome, { onAsk() {}, onBuild() {} }));
    for (const key of ['问答与应用搭建助手', '提问', '搭建', '换一批', '子表和关联记录的区别']) {
      assert.ok(ctx.translations[key], `${lang}: missing ${key}`);
      if (key !== '问答与应用搭建助手') assert.ok(html.includes(ctx.translations[key]));
    }
    const header = renderToStaticMarkup(React.createElement(Header));
    assert.ok(header.replace(/&amp;/g, '&').includes(ctx.translations['问答与应用搭建助手']));
    assert.ok(header.includes(ctx.translations['新会话']));
  });
}
