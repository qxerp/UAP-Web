const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const languages = loadModule('src/common/langConfig.js').default;

function fixture(initialCookie = '', defaultLang = 'zh-Hans') {
  let cookie = initialCookie;
  let reloads = 0;
  let dropdown;
  const writes = [];
  const loaded = { exports: {} };
  const source = esbuild.transformSync(fs.readFileSync('src/components/ChangeLang/index.jsx', 'utf8'), { loader: 'jsx', format: 'cjs' }).code;
  vm.runInNewContext(source, {
    module: loaded, exports: loaded.exports,
    md: { global: { Config: { DefaultLang: defaultLang } } },
    getCookie: () => cookie,
    setCookie: (key, value) => { writes.push([key, value]); cookie = value; },
    window: { location: { reload: () => { reloads++; } } },
    require: name => {
      if (name === 'ming-ui') return {
        Icon: () => null,
        Dropdown: props => {
          dropdown = props;
          return React.createElement('div', null, props.renderTitle(), React.createElement('select', { value: props.value, readOnly: true },
            props.data.map(item => React.createElement('option', { key: item.value, value: item.value }, item.text))));
        },
      };
      if (name === 'src/common/langConfig') return { __esModule: true, default: languages };
      return require(name);
    },
  });
  const render = () => renderToStaticMarkup(React.createElement(loaded.exports.default, {}));
  return { render, writes, selected: () => dropdown, reloads: () => reloads };
}

test('login language selector exposes every supported language including Vietnamese and Malay', () => {
  const ui = fixture();
  const html = ui.render();
  assert.match(html, /Tiếng Việt/);
  assert.match(html, /Bahasa Melayu/);
  assert.deepEqual(Array.from(ui.selected().data, item => item.value), ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko', 'vi', 'ms']);
});

test('selecting Vietnamese or Malay persists the locale and survives the reload render', () => {
  for (const [language, label] of [['vi', 'VI'], ['ms', 'MS']]) {
    const ui = fixture();
    ui.render();
    assert.ok(ui.selected().data.some(item => item.value === language), 'language must be selectable');
    ui.selected().onChange(language);
    assert.equal(ui.writes.length, 1);
    assert.deepEqual(ui.writes[0], ['i18n_langtag', language]);
    assert.equal(ui.reloads(), 1);
    assert.match(ui.render(), new RegExp('>'+label+'</span>'));
    assert.equal(ui.selected().value, language);
  }
});

test('existing languages keep their labels and configured default remains usable', () => {
  for (const [language, label] of [['zh-Hans', 'CN'], ['zh-Hant', 'TC'], ['en', 'EN'], ['ja', 'JA'], ['ko', 'KO']]) {
    const ui = fixture(language);
    assert.match(ui.render(), new RegExp('>'+label+'</span>'));
    assert.equal(ui.selected().value, language);
  }
  const ui = fixture('', 'ms');
  assert.match(ui.render(), />MS<\/span>/);
  assert.equal(ui.selected().value, 'ms');
});
