const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function renderItem(title) {
  const catalog = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), catalog);
  const module = { exports: {} };
  vm.runInNewContext(esbuild.transformSync(fs.readFileSync('src/pages/AppHomepage/RecordFav/Item.jsx', 'utf8'), { loader: 'jsx', format: 'cjs' }).code, {
    module, exports: module.exports, _l: key => catalog.translations[key] || key,
    require: name => {
      if (name === 'ming-ui') return { Tooltip: ({ children }) => children, Icon: () => null };
      if (name === 'src/components/SvgIcon') return { __esModule: true, default: () => null };
      if (name === 'src/util') return { addBehaviorLog: () => {} };
      return require(name);
    },
  });
  return renderToStaticMarkup(React.createElement(module.exports.default, { title, rowId: 'record-uuid', forCard: true }));
}

test('favorite card shows a localized placeholder for empty historical titles, not the record ID', () => {
  const html = renderItem('');
  assert.ok(html.includes('Untitled record'), html);
  assert.ok(!html.includes('record-uuid'));
});

test('favorite card preserves a saved business title', () => {
  const html = renderItem('Equipment A');
  assert.ok(html.includes('Equipment A'));
  assert.ok(!html.includes('Untitled record'));
});
