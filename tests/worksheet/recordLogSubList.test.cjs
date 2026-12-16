const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const components = join(__dirname, '../../src/pages/worksheet/components/WorksheetRecordLog/component');
function loadComponent(file, dependencies = {}) {
  const { code } = transformSync(readFileSync(join(components, file), 'utf8'), {
    loader: file.endsWith('.jsx') ? 'jsx' : 'js',
    format: 'cjs',
  });
  const module = { exports: {} };
  runInNewContext(code, {
    module,
    require: name => (Object.hasOwn(dependencies, name) ? dependencies[name] : require(name)),
    _l: (message, count) => message.replace('%0', count),
  });
  return module.exports;
}

const SubList = loadComponent('WorksheetRecordLogSubList.jsx', {
  'ming-ui': { Dialog: ({ children }) => children },
  'src/util': { browserIsMobile: () => false },
  '../WorksheetRecordLogValue.less': {},
  './WorksheetRecordLogSubTable': () => {
    throw new Error('Detail mounted before the dialog was opened');
  },
  './subtableAudit': loadComponent('subtableAudit.js'),
}).default;

function render(control) {
  return renderToStaticMarkup(
    React.createElement(SubList, {
      control,
      prop: { name: '教育经历（子表）', oldValue: '[]', newValue: '[{"rowId":"child","text":"item"}]' },
    }),
  );
}

test('historical subtable log without current field metadata still renders', () => {
  for (const control of [undefined, { showControls: ['text'] }, { dataSource: 'child-sheet' }]) {
    const html = render(control);
    assert.match(html, /子表字段配置不可用/);
    assert.doesNotMatch(html, /查看详情/);
  }
});

test('configured subtable log renders its count and detail link without mounting the closed detail', () => {
  const html = render({ showControls: ['text'], dataSource: 'child-sheet' });
  assert.match(html, /新增了1条/);
  assert.match(html, /查看详情/);
});
